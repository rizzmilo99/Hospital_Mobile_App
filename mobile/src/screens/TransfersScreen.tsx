import React, { useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Pill,
  Screen,
  SectionTitle,
  Sheet,
} from "../ui";
import { colors, monoFont, radius, spacing, statusTone } from "../theme";

export default function TransfersScreen() {
  const {
    state,
    currentUser,
    activeHospital,
    createTransfer,
    resolveTransfer,
    refreshing,
    refresh,
  } = useApp();

  const isPatient = currentUser?.role === "PATIENT";

  const records = state.patientRecords.filter((r) =>
    isPatient ? r.globalMrn === currentUser?.patientGlobalMrn : true
  );

  const [requestOpen, setRequestOpen] = useState(false);
  const [recordKey, setRecordKey] = useState<string>(
    records[0] ? `${records[0].globalMrn}::${records[0].hospitalId}` : ""
  );
  const [destinationId, setDestinationId] = useState<number>(
    state.hospitals.find((h) => h.id !== activeHospital.id)?.id ?? activeHospital.id
  );
  const [reason, setReason] = useState(
    "Patient switched hospitals and requested inter-hospital record retrieval for continuity of care."
  );
  const [includeLabs, setIncludeLabs] = useState(true);
  const [creating, setCreating] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const submit = async () => {
    if (!recordKey) return;
    const [mrn, sourceId] = recordKey.split("::");
    if (Number(sourceId) === destinationId) {
      return;
    }
    setCreating(true);
    try {
      await createTransfer({
        globalMrn: mrn,
        sourceHospitalId: Number(sourceId),
        destinationHospitalId: destinationId,
        clinicalReason: reason,
        includeLabResults: includeLabs,
      });
      setRequestOpen(false);
    } finally {
      setCreating(false);
    }
  };

  const resolve = async (id: number, action: "APPROVE" | "DECLINE") => {
    setProcessingId(id);
    try {
      await resolveTransfer(id, action);
    } finally {
      setProcessingId(null);
    }
  };

  const pending = state.transferRequests.filter((t) => t.status === "PENDING_PATIENT_APPROVAL");
  const resolved = state.transferRequests.filter((t) => t.status !== "PENDING_PATIENT_APPROVAL");

  const renderRequest = (request: (typeof state.transferRequests)[number]) => {
    const isPending = request.status === "PENDING_PATIENT_APPROVAL";
    const tone = statusTone(request.status);
    return (
      <Card key={request.id} style={{ borderColor: isPending ? colors.amberBorder : colors.line }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
              <Text style={styles.patientName}>{request.patientName}</Text>
              <Pill label={request.globalMrn} mono />
            </View>
            <Text style={styles.requester}>
              Requested by {request.requestingDoctorName} · labs{" "}
              {request.includeLabResults ? "included" : "excluded"}
            </Text>
          </View>
          <Pill
            label={
              isPending
                ? "Awaiting consent"
                : request.status === "APPROVED_AND_IMPORTED"
                ? "Imported"
                : "Declined"
            }
            tone={request.status}
          />
        </View>

        <View style={styles.route}>
          <View style={{ flex: 1 }}>
            <Text style={styles.routeLabel}>Origin DB</Text>
            <Text style={styles.routeValue} numberOfLines={2}>
              {request.sourceHospitalName}
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={14} color={colors.teal} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.routeLabel, { color: colors.teal }]}>Destination DB</Text>
            <Text style={styles.routeValue} numberOfLines={2}>
              {request.destinationHospitalName}
            </Text>
          </View>
        </View>

        <Text style={styles.reason}>{request.clinicalReason}</Text>

        <Text style={styles.mappingLabel}>Schema adaptation preview</Text>
        <View style={styles.mappingTable}>
          {request.fieldMappingPreview.map((mapping, index) => (
            <View
              key={`${mapping.targetField}-${index}`}
              style={[styles.mappingRow, index > 0 && { borderTopWidth: 1, borderTopColor: colors.lineSoft }]}
            >
              <Text style={styles.mappingSource} numberOfLines={2}>
                {mapping.sourceField}
              </Text>
              <Ionicons name="arrow-forward" size={10} color={colors.mutedLight} />
              <View style={{ flex: 1 }}>
                <Text style={styles.mappingTarget} numberOfLines={2}>
                  {mapping.targetField}
                </Text>
                <Text style={styles.mappingValue} numberOfLines={2}>
                  {mapping.transformation}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {isPending ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            <Text style={styles.consentNote}>
              <Ionicons name="shield-checkmark" size={11} color={colors.amber} /> Patient consent gate
              active — the record is only copied after approval.
            </Text>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Button
                label="Decline"
                variant="outline"
                compact
                style={{ flex: 1 }}
                onPress={() => resolve(request.id, "DECLINE")}
                disabled={processingId === request.id}
              />
              <Button
                label={processingId === request.id ? "Importing…" : "Approve & import"}
                icon="checkmark-circle-outline"
                compact
                style={{ flex: 1.4 }}
                loading={processingId === request.id}
                onPress={() => resolve(request.id, "APPROVE")}
              />
            </View>
          </View>
        ) : request.consentSignature ? (
          <Text style={styles.consentSig} numberOfLines={1}>
            {request.consentSignature}
          </Text>
        ) : (
          <Text style={[styles.consentSig, { color: tone.fg }]}>Declined by patient</Text>
        )}
      </Card>
    );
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
            <Ionicons name="swap-horizontal" size={18} color={colors.teal} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Inter-hospital record retrieval</Text>
            <Text style={styles.heroSub}>Patient-owned consent · automatic schema mapping</Text>
          </View>
          <Pill label={`${pending.length} pending`} tone={pending.length ? "PENDING_PATIENT_APPROVAL" : "GRANTED"} />
        </View>

        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          {[
            { step: "1", title: "Destination hospital requests", body: "The new hospital asks for the chart by global MRN." },
            { step: "2", title: "Patient approves", body: "The patient sees exactly which fields will be copied." },
            { step: "3", title: "Saved to new database", body: "Fields are transformed into the receiving hospital's schema instantly." },
          ].map((item) => (
            <View key={item.step} style={styles.step}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>{item.step}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>{item.title}</Text>
                <Text style={styles.stepBody}>{item.body}</Text>
              </View>
            </View>
          ))}
        </View>

        {!isPatient ? (
          <Button
            label="Request records from another hospital"
            icon="add-circle-outline"
            onPress={() => setRequestOpen(true)}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </Card>

      <SectionTitle icon="time-outline" title={`Awaiting patient consent (${pending.length})`} />
      {pending.map(renderRequest)}
      {pending.length === 0 ? (
        <Card>
          <EmptyState
            icon="shield-checkmark-outline"
            title="No pending consent requests"
            body="When a hospital requests a chart, the patient is notified here before anything is copied."
          />
        </Card>
      ) : null}

      <SectionTitle icon="archive-outline" title={`Resolved transfers (${resolved.length})`} />
      {resolved.map(renderRequest)}
      {resolved.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No completed transfers yet.</Text>
        </Card>
      ) : null}

      <Sheet
        visible={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request patient records"
        subtitle="Sent to the patient for approval before anything is copied"
      >
        <Text style={styles.label}>Patient & origin hospital record</Text>
        <View style={{ gap: 5, marginBottom: spacing.md }}>
          {records.map((record) => {
            const key = `${record.globalMrn}::${record.hospitalId}`;
            const active = key === recordKey;
            const hospital = state.hospitals.find((h) => h.id === record.hospitalId);
            return (
              <Pressable
                key={key}
                onPress={() => setRecordKey(key)}
                style={[styles.recordOption, active && { borderColor: colors.teal, backgroundColor: colors.tealSoft }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordOptionName}>{record.patientName}</Text>
                  <Text style={styles.recordOptionMeta}>
                    {record.globalMrn} · {hospital?.code}
                  </Text>
                </View>
                {active ? <Ionicons name="checkmark-circle" size={17} color={colors.teal} /> : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Destination hospital</Text>
        <View style={{ gap: 5, marginBottom: spacing.md }}>
          {state.hospitals.map((hospital) => {
            const active = hospital.id === destinationId;
            return (
              <Pressable
                key={hospital.id}
                onPress={() => setDestinationId(hospital.id)}
                style={[styles.recordOption, active && { borderColor: colors.teal, backgroundColor: colors.tealSoft }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordOptionName}>{hospital.name}</Text>
                  <Text style={styles.recordOptionMeta}>
                    {hospital.appName} · {hospital.customFieldsSchema.length} custom fields
                  </Text>
                </View>
                {active ? <Ionicons name="checkmark-circle" size={17} color={colors.teal} /> : null}
              </Pressable>
            );
          })}
        </View>

        <Field
          label="Clinical justification *"
          value={reason}
          onChangeText={setReason}
          multiline
        />

        <Pressable
          onPress={() => setIncludeLabs((v) => !v)}
          style={[styles.recordOption, includeLabs && { borderColor: colors.teal }]}
        >
          <Ionicons
            name={includeLabs ? "checkbox" : "square-outline"}
            size={17}
            color={includeLabs ? colors.teal : colors.mutedLight}
          />
          <Text style={[styles.recordOptionName, { flex: 1, marginLeft: 8 }]}>
            Include verified lab panels
          </Text>
        </Pressable>

        <Button
          label="Send request for patient approval"
          icon="send-outline"
          loading={creating}
          onPress={submit}
          style={{ marginTop: spacing.md }}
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
  step: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
  stepTitle: { fontSize: 11.5, fontWeight: "800", color: colors.ink },
  stepBody: { fontSize: 10, color: colors.muted, marginTop: 1, lineHeight: 14 },
  patientName: { fontSize: 13.5, fontWeight: "800", color: colors.ink },
  requester: { fontSize: 10, color: colors.muted, marginTop: 3 },
  route: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.lineSoft,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  routeLabel: { fontSize: 8.5, fontWeight: "800", textTransform: "uppercase", color: colors.muted },
  routeValue: { fontSize: 10.5, fontWeight: "700", color: colors.ink, marginTop: 2 },
  reason: { fontSize: 10.5, color: colors.inkSoft, lineHeight: 15, marginTop: spacing.sm },
  mappingLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: colors.muted,
    marginTop: spacing.md,
    marginBottom: 5,
  },
  mappingTable: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
  },
  mappingRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 7 },
  mappingSource: { flex: 1, fontSize: 9.5, color: colors.muted },
  mappingTarget: { fontSize: 9.5, fontWeight: "800", color: colors.teal },
  mappingValue: { fontSize: 9, color: colors.muted, fontFamily: monoFont, marginTop: 1 },
  consentNote: { fontSize: 10, color: colors.amber, lineHeight: 14 },
  consentSig: { fontSize: 8.5, color: colors.mutedLight, fontFamily: monoFont, marginTop: spacing.sm },
  emptyText: { fontSize: 11, color: colors.muted, textAlign: "center" },
  label: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: colors.muted,
    marginBottom: 6,
  },
  recordOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: spacing.sm,
    backgroundColor: colors.surface,
  },
  recordOptionName: { fontSize: 11.5, fontWeight: "700", color: colors.ink },
  recordOptionMeta: { fontSize: 9.5, color: colors.muted, marginTop: 1 },
});
