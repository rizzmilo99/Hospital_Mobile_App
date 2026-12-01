import React from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store";
import {
  Avatar,
  Badge,
  Card,
  Pill,
  Screen,
  SectionTitle,
} from "../ui";
import { colors, monoFont, radius, spacing, statusTone } from "../theme";

export type TabKey = "home" | "records" | "labs" | "consults" | "more";

export default function HomeScreen({
  onNavigate,
}: {
  onNavigate: (tab: TabKey) => void;
}) {
  const {
    state,
    currentUser,
    activeHospital,
    setActiveHospitalId,
    hasRecordAccess,
    refreshing,
    refresh,
    online,
    apiBaseUrl,
  } = useApp();

  if (!currentUser) return null;

  const isPatient = currentUser.role === "PATIENT";
  const visibleRecords = state.patientRecords.filter((r) =>
    isPatient ? r.globalMrn === currentUser.patientGlobalMrn : true
  );
  const visibleLabs = state.labResults.filter((l) =>
    isPatient ? l.globalMrn === currentUser.patientGlobalMrn : true
  );
  const pendingTransfers = state.transferRequests.filter(
    (t) => t.status === "PENDING_PATIENT_APPROVAL"
  );
  const consultations = state.doctorConsultations.filter((c) =>
    isPatient
      ? c.globalMrn === currentUser.patientGlobalMrn
      : c.globalMrn
  );
  const lockedCount = visibleRecords.filter((r) => !hasRecordAccess(r)).length;
  const criticalLabs = visibleLabs.filter((l) => l.abnormalFlag === "CRITICAL").length;

  const kpis = [
    {
      icon: "document-text-outline" as const,
      label: "Patient records",
      value: String(visibleRecords.length),
      caption: `${lockedCount} locked by clearance`,
      tab: "records" as TabKey,
    },
    {
      icon: "flask-outline" as const,
      label: "Lab results",
      value: String(visibleLabs.length),
      caption: `${criticalLabs} critical`,
      tab: "labs" as TabKey,
    },
    {
      icon: "people-outline" as const,
      label: "Joint consults",
      value: String(consultations.length),
      caption: isPatient ? "shared with your doctors" : "peer suggestions",
      tab: "consults" as TabKey,
    },
    {
      icon: "swap-horizontal-outline" as const,
      label: "Transfers",
      value: String(pendingTransfers.length),
      caption: "awaiting consent",
      tab: "more" as TabKey,
    },
  ];

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => refresh()}
          tintColor={colors.teal}
        />
      }
    >
      {/* Greeting */}
      <View style={styles.greeting}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greetingEyebrow}>
            {online ? "LIVE HOSPITAL DATABASE" : "OFFLINE DEMO SNAPSHOT"}
          </Text>
          <Text style={styles.greetingTitle}>
            Welcome back, {currentUser.name.replace(/^Dr\.?\s*/i, "Dr. ")}
          </Text>
          <Text style={styles.greetingSub}>
            {currentUser.title} · {activeHospital.name}
          </Text>
          <View style={{ flexDirection: "row", gap: 5, marginTop: spacing.sm, flexWrap: "wrap" }}>
            <Pill label={`Clearance L${currentUser.clearanceLevel}`} icon="lock-closed" tone="GRANTED" />
            <Pill label={activeHospital.code} mono />
            <Pill label={isPatient ? "Patient portal" : "Clinician app"} icon="shield-checkmark" />
          </View>
        </View>
        <Avatar name={currentUser.name} color={currentUser.avatarColor} size={46} />
      </View>

      {/* Pending consent alert */}
      {pendingTransfers.length > 0 ? (
        <Pressable onPress={() => onNavigate("more")}>
          <Card style={styles.alertCard}>
            <View style={styles.alertIcon}>
              <Ionicons name="shield-checkmark" size={18} color={colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>
                {pendingTransfers.length} inter-hospital request
                {pendingTransfers.length > 1 ? "s" : ""} awaiting patient consent
              </Text>
              <Text style={styles.alertBody} numberOfLines={2}>
                {pendingTransfers[0].patientName}: {pendingTransfers[0].sourceHospitalName} →{" "}
                {pendingTransfers[0].destinationHospitalName}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.amber} />
          </Card>
        </Pressable>
      ) : null}

      {/* KPI grid */}
      <View style={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <Pressable key={kpi.label} style={styles.kpi} onPress={() => onNavigate(kpi.tab)}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={styles.kpiLabel}>{kpi.label}</Text>
              <Ionicons name={kpi.icon} size={15} color={colors.teal} />
            </View>
            <Text style={styles.kpiValue}>{kpi.value}</Text>
            <Text style={styles.kpiCaption}>{kpi.caption}</Text>
          </Pressable>
        ))}
      </View>

      {/* Hospital app switcher */}
      <SectionTitle
        icon="business-outline"
        title="Hospital apps & databases"
        subtitle="Each hospital has its own schema, custom fields and branding"
        right={
          <Pressable onPress={() => onNavigate("more")}>
            <Text style={styles.link}>Manage schema</Text>
          </Pressable>
        }
      />
      <View style={{ gap: spacing.sm, marginBottom: spacing.sm }}>
        {state.hospitals.map((hospital) => {
          const active = hospital.id === activeHospital.id;
          const recordCount = state.patientRecords.filter(
            (r) => r.hospitalId === hospital.id
          ).length;
          return (
            <Pressable
              key={hospital.id}
              onPress={() => setActiveHospitalId(hospital.id)}
              style={[styles.hospitalRow, active && { borderColor: hospital.accentColor }]}
            >
              <View style={[styles.hospitalDot, { backgroundColor: hospital.accentColor }]}>
                <Ionicons name="business" size={14} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.hospitalName} numberOfLines={1}>
                  {hospital.appName}
                </Text>
                <Text style={styles.hospitalMeta} numberOfLines={1}>
                  {hospital.name} · {hospital.city}
                </Text>
                <View style={{ flexDirection: "row", gap: 5, marginTop: 5, flexWrap: "wrap" }}>
                  <Badge label={hospital.code} color={hospital.accentColor} />
                  <Pill label={`${hospital.customFieldsSchema.length} custom fields`} mono />
                  <Pill label={`${recordCount} charts`} mono />
                </View>
              </View>
              {active ? (
                <Ionicons name="checkmark-circle" size={18} color={hospital.accentColor} />
              ) : (
                <Ionicons name="chevron-forward" size={16} color={colors.mutedLight} />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Recent remote lab results */}
      <SectionTitle
        icon="flask-outline"
        title="Latest verified results"
        subtitle="Patients download signed reports without travelling in"
        right={
          <Pressable onPress={() => onNavigate("labs")}>
            <Text style={styles.link}>View all</Text>
          </Pressable>
        }
      />
      {visibleLabs.slice(0, 2).map((lab) => {
        const tone = statusTone(lab.abnormalFlag);
        return (
          <Pressable key={lab.id} onPress={() => onNavigate("labs")}>
            <Card style={{ marginBottom: spacing.sm }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <Text style={styles.labName} numberOfLines={2}>
                  {lab.testName}
                </Text>
                <Pill label={lab.abnormalFlag} mono tone={lab.abnormalFlag} />
              </View>
              <Text style={styles.labMeta} numberOfLines={1}>
                {lab.patientName} · {lab.globalMrn} · {lab.performedAt}
              </Text>
              <View style={styles.labFootRow}>
                <View style={{ flexDirection: "row", gap: 4, flexWrap: "wrap", flex: 1 }}>
                  {lab.metrics.slice(0, 2).map((m) => (
                    <Pill
                      key={m.parameter}
                      label={`${m.parameter}: ${m.value} ${m.unit}`}
                      mono
                      tone={m.flag}
                    />
                  ))}
                </View>
                <Text style={[styles.downloadCount, { color: tone.fg }]}>
                  <Ionicons name="download-outline" size={10} /> {lab.remoteDownloadCount}
                </Text>
              </View>
            </Card>
          </Pressable>
        );
      })}

      {visibleLabs.length === 0 ? (
        <Card>
          <Text style={styles.labMeta}>No verified lab panels yet for this patient.</Text>
        </Card>
      ) : null}

      {/* Audit ledger */}
      <SectionTitle
        icon="shield-checkmark-outline"
        title="Security & consent ledger"
        subtitle={online ? `Synced with ${apiBaseUrl.replace(/^https?:\/\//, "")}` : "Offline demo ledger"}
      />
      <Card padded={false} style={{ paddingHorizontal: spacing.md }}>
        {state.accessAuditLogs.slice(0, 4).map((log, index, arr) => (
          <View
            key={log.id}
            style={[styles.auditRow, index < arr.length - 1 && styles.auditDivider]}
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
                <Pill label={log.status} tone={log.status} mono />
                <Text style={styles.auditActor}>{log.actorName}</Text>
              </View>
              <Text style={styles.auditAction} numberOfLines={2}>
                {log.action}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 3 }}>
              <Text style={styles.auditMrn}>{log.targetMrn}</Text>
              <Text style={styles.auditLevel}>L{log.clearanceUsed}</Text>
            </View>
          </View>
        ))}
      </Card>

      <View style={{ height: spacing.md }} />
      <Text style={styles.footerNote}>
        {activeHospital.name} · {activeHospital.specialtyFocus}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  greetingEyebrow: { fontSize: 9, fontWeight: "800", letterSpacing: 1, color: colors.teal },
  greetingTitle: { fontSize: 17, fontWeight: "800", color: colors.ink, marginTop: 3 },
  greetingSub: { fontSize: 10.5, color: colors.muted, marginTop: 2 },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.amberSoft,
    borderColor: colors.amberBorder,
  },
  alertIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  alertTitle: { fontSize: 12, fontWeight: "800", color: "#78350F" },
  alertBody: { fontSize: 10.5, color: "#92400E", marginTop: 2, lineHeight: 15 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  kpi: {
    width: "48.5%",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
  },
  kpiLabel: { fontSize: 10, fontWeight: "700", color: colors.muted, flex: 1 },
  kpiValue: { fontSize: 22, fontWeight: "800", color: colors.ink, marginTop: 4 },
  kpiCaption: { fontSize: 9.5, color: colors.muted, marginTop: 1 },
  link: { fontSize: 10.5, fontWeight: "800", color: colors.teal },
  hospitalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
  },
  hospitalDot: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  hospitalName: { fontSize: 12.5, fontWeight: "800", color: colors.ink },
  hospitalMeta: { fontSize: 10, color: colors.muted, marginTop: 1 },
  labName: { fontSize: 12.5, fontWeight: "800", color: colors.ink, flex: 1, lineHeight: 17 },
  labMeta: { fontSize: 10, color: colors.muted, marginTop: 4 },
  labFootRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  downloadCount: { fontSize: 10, fontWeight: "800", fontFamily: monoFont },
  auditRow: { flexDirection: "row", gap: spacing.sm, paddingVertical: spacing.md },
  auditDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  auditActor: { fontSize: 11, fontWeight: "800", color: colors.ink },
  auditAction: { fontSize: 10.5, color: colors.muted, marginTop: 3, lineHeight: 15 },
  auditMrn: { fontSize: 9.5, fontFamily: monoFont, color: colors.inkSoft },
  auditLevel: { fontSize: 9, color: colors.mutedLight, fontFamily: monoFont },
  footerNote: {
    fontSize: 9.5,
    color: colors.mutedLight,
    textAlign: "center",
    marginTop: spacing.sm,
  },
});
