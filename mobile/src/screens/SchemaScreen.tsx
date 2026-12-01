import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store";
import type { CustomFieldDefinition, FieldType } from "../types";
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

const autoKey = (label: string) =>
  label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+(.)/g, (_, chr: string) => chr.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, "") || `field${Date.now()}`;

export default function SchemaScreen() {
  const { state, activeHospital, setActiveHospitalId, saveSchema, currentUser } = useApp();
  const [fieldOpen, setFieldOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState("Specialty Telemetry");
  const [type, setType] = useState<FieldType>("text");
  const [minClearance, setMinClearance] = useState(2);
  const [options, setOptions] = useState("");
  const [newDept, setNewDept] = useState("");
  const [saving, setSaving] = useState(false);

  const schema = activeHospital.customFieldsSchema;

  const addField = async () => {
    if (!label.trim()) return;
    const field: CustomFieldDefinition = {
      key: autoKey(label),
      label: label.trim(),
      type,
      unit: unit.trim() || undefined,
      category: category.trim() || "Clinical metric",
      required: false,
      minClearance,
      options:
        type === "select"
          ? options
              .split(",")
              .map((option) => option.trim())
              .filter(Boolean)
          : undefined,
    };
    setSaving(true);
    try {
      await saveSchema(activeHospital.id, activeHospital.departments, [...schema, field]);
      setFieldOpen(false);
      setLabel("");
      setUnit("");
      setOptions("");
    } finally {
      setSaving(false);
    }
  };

  const removeField = (key: string) => {
    Alert.alert("Remove custom field", "Existing records keep their stored values, but the field will no longer render in this hospital's app.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          saveSchema(
            activeHospital.id,
            activeHospital.departments,
            schema.filter((field) => field.key !== key)
          ),
      },
    ]);
  };

  const addDepartment = async () => {
    if (!newDept.trim()) return;
    await saveSchema(activeHospital.id, [...activeHospital.departments, newDept.trim()], schema);
    setNewDept("");
  };

  return (
    <Screen>
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <View style={styles.heroIcon}>
            <Ionicons name="construct" size={18} color={colors.teal} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Hospital database schemas</Text>
            <Text style={styles.heroSub}>Every hospital defines its own record structure</Text>
          </View>
        </View>
        <Text style={styles.heroBody}>
          Custom fields are rendered dynamically in the patient chart, can require their own
          clearance level, and are mapped automatically when a patient transfers between hospitals.
        </Text>
      </Card>

      <SectionTitle icon="business-outline" title="Switch hospital app" />
      <View style={{ gap: spacing.sm, marginBottom: spacing.sm }}>
        {state.hospitals.map((hospital) => {
          const active = hospital.id === activeHospital.id;
          return (
            <Pressable
              key={hospital.id}
              onPress={() => setActiveHospitalId(hospital.id)}
              style={[styles.hospitalRow, active && { borderColor: hospital.accentColor }]}
            >
              <View style={[styles.hospitalIcon, { backgroundColor: hospital.accentColor }]}>
                <Ionicons name="business" size={14} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.hospitalName}>{hospital.name}</Text>
                <Text style={styles.hospitalMeta}>
                  {hospital.appName} · {hospital.city}
                </Text>
                <View style={{ flexDirection: "row", gap: 5, marginTop: 5, flexWrap: "wrap" }}>
                  <Pill label={hospital.code} mono />
                  <Pill label={`${hospital.customFieldsSchema.length} fields`} mono />
                  <Pill label={`${hospital.departments.length} departments`} mono />
                </View>
              </View>
              {active ? <Ionicons name="checkmark-circle" size={18} color={hospital.accentColor} /> : null}
            </Pressable>
          );
        })}
      </View>

      <SectionTitle
        icon="list-outline"
        title={`${activeHospital.code} fields (${schema.length})`}
        right={
          <Pressable onPress={() => setFieldOpen(true)}>
            <Text style={styles.link}>+ Add field</Text>
          </Pressable>
        }
      />
      <Card>
        {schema.map((field, index) => (
          <View key={field.key} style={[styles.fieldRow, index < schema.length - 1 && styles.fieldDivider]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>{field.label}</Text>
              <Text style={styles.fieldKey}>
                {field.key} · {field.type}
                {field.unit ? ` (${field.unit})` : ""}
              </Text>
              <View style={{ flexDirection: "row", gap: 5, marginTop: 4, flexWrap: "wrap" }}>
                <Pill label={field.category} />
                <Pill
                  label={`L${field.minClearance}`}
                  icon="lock-closed"
                  tone={field.minClearance >= 4 ? "CRITICAL" : undefined}
                  mono
                />
              </View>
            </View>
            <Pressable onPress={() => removeField(field.key)} hitSlop={8} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={15} color={colors.rose} />
            </Pressable>
          </View>
        ))}
        {schema.length === 0 ? (
          <EmptyState
            icon="construct-outline"
            title="No custom fields defined"
            body="Add the first specialty field for this hospital's mobile app."
            action={<Button label="Add field" icon="add" onPress={() => setFieldOpen(true)} />}
          />
        ) : null}
      </Card>

      <SectionTitle icon="layers-outline" title={`Departments (${activeHospital.departments.length})`} />
      <Card>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginBottom: spacing.md }}>
          {activeHospital.departments.map((department) => (
            <Pill key={department} label={department} icon="checkmark-circle" />
          ))}
        </View>
        <Field
          label="Add a department"
          value={newDept}
          onChangeText={setNewDept}
          placeholder="e.g. Paediatric Cardiology"
        />
        <Button
          label="Add department"
          icon="add-outline"
          variant="outline"
          disabled={!newDept.trim()}
          onPress={addDepartment}
        />
      </Card>

      <Text style={styles.footNote}>
        Signed in as {currentUser?.name} · schema changes are written to the hospital audit ledger.
      </Text>

      <Sheet
        visible={fieldOpen}
        onClose={() => setFieldOpen(false)}
        title="Add custom field"
        subtitle={`${activeHospital.name} · rendered inside the ${activeHospital.appName} chart`}
      >
        <Field
          label="Clinical field label *"
          value={label}
          onChangeText={setLabel}
          placeholder="e.g. Pulmonary artery systolic pressure"
        />
        <ChoiceRow
          label="Data type"
          value={type}
          onChange={(value) => setType(value)}
          options={[
            { label: "Text", value: "text" },
            { label: "Number", value: "number" },
            { label: "Select", value: "select" },
            { label: "Yes / No", value: "boolean" },
          ]}
        />
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Field label="Unit (optional)" value={unit} onChangeText={setUnit} placeholder="mmHg" />
          </View>
          <View style={{ flex: 1.4 }}>
            <Field label="Category" value={category} onChangeText={setCategory} />
          </View>
        </View>
        <ChoiceRow
          label="Minimum clearance to view"
          value={minClearance}
          onChange={setMinClearance}
          options={[1, 2, 3, 4].map((level) => ({ label: `L${level}`, value: level }))}
        />
        {type === "select" ? (
          <Field
            label="Options (comma separated)"
            value={options}
            onChangeText={setOptions}
            placeholder="Low risk, Moderate risk, High priority"
          />
        ) : null}
        <Button
          label={`Add field to ${activeHospital.code}`}
          icon="add-circle-outline"
          loading={saving}
          disabled={!label.trim()}
          onPress={addField}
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
  hospitalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  hospitalIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  hospitalName: { fontSize: 12, fontWeight: "800", color: colors.ink },
  hospitalMeta: { fontSize: 9.5, color: colors.muted, marginTop: 1 },
  link: { fontSize: 10.5, fontWeight: "800", color: colors.teal },
  fieldRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, paddingVertical: 9 },
  fieldDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: colors.ink },
  fieldKey: { fontSize: 9.5, color: colors.muted, fontFamily: monoFont, marginTop: 2 },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    backgroundColor: colors.roseSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  footNote: {
    fontSize: 9.5,
    color: colors.mutedLight,
    textAlign: "center",
    lineHeight: 14,
    paddingHorizontal: spacing.md,
  },
});
