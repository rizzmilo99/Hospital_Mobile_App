import React, { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store";
import type { CustomData, PatientRecord } from "../types";
import {
  Button,
  Card,
  ChoiceRow,
  EmptyState,
  Field,
  KeyValue,
  Pill,
  Screen,
  SectionTitle,
  Sheet,
} from "../ui";
import { colors, monoFont, radius, spacing } from "../theme";

const STATUS_FILTERS = ["ALL", "CRITICAL", "MONITORING", "STABLE", "TRANSFERRED_IN"];

type FormState = {
  patientName: string;
  globalMrn: string;
  age: string;
  gender: string;
  bloodType: string;
  allergies: string;
  homeLocation: string;
  department: string;
  requiredClearance: number;
  clinicalStatus: string;
  primaryDiagnosis: string;
  clinicalSummary: string;
  bp: string;
  hr: string;
  spo2: string;
  temp: string;
};

const blankForm = (department: string, mrn: string): FormState => ({
  patientName: "",
  globalMrn: mrn,
  age: "46",
  gender: "Female",
  bloodType: "O+",
  allergies: "None Known (NKDA)",
  homeLocation: "Regional catchment (95 miles away)",
  department,
  requiredClearance: 2,
  clinicalStatus: "MONITORING",
  primaryDiagnosis: "",
  clinicalSummary: "",
  bp: "124/78 mmHg",
  hr: "74",
  spo2: "98",
  temp: "36.7 °C",
});

const randomMrn = () => `MRN-${Math.floor(100000 + Math.random() * 900000)}`;

export default function RecordsScreen() {
  const {
    state,
    currentUser,
    activeHospital,
    setActiveHospitalId,
    breakGlassIds,
    emergencyOverride,
    hasRecordAccess,
    createRecord,
    updateRecord,
    deleteRecord,
    refreshing,
    refresh,
  } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [networkScope, setNetworkScope] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PatientRecord | null>(null);
  const [form, setForm] = useState<FormState>(blankForm(activeHospital.departments[0], randomMrn()));
  const [customValues, setCustomValues] = useState<CustomData>({});
  const [saving, setSaving] = useState(false);

  const isPatient = currentUser?.role === "PATIENT";
  const schema = activeHospital.customFieldsSchema;

  const filtered = useMemo(() => {
    return state.patientRecords.filter((record) => {
      if (isPatient && record.globalMrn !== currentUser?.patientGlobalMrn) return false;
      if (!isPatient && !networkScope && record.hospitalId !== activeHospital.id) return false;
      if (statusFilter !== "ALL" && record.clinicalStatus !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          record.patientName.toLowerCase().includes(q) ||
          record.globalMrn.toLowerCase().includes(q) ||
          record.primaryDiagnosis.toLowerCase().includes(q) ||
          record.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeHospital.id, currentUser?.patientGlobalMrn, isPatient, networkScope, search, state.patientRecords, statusFilter]);

  const selected = filtered.find((r) => r.id === selectedId) ?? null;
  const hospitalOf = (id: number) => state.hospitals.find((h) => h.id === id);

  const openCreate = () => {
    const defaults: CustomData = {};
    for (const field of schema) {
      defaults[field.key] =
        field.type === "number"
          ? 50
          : field.type === "boolean"
          ? true
          : field.type === "select"
          ? field.options?.[0] ?? ""
          : "";
    }
    setCustomValues(defaults);
    setEditing(null);
    setForm(blankForm(activeHospital.departments[0], randomMrn()));
    setFormOpen(true);
  };

  const openEdit = (record: PatientRecord) => {
    setEditing(record);
    setCustomValues({ ...record.customData });
    setForm({
      patientName: record.patientName,
      globalMrn: record.globalMrn,
      age: String(record.age),
      gender: record.gender,
      bloodType: record.bloodType,
      allergies: record.allergies.join(", "),
      homeLocation: record.homeLocation,
      department: record.department,
      requiredClearance: record.requiredClearance,
      clinicalStatus: record.clinicalStatus,
      primaryDiagnosis: record.primaryDiagnosis,
      clinicalSummary: record.clinicalSummary,
      bp: record.vitals.bp,
      hr: String(record.vitals.hr),
      spo2: String(record.vitals.spo2),
      temp: record.vitals.temp,
    });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.patientName.trim() || !form.primaryDiagnosis.trim()) return;
    setSaving(true);
    try {
      const vitals = {
        bp: form.bp,
        hr: Number(form.hr) || 74,
        spo2: Number(form.spo2) || 98,
        temp: form.temp,
        respRate: 16,
      };
      if (editing) {
        await updateRecord(editing.id, {
          department: form.department,
          requiredClearance: form.requiredClearance,
          clinicalStatus: form.clinicalStatus,
          primaryDiagnosis: form.primaryDiagnosis,
          clinicalSummary: form.clinicalSummary || editing.clinicalSummary,
          vitals,
          customData: customValues,
        });
      } else {
        await createRecord({
          hospitalId: activeHospital.id,
          patientName: form.patientName.trim(),
          globalMrn: form.globalMrn,
          age: Number(form.age) || 40,
          gender: form.gender,
          bloodType: form.bloodType,
          allergies: form.allergies,
          homeLocation: form.homeLocation,
          department: form.department,
          requiredClearance: form.requiredClearance,
          clinicalStatus: form.clinicalStatus,
          primaryDiagnosis: form.primaryDiagnosis.trim(),
          clinicalSummary:
            form.clinicalSummary ||
            "Admitted via the hospital mobile workstation. Custom departmental schema metrics initialised.",
          vitals,
          customData: customValues,
        });
      }
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (record: PatientRecord) => {
    Alert.alert(
      "Archive patient record",
      `${record.patientName} (${record.globalMrn}) will be removed from the ${activeHospital.code} database.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          style: "destructive",
          onPress: async () => {
            setSelectedId(null);
            await deleteRecord(record.id);
          },
        },
      ]
    );
  };

  const recordHospital = selected ? hospitalOf(selected.hospitalId) : activeHospital;
  const unlocked = selected ? hasRecordAccess(selected) : false;

  if (selected) {
    return (
      <Screen
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => refresh()} tintColor={colors.teal} />
        }
      >
        <Pressable onPress={() => setSelectedId(null)} style={styles.backRow}>
          <Ionicons name="chevron-back" size={16} color={colors.teal} />
          <Text style={styles.backText}>All patient records</Text>
        </Pressable>

        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap" }}>
                <View style={[styles.hospitalTag, { backgroundColor: recordHospital?.accentColor }]}>
                  <Text style={styles.hospitalTagText}>{recordHospital?.code}</Text>
                </View>
                <Pill label={selected.globalMrn} mono />
                <Pill label={selected.clinicalStatus.replace("_", " ")} tone={selected.clinicalStatus} />
              </View>
              <Text style={styles.patientName}>{selected.patientName}</Text>
              <Text style={styles.patientMeta}>
                {selected.age} yrs · {selected.gender} · {selected.bloodType} ·{" "}
                {selected.department}
              </Text>
            </View>
            <Ionicons
              name={unlocked ? "lock-open" : "lock-closed"}
              size={20}
              color={unlocked ? colors.teal : colors.rose}
            />
          </View>

          {selected.transferredFromHospitalId ? (
            <View style={styles.transferBanner}>
              <Ionicons name="swap-horizontal" size={14} color={colors.sky} />
              <Text style={styles.transferBannerText}>
                Imported from {hospitalOf(selected.transferredFromHospitalId)?.name} under patient
                consent · {selected.transferAuditHash ?? "verified"}
              </Text>
            </View>
          ) : null}
        </Card>

        {!unlocked ? (
          <Card style={styles.gateCard}>
            <View style={styles.gateIcon}>
              <Ionicons name="shield-half" size={26} color={colors.rose} />
            </View>
            <Text style={styles.gateTitle}>
              Level {selected.requiredClearance} clinical clearance required
            </Text>
            <Text style={styles.gateBody}>
              You are signed in as {currentUser?.name} with Clearance Level{" "}
              {currentUser?.clearanceLevel}. This chart ({selected.globalMrn}) at{" "}
              {recordHospital?.name} contains protected Level-{selected.requiredClearance} data.
              Records stay hidden until a cleared clinician or emergency override is used.
            </Text>
            <View style={{ gap: spacing.sm }}>
              <Button
                label="Emergency break-glass override (audited)"
                icon="warning-outline"
                variant="danger"
                onPress={() => emergencyOverride(selected)}
              />
              <Button
                label="Sign in as a Level-4 cleared physician"
                icon="key-outline"
                variant="outline"
                onPress={() =>
                  Alert.alert(
                    "Clearance required",
                    "Sign out from the More tab and choose Dr. Elena Vance (Level 4) to open this restricted chart."
                  )
                }
              />
            </View>
            <Text style={styles.gateLegal}>
              Unauthorized and break-glass reads are written to the immutable audit ledger.
            </Text>
          </Card>
        ) : (
          <>
            {/* Vitals */}
            <SectionTitle icon="pulse-outline" title="Vitals & telemetry" />
            <View style={styles.vitalsGrid}>
              {[
                { label: "Blood pressure", value: selected.vitals.bp, icon: "heart-outline" as const },
                { label: "Heart rate", value: `${selected.vitals.hr} bpm`, icon: "pulse-outline" as const },
                { label: "SpO₂", value: `${selected.vitals.spo2}%`, icon: "water-outline" as const },
                { label: "Temperature", value: selected.vitals.temp, icon: "thermometer-outline" as const },
              ].map((vital) => (
                <View key={vital.label} style={styles.vitalTile}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={styles.vitalLabel}>{vital.label}</Text>
                    <Ionicons name={vital.icon} size={13} color={colors.teal} />
                  </View>
                  <Text style={styles.vitalValue}>{vital.value}</Text>
                </View>
              ))}
            </View>

            {/* Allergies + attending */}
            <Card style={{ backgroundColor: colors.roseSoft, borderColor: colors.roseBorder }}>
              <Text style={styles.alertLabel}>Documented allergies</Text>
              <Text style={styles.alertValue}>{selected.allergies.join(" · ")}</Text>
            </Card>
            <Card>
              <KeyValue label="Attending physician" value={selected.attendingDoctorName} />
              <KeyValue label="Department" value={selected.department} />
              <KeyValue label="Residence" value={selected.homeLocation} />
              <KeyValue label="Required clearance" value={`Level ${selected.requiredClearance}`} mono />
              <KeyValue label="Record source" value={`${recordHospital?.appName}`} />
            </Card>

            {/* Custom schema */}
            <SectionTitle
              icon="construct-outline"
              title={`${recordHospital?.code} custom schema`}
              subtitle="Fields defined by this hospital's own database structure"
            />
            <Card>
              {schema.map((field, index) => {
                const raw = selected.customData?.[field.key];
                const fieldUnlocked =
                  currentUser?.role === "PATIENT" ||
                  breakGlassIds.includes(selected.id) ||
                  (currentUser?.clearanceLevel ?? 0) >= field.minClearance;
                return (
                  <View
                    key={field.key}
                    style={[styles.schemaRow, index < schema.length - 1 && styles.schemaDivider]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.schemaCategory}>
                        {field.category} · L{field.minClearance}
                      </Text>
                      <Text style={styles.schemaLabel}>{field.label}</Text>
                    </View>
                    <Text style={[styles.schemaValue, !fieldUnlocked && { color: colors.rose, fontSize: 10 }]}>
                      {!fieldUnlocked
                        ? `🔒 Level ${field.minClearance}`
                        : typeof raw === "boolean"
                        ? raw
                          ? "Yes / Active"
                          : "No / Inactive"
                        : raw !== undefined && raw !== ""
                        ? `${raw}${field.unit ? ` ${field.unit}` : ""}`
                        : "Not recorded"}
                    </Text>
                  </View>
                );
              })}
            </Card>

            <Card>
              <Text style={styles.summaryLabel}>Primary diagnosis</Text>
              <Text style={styles.summaryDiagnosis}>{selected.primaryDiagnosis}</Text>
              <View style={styles.hr} />
              <Text style={styles.summaryLabel}>Clinical progress & consultations</Text>
              <Text style={styles.summaryBody}>{selected.clinicalSummary}</Text>
            </Card>

            {!isPatient ? (
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <Button
                  label="Update chart"
                  icon="create-outline"
                  onPress={() => openEdit(selected)}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Archive"
                  icon="trash-outline"
                  variant="outline"
                  onPress={() => confirmDelete(selected)}
                  style={{ flex: 1 }}
                />
              </View>
            ) : (
              <Card style={{ backgroundColor: colors.tealSoft, borderColor: colors.tealBorder }}>
                <Text style={styles.patientNoteTitle}>Your record, your control</Text>
                <Text style={styles.patientNoteBody}>
                  Everything here is read-only for patients. Lab reports can be downloaded from the
                  Labs tab, and every hospital transfer waits for your explicit approval.
                </Text>
              </Card>
            )}
          </>
        )}

        <View style={{ height: spacing.lg }} />
      </Screen>
    );
  }

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => refresh()} tintColor={colors.teal} />
      }
    >
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <View style={[styles.hospitalTag, { backgroundColor: activeHospital.accentColor }]}>
            <Text style={styles.hospitalTagText}>{activeHospital.code}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.listTitle}>{activeHospital.appName}</Text>
            <Text style={styles.listSub} numberOfLines={1}>
              {activeHospital.specialtyFocus}
            </Text>
          </View>
        </View>

        {!isPatient ? (
          <View style={styles.scopeRow}>
            <Pressable
              onPress={() => setNetworkScope(false)}
              style={[styles.scopeChip, !networkScope && styles.scopeChipActive]}
            >
              <Text style={[styles.scopeText, !networkScope && { color: "#FFFFFF" }]}>
                {activeHospital.code} DB
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setNetworkScope(true)}
              style={[styles.scopeChip, networkScope && styles.scopeChipActive]}
            >
              <Text style={[styles.scopeText, networkScope && { color: "#FFFFFF" }]}>
                All hospitals ({state.patientRecords.length})
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.searchBox}>
          <Ionicons name="search" size={15} color={colors.mutedLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search name, MRN or diagnosis"
            placeholderTextColor={colors.mutedLight}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons name="close-circle" size={15} color={colors.mutedLight} />
            </Pressable>
          ) : null}
        </View>

        <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap" }}>
          {STATUS_FILTERS.map((status) => (
            <Pressable
              key={status}
              onPress={() => setStatusFilter(status)}
              style={[
                styles.statusChip,
                statusFilter === status && { backgroundColor: colors.navy, borderColor: colors.navy },
              ]}
            >
              <Text
                style={[
                  styles.statusChipText,
                  statusFilter === status && { color: "#FFFFFF" },
                ]}
              >
                {status === "ALL" ? "All" : status.replace("_", " ")}
              </Text>
            </Pressable>
          ))}
        </View>

        {!isPatient ? (
          <Button
            label={`Admit patient to ${activeHospital.code}`}
            icon="add-circle-outline"
            onPress={openCreate}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </Card>

      <SectionTitle
        icon="folder-open-outline"
        title={isPatient ? "My hospital records" : `${filtered.length} charts in view`}
        subtitle={`Your clearance L${currentUser?.clearanceLevel} · locked charts stay sealed`}
      />

      {filtered.map((record) => {
        const hosp = hospitalOf(record.hospitalId);
        const accessible = hasRecordAccess(record);
        return (
          <Pressable key={`${record.id}-${record.hospitalId}`} onPress={() => setSelectedId(record.id)}>
            <Card style={{ marginBottom: spacing.sm }}>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
                    <Text style={styles.cardName}>{record.patientName}</Text>
                    <Pill label={record.clinicalStatus.replace("_", " ")} tone={record.clinicalStatus} />
                  </View>
                  <Text style={styles.cardMeta}>
                    {record.globalMrn} · {record.age}y · {record.gender} · {record.department}
                  </Text>
                  <Text style={styles.cardDiagnosis} numberOfLines={2}>
                    {accessible ? record.primaryDiagnosis : "🔒 Restricted clinical record"}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 5, marginTop: 7, flexWrap: "wrap" }}>
                    <View style={[styles.miniTag, { backgroundColor: hosp?.accentColor }]}>
                      <Text style={styles.miniTagText}>{hosp?.code}</Text>
                    </View>
                    <Pill
                      label={accessible ? `Clearance L${record.requiredClearance} verified` : `Requires L${record.requiredClearance}`}
                      icon={accessible ? "lock-open" : "lock-closed"}
                      tone={accessible ? "GRANTED" : "RESTRICTED_BLOCKED"}
                    />
                    {record.transferredFromHospitalId ? (
                      <Pill label="Transferred in" icon="swap-horizontal" tone="TRANSFERRED_IN" />
                    ) : null}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.mutedLight} />
              </View>
            </Card>
          </Pressable>
        );
      })}

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon="folder-open-outline"
            title="No patient records in this view"
            body={
              isPatient
                ? "Your hospital has not filed a chart against your MRN yet. Records appear here as soon as a clinician publishes them."
                : "Try the network-wide scope, clear the search, or admit a new patient into this hospital's database."
            }
            action={
              !isPatient ? (
                <Button label="Admit first patient" icon="add" onPress={openCreate} />
              ) : undefined
            }
          />
        </Card>
      ) : null}

      {/* Create / edit sheet */}
      <Sheet
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Update ${editing.patientName}` : `Admit patient to ${activeHospital.code}`}
        subtitle={`${activeHospital.name} · ${schema.length} custom schema fields`}
      >
        {!editing ? (
          <>
            <Field
              label="Patient full name *"
              value={form.patientName}
              onChangeText={(v) => setForm({ ...form, patientName: v })}
              placeholder="e.g. Amara Okafor"
            />
            <Field
              label="Global medical record number"
              value={form.globalMrn}
              onChangeText={(v) => setForm({ ...form, globalMrn: v })}
              autoCapitalize="characters"
              style={{ fontFamily: monoFont }}
            />
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Field
                  label="Age"
                  value={form.age}
                  onChangeText={(v) => setForm({ ...form, age: v })}
                  keyboardType="number-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <ChoiceRow
                  label="Gender"
                  value={form.gender}
                  onChange={(gender) => setForm({ ...form, gender })}
                  options={[
                    { label: "Female", value: "Female" },
                    { label: "Male", value: "Male" },
                  ]}
                />
              </View>
            </View>
            <ChoiceRow
              label="Blood type"
              value={form.bloodType}
              onChange={(bloodType) => setForm({ ...form, bloodType })}
              options={["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((v) => ({
                label: v,
                value: v,
              }))}
            />
          </>
        ) : null}

        <ChoiceRow
          label="Department"
          value={form.department}
          onChange={(department) => setForm({ ...form, department })}
          options={activeHospital.departments.map((d) => ({
            label: d.split(" ")[0],
            value: d,
          }))}
        />
        <ChoiceRow
          label="Required clearance"
          value={form.requiredClearance}
          onChange={(requiredClearance) => setForm({ ...form, requiredClearance })}
          options={[1, 2, 3, 4].map((level) => ({ label: `L${level}`, value: level }))}
        />
        <ChoiceRow
          label="Clinical status"
          value={form.clinicalStatus}
          onChange={(clinicalStatus) => setForm({ ...form, clinicalStatus })}
          options={["STABLE", "MONITORING", "CRITICAL", "TRANSFERRED_IN"].map((v) => ({
            label: v.replace("_", " "),
            value: v,
          }))}
        />
        <Field
          label="Primary diagnosis *"
          value={form.primaryDiagnosis}
          onChangeText={(v) => setForm({ ...form, primaryDiagnosis: v })}
          placeholder="e.g. Paroxysmal atrial fibrillation"
        />
        <Field
          label="Allergies (comma separated)"
          value={form.allergies}
          onChangeText={(v) => setForm({ ...form, allergies: v })}
        />
        <Field
          label="Clinical summary"
          value={form.clinicalSummary}
          onChangeText={(v) => setForm({ ...form, clinicalSummary: v })}
          multiline
          placeholder="Care plan, context for remote follow-up…"
        />

        <Text style={styles.formSection}>Vitals</Text>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Field label="BP" value={form.bp} onChangeText={(v) => setForm({ ...form, bp: v })} />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="HR"
              value={form.hr}
              keyboardType="number-pad"
              onChangeText={(v) => setForm({ ...form, hr: v })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="SpO₂"
              value={form.spo2}
              keyboardType="number-pad"
              onChangeText={(v) => setForm({ ...form, spo2: v })}
            />
          </View>
        </View>

        <Text style={styles.formSection}>
          {activeHospital.code} custom schema fields
        </Text>
        {schema.map((field) =>
          field.type === "select" && field.options ? (
            <ChoiceRow
              key={field.key}
              label={`${field.label}${field.unit ? ` (${field.unit})` : ""}`}
              value={String(customValues[field.key] ?? field.options[0])}
              onChange={(value) => setCustomValues({ ...customValues, [field.key]: value })}
              options={field.options.map((opt) => ({ label: opt, value: opt }))}
            />
          ) : field.type === "boolean" ? (
            <ChoiceRow
              key={field.key}
              label={field.label}
              value={String(Boolean(customValues[field.key]))}
              onChange={(value) => setCustomValues({ ...customValues, [field.key]: value === "true" })}
              options={[
                { label: "Yes / Active", value: "true" },
                { label: "No / Inactive", value: "false" },
              ]}
            />
          ) : (
            <Field
              key={field.key}
              label={`${field.label}${field.unit ? ` (${field.unit})` : ""}`}
              value={String(customValues[field.key] ?? "")}
              keyboardType={field.type === "number" ? "numeric" : "default"}
              onChangeText={(value) =>
                setCustomValues({
                  ...customValues,
                  [field.key]: field.type === "number" ? Number(value) : value,
                })
              }
            />
          )
        )}

        <Button
          label={editing ? "Save clinical update" : `Save record to ${activeHospital.code}`}
          icon="save-outline"
          loading={saving}
          disabled={!form.patientName.trim() || !form.primaryDiagnosis.trim()}
          onPress={submit}
        />
        <View style={{ height: spacing.sm }} />
        <Button label="Cancel" variant="outline" onPress={() => setFormOpen(false)} />
      </Sheet>
    </Screen>
  );
}


const styles = StyleSheet.create({
  backRow: { flexDirection: "row", alignItems: "center", gap: 3, marginBottom: spacing.sm },
  backText: { fontSize: 11.5, fontWeight: "700", color: colors.teal },
  hospitalTag: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5 },
  hospitalTagText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "800", fontFamily: monoFont },
  patientName: { fontSize: 19, fontWeight: "800", color: colors.ink, marginTop: 6 },
  patientMeta: { fontSize: 10.5, color: colors.muted, marginTop: 2 },
  transferBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.skySoft,
    borderWidth: 1,
    borderColor: colors.skyBorder,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  transferBannerText: { fontSize: 10, color: colors.sky, flex: 1, lineHeight: 14 },
  gateCard: { alignItems: "center", borderColor: colors.roseBorder, borderWidth: 1.5 },
  gateIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.roseSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  gateTitle: { fontSize: 15, fontWeight: "800", color: colors.ink, textAlign: "center" },
  gateBody: {
    fontSize: 11.5,
    color: colors.muted,
    lineHeight: 17,
    textAlign: "center",
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  gateLegal: { fontSize: 9, color: colors.mutedLight, textAlign: "center", marginTop: spacing.md },
  vitalsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md },
  vitalTile: {
    width: "48.5%",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  vitalLabel: { fontSize: 9.5, color: colors.muted, fontWeight: "600", flex: 1 },
  vitalValue: { fontSize: 14, fontWeight: "800", color: colors.ink, fontFamily: monoFont, marginTop: 4 },
  alertLabel: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.6, color: colors.rose, textTransform: "uppercase" },
  alertValue: { fontSize: 12.5, fontWeight: "700", color: "#881337", marginTop: 3 },
  schemaRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm, paddingVertical: 9 },
  schemaDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  schemaCategory: { fontSize: 8.5, fontWeight: "800", letterSpacing: 0.5, color: colors.teal, textTransform: "uppercase" },
  schemaLabel: { fontSize: 11.5, fontWeight: "700", color: colors.ink, marginTop: 2 },
  schemaValue: { fontSize: 11, fontWeight: "700", color: colors.ink, fontFamily: monoFont, maxWidth: "48%", textAlign: "right" },
  summaryLabel: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.6, color: colors.muted, textTransform: "uppercase" },
  summaryDiagnosis: { fontSize: 13, fontWeight: "800", color: colors.ink, marginTop: 4 },
  hr: { height: 1, backgroundColor: colors.lineSoft, marginVertical: spacing.md },
  summaryBody: { fontSize: 11.5, color: colors.inkSoft, lineHeight: 18, marginTop: 4 },
  patientNoteTitle: { fontSize: 12, fontWeight: "800", color: colors.tealInk },
  patientNoteBody: { fontSize: 11, color: colors.tealInk, lineHeight: 16, marginTop: 3 },
  listTitle: { fontSize: 14, fontWeight: "800", color: colors.ink },
  listSub: { fontSize: 10, color: colors.muted, marginTop: 1 },
  scopeRow: {
    flexDirection: "row",
    backgroundColor: colors.lineSoft,
    borderRadius: radius.md,
    padding: 3,
    marginTop: spacing.md,
  },
  scopeChip: { flex: 1, paddingVertical: 7, borderRadius: radius.sm, alignItems: "center" },
  scopeChipActive: { backgroundColor: colors.navy },
  scopeText: { fontSize: 10, fontWeight: "700", color: colors.inkSoft },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    height: 40,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, fontSize: 12, color: colors.ink, paddingVertical: 0 },
  statusChip: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  statusChipText: { fontSize: 9.5, fontWeight: "700", color: colors.inkSoft },
  cardName: { fontSize: 13.5, fontWeight: "800", color: colors.ink },
  cardMeta: { fontSize: 10, color: colors.muted, marginTop: 3 },
  cardDiagnosis: { fontSize: 11, color: colors.inkSoft, marginTop: 5, lineHeight: 15 },
  miniTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  miniTagText: { color: "#FFFFFF", fontSize: 8.5, fontWeight: "800", fontFamily: monoFont },
  formSection: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: colors.muted,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
});
