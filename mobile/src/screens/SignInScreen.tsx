import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../store";
import { Avatar, Button, Field, Pill } from "../ui";
import { colors, radius, shadow, spacing } from "../theme";

type RoleFilter = "ALL" | "DOCTOR" | "PATIENT" | "ADMIN";

const ROLE_COPY: Record<RoleFilter, string> = {
  ALL: "All identities",
  DOCTOR: "Doctors",
  PATIENT: "Patients",
  ADMIN: "Admins",
};

export default function SignInScreen() {
  const { state, signIn, online, apiBaseUrl, saveApiBaseUrl } = useApp();
  const insets = useSafeAreaInsets();
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [serverUrl, setServerUrl] = useState(apiBaseUrl);
  const [showServer, setShowServer] = useState(false);
  const [checking, setChecking] = useState(false);

  const users = state.users.filter((u) =>
    roleFilter === "ALL" ? true : u.role === roleFilter
  );

  const hospitalName = (id: number | null) =>
    state.hospitals.find((h) => h.id === id)?.name ?? "Multi-hospital network";

  const checkServer = async () => {
    setChecking(true);
    try {
      await saveApiBaseUrl(serverUrl);
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.brandRow}>
              <View style={styles.logo}>
                <Ionicons name="medkit" size={22} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>MEDLEDGER NETWORK</Text>
                <Text style={styles.brand}>CarePulse</Text>
              </View>
              <Pressable
                onPress={() => setShowServer((s) => !s)}
                style={styles.statusPill}
              >
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: online ? "#34D399" : "#FBBF24" },
                  ]}
                />
                <Text style={styles.statusText}>
                  {online ? "Live DB" : "Demo"}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.headline}>
              The hospital app for records, remote results and consented
              transfers.
            </Text>
            <Text style={styles.sub}>
              Sign in with your hospital identity. Doctors only see what their
              clearance allows, patients own their results and approve every
              inter-hospital transfer.
            </Text>

            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <Text style={styles.heroStatValue}>{state.hospitals.length}</Text>
                <Text style={styles.heroStatLabel}>Connected{"\n"}hospitals</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStat}>
                <Text style={styles.heroStatValue}>
                  {state.patientRecords.length}
                </Text>
                <Text style={styles.heroStatLabel}>Patient{"\n"}records</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStat}>
                <Text style={styles.heroStatValue}>{state.labResults.length}</Text>
                <Text style={styles.heroStatLabel}>Verified{"\n"}lab panels</Text>
              </View>
            </View>
          </View>

          <View style={styles.sheet}>
            {showServer ? (
              <View style={styles.serverBox}>
                <Text style={styles.serverTitle}>Hospital server URL</Text>
                <Text style={styles.serverBody}>
                  Expo Go cannot reach <Text style={{ fontWeight: "700" }}>localhost</Text>. Use
                  the sandbox preview URL, or your computer&apos;s LAN IP (e.g.
                  http://192.168.1.24:3000) while the web server runs.
                </Text>
                <Field
                  label="API base URL"
                  value={serverUrl}
                  onChangeText={setServerUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  placeholder="https://your-hospital-server.app"
                />
                <Button
                  label={checking ? "Testing connection…" : "Test & save server"}
                  icon="cloud-upload-outline"
                  loading={checking}
                  onPress={checkServer}
                />
              </View>
            ) : null}

            <View style={styles.filterRow}>
              {(["ALL", "DOCTOR", "PATIENT", "ADMIN"] as RoleFilter[]).map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setRoleFilter(r)}
                  style={[
                    styles.filterChip,
                    roleFilter === r && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      roleFilter === r && { color: "#FFFFFF" },
                    ]}
                  >
                    {ROLE_COPY[r]}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.listLabel}>Select your identity to continue</Text>

            {users.map((user) => (
              <Pressable
                key={user.id}
                onPress={() => signIn(user.id)}
                style={({ pressed }) => [
                  styles.identity,
                  pressed && { borderColor: colors.teal, backgroundColor: colors.tealSoft },
                ]}
              >
                <Avatar name={user.name} color={user.avatarColor} size={42} />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <Text style={styles.identityName}>{user.name}</Text>
                    <Pill label={user.role} icon={user.role === "PATIENT" ? "person" : user.role === "ADMIN" ? "shield-half" : "medkit"} />
                  </View>
                  <Text style={styles.identityMeta}>
                    {user.title} · {user.specialty}
                  </Text>
                  <Text style={styles.identityHospital} numberOfLines={1}>
                    <Ionicons name="business" size={10} color={colors.teal} />{" "}
                    {hospitalName(user.hospitalId)}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
                    <Pill
                      label={`Clearance L${user.clearanceLevel}`}
                      icon="lock-closed"
                      mono
                    />
                    <Pill label={user.badgeNumber} mono />
                    {user.patientGlobalMrn ? (
                      <Pill label={user.patientGlobalMrn} mono />
                    ) : null}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.mutedLight} />
              </Pressable>
            ))}

            <Pressable onPress={() => setShowServer((s) => !s)} style={styles.serverToggle}>
              <Ionicons name="server-outline" size={13} color={colors.teal} />
              <Text style={styles.serverToggleText}>
                {showServer ? "Hide server settings" : "Server connection settings"}
              </Text>
            </Pressable>

            <Text style={styles.legal}>
              Zero-trust access · every record read is written to the immutable
              hospital audit ledger. Break-glass overrides are always reported.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.xl },
  brandRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.xl },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: { color: "#5EEAD4", fontSize: 9.5, fontWeight: "800", letterSpacing: 1.6 },
  brand: { color: "#FFFFFF", fontSize: 22, fontWeight: "800", letterSpacing: -0.4 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.09)",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { color: "#E2E8F0", fontSize: 10, fontWeight: "700" },
  headline: { color: "#FFFFFF", fontSize: 22, fontWeight: "800", lineHeight: 28 },
  sub: { color: "#94A3B8", fontSize: 12, lineHeight: 18, marginTop: spacing.sm },
  heroStats: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.xl,
  },
  heroStat: { flex: 1, alignItems: "center" },
  heroStatValue: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  heroStatLabel: {
    color: "#94A3B8",
    fontSize: 9,
    marginTop: 2,
    textAlign: "center",
    lineHeight: 12,
  },
  heroDivider: { width: 1, height: 26, backgroundColor: "rgba(255,255,255,0.12)" },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: spacing.lg,
    minHeight: 420,
  },
  filterRow: { flexDirection: "row", gap: 6, marginBottom: spacing.md },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  filterChipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  filterChipText: { fontSize: 10.5, fontWeight: "700", color: colors.inkSoft },
  listLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: colors.muted,
    marginBottom: spacing.sm,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow,
  },
  identityName: { fontSize: 13, fontWeight: "800", color: colors.ink },
  identityMeta: { fontSize: 10.5, color: colors.muted, marginTop: 2 },
  identityHospital: { fontSize: 10.5, color: colors.teal, marginTop: 3, fontWeight: "600" },
  serverBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  serverTitle: { fontSize: 12, fontWeight: "800", color: colors.ink, marginBottom: 4 },
  serverBody: { fontSize: 10.5, color: colors.muted, lineHeight: 16, marginBottom: spacing.md },
  serverToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
  },
  serverToggleText: { fontSize: 11, fontWeight: "700", color: colors.teal },
  legal: {
    fontSize: 9.5,
    color: colors.mutedLight,
    textAlign: "center",
    lineHeight: 14,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
});
