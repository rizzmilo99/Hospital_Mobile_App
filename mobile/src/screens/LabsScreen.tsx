import React, { useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store";
import { buildReportText } from "../api";
import type { LabResult, LabMetricItem } from "../types";
import {
  Button,
  Card,
  ChoiceRow,
  EmptyState,
  Field,
  MetricBar,
  Pill,
  Screen,
  SectionTitle,
  Sheet,
} from "../ui";
import { colors, monoFont, radius, spacing } from "../theme";

export default function LabsScreen() {
  const {
    state,
    currentUser,
    activeHospital,
    recordLabDownload,
    publishLab,
    refreshing,
    refresh,
    online,
    apiBaseUrl,
  } = useApp();

  const isPatient = currentUser?.role === "PATIENT";
  const ownMrn = currentUser?.patientGlobalMrn ?? null;

  const patientOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const record of state.patientRecords) map.set(record.globalMrn, record.patientName);
    return Array.from(map.entries()).map(([mrn, name]) => ({ mrn, name }));
  }, [state.patientRecords]);

  const [mrnFilter, setMrnFilter] = useState<string>(
    isPatient && ownMrn ? ownMrn : "ALL"
  );
  const [activeLab, setActiveLab] = useState<LabResult | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  const [targetRecordId, setTargetRecordId] = useState<number>(state.patientRecords[0]?.id ?? 1);
  const [testName, setTestName] = useState("");
  const [category, setCategory] = useState("Cardiology Biomarkers");
  const [flag, setFlag] = useState("NORMAL");
  const [interpretation, setInterpretation] = useState("");
  const [p1Name, setP1Name] = useState("HbA1c");
  const [p1Value, setP1Value] = useState("5.4");
  const [p1Unit, setP1Unit] = useState("%");
  const [p1Min, setP1Min] = useState("4.0");
  const [p1Max, setP1Max] = useState("5.6");
  const [p2Name, setP2Name] = useState("eGFR");
  const [p2Value, setP2Value] = useState("92");
  const [p2Unit, setP2Unit] = useState("mL/min");
  const [p2Min, setP2Min] = useState("60");
  const [p2Max, setP2Max] = useState("120");
  const [publishing, setPublishing] = useState(false);

  const effectiveFilter = isPatient && ownMrn ? ownMrn : mrnFilter;
  const visibleLabs = state.labResults.filter((lab) =>
    effectiveFilter === "ALL" ? true : lab.globalMrn === effectiveFilter
  );

  const totalDownloads = state.labResults.reduce((sum, lab) => sum + lab.remoteDownloadCount, 0);

  const shareReport = async (lab: LabResult) => {
    const hospital = state.hospitals.find((h) => h.id === lab.hospitalId);
    if (!hospital) return;
    setSharing(true);
    try {
      await Share.share({
        title: `${lab.testName} · ${lab.patientName}`,
        message: buildReportText({
          href: `${apiBaseUrl}/`,
          hospital: hospital.name,
          appName: hospital.appName,
          testCode: lab.testCode,
          testName: lab.testName,
          patientName: lab.patientName,
          mrn: lab.globalMrn,
          orderedByDoctor: lab.orderedByDoctor,
          performedAt: lab.performedAt,
          abnormalFlag: lab.abnormalFlag,
          summary: lab.summaryInterpretation,
          metrics: lab.metrics,
        }),
      });
      await recordLabDownload(lab.id);
    } finally {
      setSharing(false);
    }
  };

  const submitLab = async () => {
    const record =
      state.patientRecords.find((r) => r.id === targetRecordId) ?? state.patientRecords[0];
    if (!record || !testName.trim()) return;
    const metrics: LabMetricItem[] = [
      {
        parameter: p1Name || "Biomarker 1",
        value: Number(p1Value) || 0,
        unit: p1Unit || "units",
        refMin: Number(p1Min) || 0,
        refMax: Number(p1Max) || 1,
        flag:
          Number(p1Value) > Number(p1Max)
            ? "HIGH"
            : Number(p1Value) < Number(p1Min)
            ? "LOW"
            : "NORMAL",
      },
      {
        parameter: p2Name || "Biomarker 2",
        value: Number(p2Value) || 0,
        unit: p2Unit || "units",
        refMin: Number(p2Min) || 0,
        refMax: Number(p2Max) || 1,
        flag:
          Number(p2Value) > Number(p2Max)
            ? "HIGH"
            : Number(p2Value) < Number(p2Min)
            ? "LOW"
            : "NORMAL",
      },
    ];
    setPublishing(true);
    try {
      await publishLab({
        hospitalId: record.hospitalId,
        patientRecordId: record.id,
        globalMrn: record.globalMrn,
        patientName: record.patientName,
        testName: testName.trim(),
        category,
        abnormalFlag: flag,
        summaryInterpretation:
          interpretation.trim() ||
          "Verified diagnostic panel released for remote patient viewing and mobile report download.",
        metrics,
      });
      setPublishOpen(false);
      setTestName("");
      setInterpretation("");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => refresh()} tintColor={colors.teal} />
      }
    >
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <View style={styles.heroIcon}>
            <Ionicons name="flask" size={18} color={colors.teal} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Remote results & reports</Text>
            <Text style={styles.heroSub}>
              {totalDownloads} patient downloads · {online ? "live hospital DB" : "offline demo"}
            </Text>
          </View>
          <Pill label={`${visibleLabs.length} panels`} mono tone="GRANTED" />
        </View>
        <Text style={styles.heroBody}>
          {isPatient
            ? "Your verified results live here. Read the clinician interpretation, then share or save the signed report — no trip back to the hospital needed."
            : "Patients can view and download these panels from their own app. Publish a new verified result when the lab releases it."}
        </Text>
        {!isPatient ? (
          <Button
            label="Publish verified lab result"
            icon="cloud-upload-outline"
            onPress={() => setPublishOpen(true)}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </Card>

      {!isPatient ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginBottom: spacing.md }}>
          <Pressable
            onPress={() => setMrnFilter("ALL")}
            style={[styles.chip, effectiveFilter === "ALL" && styles.chipActive]}
          >
            <Text style={[styles.chipText, effectiveFilter === "ALL" && { color: "#FFFFFF" }]}>
              All patients
            </Text>
          </Pressable>
          {patientOptions.map((patient) => (
            <Pressable
              key={patient.mrn}
              onPress={() => setMrnFilter(patient.mrn)}
              style={[styles.chip, effectiveFilter === patient.mrn && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, effectiveFilter === patient.mrn && { color: "#FFFFFF" }]}
                numberOfLines={1}
              >
                {patient.name}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <SectionTitle
        icon="document-text-outline"
        title="Verified diagnostic reports"
        subtitle="Reference-range analysis signed by the ordering clinician"
      />

      {visibleLabs.map((lab) => {
        const hospital = state.hospitals.find((h) => h.id === lab.hospitalId);
        const record = state.patientRecords.find((r) => r.globalMrn === lab.globalMrn);
        return (
          <Card key={lab.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap", marginBottom: 5 }}>
                  <View style={[styles.codeTag, { backgroundColor: hospital?.accentColor ?? colors.teal }]}>
                    <Text style={styles.codeTagText}>{hospital?.appName}</Text>
                  </View>
                  <Pill label={lab.testCode} mono />
                </View>
                <Text style={styles.labTitle}>{lab.testName}</Text>
                <Text style={styles.labMeta}>
                  {lab.patientName} · {lab.globalMrn}
                </Text>
                <Text style={styles.labMeta}>
                  {record?.homeLocation ?? "Remote region"} · {lab.performedAt}
                </Text>
              </View>
              <Pill label={lab.abnormalFlag} tone={lab.abnormalFlag} />
            </View>

            <View style={{ marginTop: spacing.md }}>
              {lab.metrics.map((metric) => (
                <MetricBar
                  key={metric.parameter}
                  parameter={metric.parameter}
                  value={metric.value}
                  unit={metric.unit}
                  refMin={metric.refMin}
                  refMax={metric.refMax}
                  flag={metric.flag}
                />
              ))}
            </View>

            <View style={styles.labFooter}>
              <Text style={styles.downloads}>
                <Ionicons name="download-outline" size={11} /> {lab.remoteDownloadCount} remote
                downloads
              </Text>
              <Button
                label="View & download"
                icon="download-outline"
                compact
                onPress={() => setActiveLab(lab)}
              />
            </View>
          </Card>
        );
      })}

      {visibleLabs.length === 0 ? (
        <Card>
          <EmptyState
            icon="flask-outline"
            title="No verified lab panels yet"
            body="When a hospital releases a test result it appears here instantly for the patient and the care team."
          />
        </Card>
      ) : null}

      {/* Report detail */}
      <Sheet
        visible={Boolean(activeLab)}
        onClose={() => setActiveLab(null)}
        title={activeLab?.testName ?? "Report"}
        subtitle={activeLab ? `${activeLab.testCode} · ${activeLab.performedAt}` : undefined}
      >
        {activeLab ? (
          <>
            <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap", marginBottom: spacing.md }}>
              <Pill label={activeLab.abnormalFlag} tone={activeLab.abnormalFlag} />
              <Pill label={`${activeLab.category}`} icon="pricetag-outline" />
              <Pill label={`${activeLab.remoteDownloadCount} downloads`} icon="download-outline" mono />
            </View>

            <Card style={{ backgroundColor: colors.lineSoft }}>
              <Text style={styles.sheetLabel}>Patient</Text>
              <Text style={styles.sheetValue}>
                {activeLab.patientName} ({activeLab.globalMrn})
              </Text>
              <Text style={styles.sheetLabel}>Ordered by</Text>
              <Text style={styles.sheetValue}>{activeLab.orderedByDoctor}</Text>
              <Text style={styles.sheetLabel}>Hospital</Text>
              <Text style={styles.sheetValue}>
                {state.hospitals.find((h) => h.id === activeLab.hospitalId)?.name}
              </Text>
            </Card>

            <SectionTitle icon="analytics-outline" title="Biomarker breakdown" />
            {activeLab.metrics.map((metric) => (
              <MetricBar
                key={metric.parameter}
                parameter={metric.parameter}
                value={metric.value}
                unit={metric.unit}
                refMin={metric.refMin}
                refMax={metric.refMax}
                flag={metric.flag}
              />
            ))}

            <Card style={{ backgroundColor: colors.tealSoft, borderColor: colors.tealBorder }}>
              <Text style={styles.interpretationLabel}>Physician interpretation</Text>
              <Text style={styles.interpretationBody}>{activeLab.summaryInterpretation}</Text>
            </Card>

            <Button
              label={sharing ? "Preparing report…" : "Download / share signed report"}
              icon="download-outline"
              loading={sharing}
              onPress={() => shareReport(activeLab)}
            />
            <View style={{ height: spacing.sm }} />
            <Text style={styles.reportFoot}>
              Sharing generates the same verified values, reference ranges and interpretation the
              hospital would print — including a signature-ready footer.
            </Text>
          </>
        ) : null}
      </Sheet>

      {/* Publish lab sheet */}
      <Sheet
        visible={publishOpen}
        onClose={() => setPublishOpen(false)}
        title="Publish verified lab result"
        subtitle={`Released to the patient app from ${activeHospital.name}`}
      >
        <ChoiceRow
          label="Patient chart"
          value={targetRecordId}
          onChange={setTargetRecordId}
          options={state.patientRecords.map((r) => ({
            label: r.patientName.split(" ")[0],
            value: r.id,
          }))}
        />
        <Field
          label="Test panel name *"
          value={testName}
          onChangeText={setTestName}
          placeholder="e.g. Comprehensive renal & electrolyte panel"
        />
        <ChoiceRow
          label="Category"
          value={category}
          onChange={setCategory}
          options={[
            "Cardiology Biomarkers",
            "Metabolic Panel",
            "Diagnostic Imaging",
            "Haematology",
          ].map((c) => ({ label: c.split(" ")[0], value: c }))}
        />
        <ChoiceRow
          label="Overall flag"
          value={flag}
          onChange={setFlag}
          options={["NORMAL", "BORDERLINE", "CRITICAL"].map((f) => ({ label: f, value: f }))}
        />

        <Text style={styles.formLabel}>Biomarker 1</Text>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1.4 }}>
            <Field label="Name" value={p1Name} onChangeText={setP1Name} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Value" value={p1Value} onChangeText={setP1Value} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Unit" value={p1Unit} onChangeText={setP1Unit} />
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Field label="Ref min" value={p1Min} onChangeText={setP1Min} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Ref max" value={p1Max} onChangeText={setP1Max} keyboardType="numeric" />
          </View>
        </View>

        <Text style={styles.formLabel}>Biomarker 2</Text>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1.4 }}>
            <Field label="Name" value={p2Name} onChangeText={setP2Name} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Value" value={p2Value} onChangeText={setP2Value} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Unit" value={p2Unit} onChangeText={setP2Unit} />
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Field label="Ref min" value={p2Min} onChangeText={setP2Min} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Ref max" value={p2Max} onChangeText={setP2Max} keyboardType="numeric" />
          </View>
        </View>

        <Field
          label="Interpretation for the patient *"
          value={interpretation}
          onChangeText={setInterpretation}
          multiline
          placeholder="Explain what this means and whether an in-person visit is needed…"
        />
        <Button
          label="Release result to patient app"
          icon="cloud-upload-outline"
          loading={publishing}
          disabled={!testName.trim()}
          onPress={submitLab}
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.tealSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: { fontSize: 14, fontWeight: "800", color: colors.ink },
  heroSub: { fontSize: 10, color: colors.muted, marginTop: 1 },
  heroBody: { fontSize: 11, color: colors.inkSoft, lineHeight: 17, marginTop: spacing.md },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    maxWidth: 160,
  },
  chipActive: { backgroundColor: colors.teal, borderColor: colors.teal },
  chipText: { fontSize: 10, fontWeight: "700", color: colors.inkSoft },
  codeTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  codeTagText: { color: "#FFFFFF", fontSize: 8.5, fontWeight: "800" },
  labTitle: { fontSize: 13, fontWeight: "800", color: colors.ink, lineHeight: 17 },
  labMeta: { fontSize: 10, color: colors.muted, marginTop: 2 },
  labFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  downloads: { fontSize: 9.5, color: colors.muted, fontFamily: monoFont },
  sheetLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.6,
    color: colors.muted,
    textTransform: "uppercase",
    marginTop: 6,
  },
  sheetValue: { fontSize: 11.5, fontWeight: "700", color: colors.ink, marginTop: 1 },
  interpretationLabel: {
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.6,
    color: colors.tealInk,
    textTransform: "uppercase",
  },
  interpretationBody: { fontSize: 11.5, color: colors.tealInk, lineHeight: 18, marginTop: 4 },
  reportFoot: { fontSize: 9.5, color: colors.mutedLight, textAlign: "center", lineHeight: 14 },
  formLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: colors.muted,
    marginTop: spacing.sm,
  },
});
