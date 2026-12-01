import React, { useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store";
import {
  Button,
  Card,
  ChoiceRow,
  EmptyState,
  Field,
  Pill,
  Screen,
  SectionTitle,
  Sheet,
} from "../ui";
import { colors, monoFont, radius, spacing } from "../theme";

export default function ConsultationsScreen() {
  const {
    state,
    currentUser,
    activeHospital,
    addConsultation,
    applyConsultation,
    refreshing,
    refresh,
  } = useApp();

  const isPatient = currentUser?.role === "PATIENT";
  const visibleRecords = state.patientRecords.filter((record) =>
    isPatient ? record.globalMrn === currentUser?.patientGlobalMrn : true
  );

  const [recordId, setRecordId] = useState<number>(visibleRecords[0]?.id ?? 0);
  const [formOpen, setFormOpen] = useState(false);
  const [type, setType] = useState("JOINT_REVIEW");
  const [urgency, setUrgency] = useState("PRIORITY");
  const [suggestion, setSuggestion] = useState("");
  const [action, setAction] = useState("");
  const [posting, setPosting] = useState(false);
  const [applyingId, setApplyingId] = useState<number | null>(null);

  const activeRecord = visibleRecords.find((r) => r.id === recordId) ?? visibleRecords[0] ?? null;

  const feed = useMemo(
    () =>
      state.doctorConsultations.filter((item) =>
        activeRecord
          ? item.globalMrn === activeRecord.globalMrn
          : isPatient
          ? item.globalMrn === currentUser?.patientGlobalMrn
          : true
      ),
    [activeRecord, currentUser?.patientGlobalMrn, isPatient, state.doctorConsultations]
  );

  const doctors = state.users.filter((u) => u.role === "DOCTOR");

  const submit = async () => {
    if (!activeRecord || !suggestion.trim()) return;
    setPosting(true);
    try {
      await addConsultation({
        patientRecordId: activeRecord.id,
        globalMrn: activeRecord.globalMrn,
        hospitalId: activeRecord.hospitalId,
        consultationType: type,
        urgency,
        suggestionText: suggestion.trim(),
        recommendedAction:
          action.trim() ||
          "Incorporate the joint specialist recommendation into the active treatment protocol.",
      });
      setSuggestion("");
      setAction("");
      setFormOpen(false);
    } finally {
      setPosting(false);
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
            <Ionicons name="people" size={18} color={colors.teal} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Joint physician review</Text>
            <Text style={styles.heroSub}>
              {doctors.length} cleared doctors · cross-hospital co-viewing
            </Text>
          </View>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>
        <Text style={styles.heroBody}>
          Doctors review a chart together across departments and hospitals, then leave structured
          suggestions. The attending clinician can adopt a recommendation straight into the official
          record — with an audit trail.
        </Text>
      </Card>

      <SectionTitle
        icon="folder-open-outline"
        title="Co-viewing chart"
        subtitle="Pick the patient whose record the team is reviewing"
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginBottom: spacing.md }}>
        {visibleRecords.map((record) => {
          const active = record.id === activeRecord?.id;
          return (
            <Pressable
              key={record.id}
              onPress={() => setRecordId(record.id)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && { color: "#FFFFFF" }]} numberOfLines={1}>
                {record.patientName}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeRecord ? (
        <Card style={{ backgroundColor: colors.navy }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.darkMrn}>{activeRecord.globalMrn}</Text>
              <Text style={styles.darkName}>{activeRecord.patientName}</Text>
              <Text style={styles.darkMeta}>
                {activeRecord.age}y · {activeRecord.gender} · {activeRecord.department}
              </Text>
              <Text style={styles.darkDiagnosis} numberOfLines={2}>
                {activeRecord.primaryDiagnosis}
              </Text>
            </View>
            <Pill label={`L${activeRecord.requiredClearance}`} icon="lock-closed" tone="TRANSFERRED_IN" />
          </View>

          <View style={styles.darkStats}>
            <View style={styles.darkStat}>
              <Text style={styles.darkStatLabel}>BP</Text>
              <Text style={styles.darkStatValue}>{activeRecord.vitals.bp}</Text>
            </View>
            <View style={styles.darkStat}>
              <Text style={styles.darkStatLabel}>HR</Text>
              <Text style={styles.darkStatValue}>{activeRecord.vitals.hr} bpm</Text>
            </View>
            <View style={styles.darkStat}>
              <Text style={styles.darkStatLabel}>SpO₂</Text>
              <Text style={styles.darkStatValue}>{activeRecord.vitals.spo2}%</Text>
            </View>
          </View>

          <Text style={styles.darkSchemaLabel}>
            {state.hospitals.find((h) => h.id === activeRecord.hospitalId)?.code} schema
          </Text>
          <Text style={styles.darkSchema} numberOfLines={3}>
            {Object.entries(activeRecord.customData)
              .map(([key, value]) => `${key}: ${String(value)}`)
              .join(" · ")}
          </Text>
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon="people-outline"
            title="No shared charts yet"
            body="A chart appears here once a doctor files a record for this patient."
          />
        </Card>
      )}

      {!isPatient ? (
        <Button
          label="Contribute a joint suggestion"
          icon="add-circle-outline"
          onPress={() => setFormOpen(true)}
          style={{ marginBottom: spacing.md }}
        />
      ) : null}

      <SectionTitle
        icon="chatbubbles-outline"
        title={`Peer suggestions (${feed.length})`}
        subtitle="Applied suggestions are written into the chart narrative"
      />

      {feed.map((item) => (
        <Card key={item.id}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.author}>{item.authorDoctorName}</Text>
              <Text style={styles.authorMeta}>
                {item.authorSpecialty} · {item.authorHospitalName}
              </Text>
              <View style={{ flexDirection: "row", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
                <Pill label={item.consultationType.replace(/_/g, " ")} tone="TRANSFERRED_IN" />
                <Pill label={item.urgency} tone={item.urgency} />
              </View>
            </View>
            {item.isAppliedToRecord ? (
              <Pill label="Applied" icon="checkmark-circle" tone="APPROVED_AND_IMPORTED" />
            ) : null}
          </View>

          <Text style={styles.suggestion}>{item.suggestionText}</Text>
          <View style={styles.actionBox}>
            <Ionicons name="sparkles" size={13} color={colors.teal} />
            <Text style={styles.actionText}>{item.recommendedAction}</Text>
          </View>

          {!item.isAppliedToRecord && !isPatient ? (
            <Button
              label={applyingId === item.id ? "Applying…" : "Apply to official chart"}
              icon="checkmark-done-outline"
              variant="dark"
              compact
              loading={applyingId === item.id}
              onPress={async () => {
                setApplyingId(item.id);
                try {
                  await applyConsultation(item.id);
                } finally {
                  setApplyingId(null);
                }
              }}
              style={{ marginTop: spacing.sm, alignSelf: "flex-start" }}
            />
          ) : null}
        </Card>
      ))}

      {feed.length === 0 ? (
        <Card>
          <EmptyState
            icon="chatbubble-ellipses-outline"
            title="No peer suggestions yet"
            body="Invite a colleague to co-view this chart and record the first specialist opinion."
            action={
              !isPatient ? (
                <Button label="Add suggestion" icon="add" onPress={() => setFormOpen(true)} />
              ) : undefined
            }
          />
        </Card>
      ) : null}

      <Sheet
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        title="Joint consultation suggestion"
        subtitle={`Posting to ${activeRecord?.patientName ?? "chart"} from ${activeHospital.name}`}
      >
        <ChoiceRow
          label="Consultation type"
          value={type}
          onChange={setType}
          options={[
            { label: "Joint review", value: "JOINT_REVIEW" },
            { label: "Second opinion", value: "SECOND_OPINION" },
            { label: "Medication", value: "MEDICATION_ADJUSTMENT" },
            { label: "Diagnostics", value: "DIAGNOSTIC_SUGGESTION" },
          ]}
        />
        <ChoiceRow
          label="Urgency"
          value={urgency}
          onChange={setUrgency}
          options={["ROUTINE", "PRIORITY", "URGENT"].map((u) => ({ label: u, value: u }))}
        />
        <Field
          label="Clinical assessment *"
          value={suggestion}
          onChangeText={setSuggestion}
          multiline
          placeholder="Share your interpretation of the biomarkers, imaging or custom hospital telemetry…"
        />
        <Field
          label="Recommended action"
          value={action}
          onChangeText={setAction}
          placeholder="e.g. Titrate Ranolazine to 500mg BID and repeat metabolic panel in 30 days"
        />
        <Button
          label="Post suggestion to the care team"
          icon="send-outline"
          loading={posting}
          disabled={!suggestion.trim()}
          onPress={submit}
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
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.emeraldSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
  },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.emerald },
  liveText: { fontSize: 8.5, fontWeight: "800", color: colors.emerald, letterSpacing: 0.5 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    maxWidth: 170,
  },
  chipActive: { backgroundColor: colors.teal, borderColor: colors.teal },
  chipText: { fontSize: 10, fontWeight: "700", color: colors.inkSoft },
  darkMrn: { color: "#5EEAD4", fontSize: 9.5, fontFamily: monoFont, letterSpacing: 0.5 },
  darkName: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", marginTop: 2 },
  darkMeta: { color: "#94A3B8", fontSize: 10, marginTop: 2 },
  darkDiagnosis: { color: "#E2E8F0", fontSize: 11, marginTop: 5, lineHeight: 16 },
  darkStats: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  darkStat: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  darkStatLabel: { color: "#94A3B8", fontSize: 9 },
  darkStatValue: { color: "#FFFFFF", fontSize: 11.5, fontWeight: "700", fontFamily: monoFont, marginTop: 2 },
  darkSchemaLabel: { color: "#5EEAD4", fontSize: 9, fontWeight: "800", letterSpacing: 0.5, marginTop: spacing.md },
  darkSchema: { color: "#94A3B8", fontSize: 9.5, marginTop: 3, lineHeight: 14 },
  author: { fontSize: 12.5, fontWeight: "800", color: colors.ink },
  authorMeta: { fontSize: 10, color: colors.muted, marginTop: 2 },
  suggestion: { fontSize: 11.5, color: colors.inkSoft, lineHeight: 18, marginTop: spacing.md },
  actionBox: {
    flexDirection: "row",
    gap: 6,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: colors.tealBorder,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  actionText: { fontSize: 10.5, color: colors.tealInk, flex: 1, lineHeight: 15 },
});
