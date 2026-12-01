import React, { useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../store";
import {
  Avatar,
  Button,
  Card,
  Field,
  Pill,
  Screen,
  SectionTitle,
  Pill as Tag,
} from "../ui";
import { colors, monoFont, radius, spacing } from "../theme";

export default function MoreScreen({
  onNavigate,
}: {
  onNavigate: (screen: "transfers" | "schema") => void;
}) {
  const {
    state,
    currentUser,
    activeHospital,
    online,
    apiBaseUrl,
    saveApiBaseUrl,
    refresh,
    refreshing,
    signIn,
    signOut,
    updateClearance,
  } = useApp();

  const [serverUrl, setServerUrl] = useState(apiBaseUrl);
  const [savingServer, setSavingServer] = useState(false);

  if (!currentUser) return null;

  const pendingTransfers = state.transferRequests.filter(
    (t) => t.status === "PENDING_PATIENT_APPROVAL"
  ).length;

  const testServer = async () => {
    setSavingServer(true);
    try {
      await saveApiBaseUrl(serverUrl);
      await refresh(true);
    } finally {
      setSavingServer(false);
    }
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => refresh()} tintColor={colors.teal} />
      }
    >
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <Avatar name={currentUser.name} color={currentUser.avatarColor} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{currentUser.name}</Text>
            <Text style={styles.meta}>
              {currentUser.title} · {currentUser.specialty}
            </Text>
            <View style={{ flexDirection: "row", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
              <Pill label={`${currentUser.role}`} icon="shield-half" />
              <Pill label={`Clearance L${currentUser.clearanceLevel}`} icon="lock-closed" mono />
              <Pill label={currentUser.badgeNumber} mono />
            </View>
          </View>
        </View>
        <View style={styles.sessionRow}>
          <Ionicons name="business" size={13} color={colors.teal} />
          <Text style={styles.sessionText} numberOfLines={1}>
            {activeHospital.appName} · {activeHospital.code}
          </Text>
        </View>
      </Card>

      <SectionTitle icon="swap-horizontal-outline" title="Quick actions" />
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <Pressable style={styles.action} onPress={() => onNavigate("transfers")}>
          <View style={styles.actionIcon}>
            <Ionicons name="swap-horizontal" size={17} color={colors.teal} />
          </View>
          <Text style={styles.actionTitle}>Transfers</Text>
          <Text style={styles.actionBody}>
            {pendingTransfers ? `${pendingTransfers} awaiting consent` : "Consent queue"}
          </Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => onNavigate("schema")}>
          <View style={styles.actionIcon}>
            <Ionicons name="construct" size={17} color={colors.teal} />
          </View>
          <Text style={styles.actionTitle}>DB schema</Text>
          <Text style={styles.actionBody}>
            {activeHospital.customFieldsSchema.length} custom fields
          </Text>
        </Pressable>
      </View>

      <SectionTitle
        icon="server-outline"
        title="Hospital server"
        subtitle={online ? "Live PostgreSQL-backed API" : "Offline demo snapshot"}
      />
      <Card>
        <View style={{ flexDirection: "row", gap: 6, alignItems: "center", marginBottom: spacing.sm }}>
          <View style={[styles.dot, { backgroundColor: online ? colors.emerald : colors.amber }]} />
          <Text style={styles.serverStatus}>
            {online ? "Connected — changes persist in the hospital database" : "Not reachable — showing bundled demo data"}
          </Text>
        </View>
        <Field
          label="API base URL"
          value={serverUrl}
          onChangeText={setServerUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://your-server.example"
          hint="Expo Go can't reach localhost. Use the sandbox preview URL or your laptop's LAN IP."
        />
        <Button
          label={savingServer ? "Testing connection…" : "Test & save server"}
          icon="cloud-upload-outline"
          loading={savingServer}
          onPress={testServer}
        />
        <View style={{ height: spacing.sm }} />
        <Button
          label="Reload clinical data"
          icon="refresh-outline"
          variant="outline"
          onPress={() => refresh()}
        />
      </Card>

      <SectionTitle
        icon="people-outline"
        title="Switch identity"
        subtitle="Test clearance gates without signing out"
      />
      <Card padded={false} style={{ padding: spacing.sm }}>
        {state.users.map((user) => {
          const active = user.id === currentUser.id;
          return (
            <Pressable
              key={user.id}
              onPress={() => signIn(user.id)}
              style={[styles.userRow, active && { backgroundColor: colors.tealSoft }]}
            >
              <Avatar name={user.name} color={user.avatarColor} size={32} />
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={styles.userName}>{user.name}</Text>
                <Text style={styles.userMeta} numberOfLines={1}>
                  {user.role} · {user.title}
                </Text>
              </View>
              <Tag label={`L${user.clearanceLevel}`} mono tone={user.clearanceLevel >= 4 ? "MONITORING" : undefined} />
              {active ? <Ionicons name="checkmark-circle" size={17} color={colors.teal} /> : null}
            </Pressable>
          );
        })}
      </Card>

      {currentUser.role === "DOCTOR" ? (
        <>
          <SectionTitle icon="key-outline" title="Adjust my clearance" subtitle="Simulate hospital credential changes" />
          <Card>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {[1, 2, 3, 4].map((level) => (
                <Pressable
                  key={level}
                  onPress={() => updateClearance(currentUser.id, level)}
                  style={[
                    styles.levelBtn,
                    currentUser.clearanceLevel === level && styles.levelBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.levelText,
                      currentUser.clearanceLevel === level && { color: "#FFFFFF" },
                    ]}
                  >
                    L{level}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.levelHint}>
              Level 1 general · 2 resident · 3 attending specialist · 4 restricted genomics and
              behavioural health.
            </Text>
          </Card>
        </>
      ) : null}

      <SectionTitle icon="shield-checkmark-outline" title="Audit & consent ledger" />
      <Card padded={false} style={{ paddingHorizontal: spacing.md }}>
        {state.accessAuditLogs.slice(0, 12).map((log, index, arr) => (
          <View key={log.id} style={[styles.auditRow, index < arr.length - 1 && styles.auditDivider]}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
                <Pill label={log.status} tone={log.status} mono />
                <Text style={styles.auditActor}>{log.actorName}</Text>
              </View>
              <Text style={styles.auditAction}>{log.action}</Text>
              <Text style={styles.auditHospital}>{log.hospitalName}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.auditMrn}>{log.targetMrn}</Text>
              <Text style={styles.auditLevel}>L{log.clearanceUsed}</Text>
            </View>
          </View>
        ))}
      </Card>

      <SectionTitle icon="phone-portrait-outline" title="Running this in Expo Go" />
      <Card>
        {[
          "Install Expo Go on your phone (App Store / Play Store).",
          "From the repo root: cd mobile && npm install",
          "Start the bundler: npx expo start",
          "Scan the QR code with Expo Go (Android) or the Camera app (iOS).",
          "Phone and computer must share a Wi-Fi network. Use --tunnel if they can't.",
          "Point the API URL above at the MedLedger web server so records are live.",
        ].map((step, index) => (
          <View key={step} style={styles.helpRow}>
            <View style={styles.helpNum}>
              <Text style={styles.helpNumText}>{index + 1}</Text>
            </View>
            <Text style={styles.helpText}>{step}</Text>
          </View>
        ))}
        <View style={styles.commandBox}>
          <Text style={styles.commandText}>cd mobile{"\n"}npm install{"\n"}npx expo start</Text>
        </View>
      </Card>

      <Button label="Sign out" icon="log-out-outline" variant="outline" onPress={signOut} />
      <Text style={styles.version}>MedLedger CarePulse mobile · Expo SDK 58 · v1.0.0</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 15, fontWeight: "800", color: colors.ink },
  meta: { fontSize: 10, color: colors.muted, marginTop: 2 },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  sessionText: { fontSize: 10.5, color: colors.inkSoft, fontWeight: "600", flex: 1 },
  action: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  actionIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    backgroundColor: colors.tealSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  actionTitle: { fontSize: 12, fontWeight: "800", color: colors.ink },
  actionBody: { fontSize: 9.5, color: colors.muted, marginTop: 2 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  serverStatus: { fontSize: 10, color: colors.inkSoft, flex: 1 },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  userName: { fontSize: 11.5, fontWeight: "700", color: colors.ink },
  userMeta: { fontSize: 9.5, color: colors.muted, marginTop: 1 },
  levelBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    backgroundColor: colors.surface,
  },
  levelBtnActive: { backgroundColor: colors.teal, borderColor: colors.teal },
  levelText: { fontSize: 11, fontWeight: "800", color: colors.inkSoft, fontFamily: monoFont },
  levelHint: { fontSize: 9.5, color: colors.muted, marginTop: spacing.sm, lineHeight: 14 },
  auditRow: { flexDirection: "row", gap: spacing.sm, paddingVertical: spacing.md },
  auditDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  auditActor: { fontSize: 10.5, fontWeight: "800", color: colors.ink },
  auditAction: { fontSize: 10, color: colors.muted, marginTop: 3, lineHeight: 14 },
  auditHospital: { fontSize: 9, color: colors.mutedLight, marginTop: 2 },
  auditMrn: { fontSize: 9, fontFamily: monoFont, color: colors.inkSoft },
  auditLevel: { fontSize: 8.5, color: colors.mutedLight, fontFamily: monoFont },
  helpRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.sm, alignItems: "flex-start" },
  helpNum: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.tealSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  helpNumText: { fontSize: 9, fontWeight: "800", color: colors.teal },
  helpText: { fontSize: 10.5, color: colors.inkSoft, flex: 1, lineHeight: 15 },
  commandBox: {
    backgroundColor: colors.navy,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  commandText: { color: "#5EEAD4", fontFamily: monoFont, fontSize: 10.5, lineHeight: 17 },
  version: {
    fontSize: 9,
    color: colors.mutedLight,
    textAlign: "center",
    marginTop: spacing.md,
  },
});
