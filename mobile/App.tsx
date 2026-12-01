import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { AppProvider, useApp } from "./src/store";
import SignInScreen from "./src/screens/SignInScreen";
import HomeScreen from "./src/screens/HomeScreen";
import RecordsScreen from "./src/screens/RecordsScreen";
import LabsScreen from "./src/screens/LabsScreen";
import ConsultationsScreen from "./src/screens/ConsultationsScreen";
import TransfersScreen from "./src/screens/TransfersScreen";
import SchemaScreen from "./src/screens/SchemaScreen";
import MoreScreen from "./src/screens/MoreScreen";
import { Avatar } from "./src/ui";
import { colors, monoFont, radius, shadow, spacing } from "./src/theme";

type ScreenKey =
  | "home"
  | "records"
  | "labs"
  | "consults"
  | "transfers"
  | "schema"
  | "more";

type TabKey = "home" | "records" | "labs" | "consults" | "more";

const TABS: { key: TabKey; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { key: "home", label: "Home", icon: "grid-outline" },
  { key: "records", label: "Records", icon: "document-text-outline" },
  { key: "labs", label: "Labs", icon: "flask-outline" },
  { key: "consults", label: "Consults", icon: "people-outline" },
  { key: "more", label: "More", icon: "ellipsis-horizontal-circle-outline" },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { booted, currentUser } = useApp();

  if (!booted) {
    return (
      <View style={styles.splash}>
        <View style={styles.splashLogo}>
          <Ionicons name="medkit" size={30} color="#FFFFFF" />
        </View>
        <Text style={styles.splashTitle}>MedLedger CarePulse</Text>
        <Text style={styles.splashSub}>
          Connecting hospital databases, clearance gates and patient consent ledger…
        </Text>
        <ActivityIndicator color="#5EEAD4" style={{ marginTop: spacing.lg }} />
      </View>
    );
  }

  if (!currentUser) return <SignInScreen />;
  return <MainShell />;
}

function MainShell() {
  const { currentUser, activeHospital, online, refreshing, toast, state } = useApp();
  const insets = useSafeAreaInsets();
  const [screen, setScreen] = useState<ScreenKey>("home");

  if (!currentUser) return null;

  const activeTab: TabKey =
    screen === "transfers" || screen === "schema" ? "more" : screen;

  const pendingTransfers = state.transferRequests.filter(
    (t) => t.status === "PENDING_PATIENT_APPROVAL"
  ).length;

  const renderScreen = () => {
    switch (screen) {
      case "records":
        return <RecordsScreen />;
      case "labs":
        return <LabsScreen />;
      case "consults":
        return <ConsultationsScreen />;
      case "transfers":
        return <TransfersScreen />;
      case "schema":
        return <SchemaScreen />;
      case "more":
        return <MoreScreen onNavigate={(next) => setScreen(next)} />;
      default:
        return <HomeScreen onNavigate={(next) => setScreen(next as ScreenKey)} />;
    }
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerTop}>
          <View style={styles.logo}>
            <Ionicons name="medkit" size={17} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>MEDLEDGER NETWORK</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {activeHospital.appName}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.syncPill}>
              <View
                style={[styles.syncDot, { backgroundColor: online ? "#34D399" : "#FBBF24" }]}
              />
              <Text style={styles.syncText}>
                {refreshing ? "Syncing" : online ? "Live DB" : "Demo"}
              </Text>
            </View>
            <Pressable onPress={() => setScreen("more")} hitSlop={6}>
              <Avatar name={currentUser.name} color={currentUser.avatarColor} size={34} />
            </Pressable>
          </View>
        </View>

        <View style={styles.headerMeta}>
          <Text style={styles.headerMetaText} numberOfLines={1}>
            {activeHospital.name} · {activeHospital.code}
          </Text>
          <View style={styles.headerTag}>
            <Ionicons name="lock-closed" size={9} color="#5EEAD4" />
            <Text style={styles.headerTagText}>
              {currentUser.role === "PATIENT" ? "PATIENT" : "L"}·{currentUser.clearanceLevel}
            </Text>
          </View>
        </View>
      </View>

      {/* Body */}
      <View style={styles.body}>
        {screen === "transfers" || screen === "schema" ? (
          <View style={styles.subHeader}>
            <Pressable onPress={() => setScreen("more")} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={14} color={colors.teal} />
              <Text style={styles.backBtnText}>More</Text>
            </Pressable>
            <Text style={styles.subHeaderTitle}>
              {screen === "transfers" ? "Inter-hospital transfers" : "Hospital DB schema"}
            </Text>
          </View>
        ) : null}
        {renderScreen()}
      </View>

      {/* Toast */}
      {toast ? (
        <View style={[styles.toast, { bottom: 72 + insets.bottom }]}>
          <Ionicons
            name={
              toast.tone === "error"
                ? "alert-circle"
                : toast.tone === "info"
                ? "information-circle"
                : "checkmark-circle"
            }
            size={15}
            color="#5EEAD4"
          />
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      ) : null}

      {/* Tab bar */}
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {TABS.map((tab) => {
          const active = tab.key === activeTab;
          const badge =
            tab.key === "more" && pendingTransfers > 0 ? pendingTransfers : null;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setScreen(tab.key)}
              style={styles.tab}
            >
              <View style={{ position: "relative" }}>
                <Ionicons
                  name={tab.icon}
                  size={21}
                  color={active ? colors.teal : colors.mutedLight}
                />
                {badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.tabLabel, active && { color: colors.teal }]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  splash: {
    flex: 1,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  splashLogo: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  splashTitle: { color: "#FFFFFF", fontSize: 19, fontWeight: "800" },
  splashSub: {
    color: "#94A3B8",
    fontSize: 11.5,
    textAlign: "center",
    marginTop: spacing.sm,
    lineHeight: 17,
    maxWidth: 280,
  },
  header: {
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  headerTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: { color: "#5EEAD4", fontSize: 8.5, fontWeight: "800", letterSpacing: 1.2 },
  headerTitle: { color: "#FFFFFF", fontSize: 14.5, fontWeight: "800", marginTop: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  syncPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.09)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  syncDot: { width: 5, height: 5, borderRadius: 3 },
  syncText: { color: "#E2E8F0", fontSize: 9, fontWeight: "700" },
  headerMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  headerMetaText: { color: "#94A3B8", fontSize: 9.5, flex: 1, fontFamily: monoFont },
  headerTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(94,234,212,0.12)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  headerTagText: { color: "#5EEAD4", fontSize: 8.5, fontWeight: "800", letterSpacing: 0.4 },
  body: { flex: 1 },
  subHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 2,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 2 },
  backBtnText: { fontSize: 11, fontWeight: "700", color: colors.teal },
  subHeaderTitle: { fontSize: 10, color: colors.muted, fontWeight: "700" },
  toast: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.navy,
    borderRadius: radius.md,
    paddingVertical: 11,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    ...shadow,
  },
  toastText: { color: "#F8FAFC", fontSize: 11, fontWeight: "600", flex: 1, lineHeight: 15 },
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  tabLabel: { fontSize: 9.5, fontWeight: "700", color: colors.mutedLight },
  badge: {
    position: "absolute",
    right: -7,
    top: -4,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.amber,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: { color: "#FFFFFF", fontSize: 8, fontWeight: "800" },
});
