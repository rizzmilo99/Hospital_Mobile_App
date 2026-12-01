import React from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  colors,
  monoFont,
  radius,
  shadow,
  shadowStrong,
  spacing,
  statusTone,
} from "./theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export function Screen({
  children,
  scroll = true,
  refreshControl,
  contentStyle,
  bottomPad = 108,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  refreshControl?: React.ReactElement<React.ComponentProps<typeof RefreshControl>>;
  contentStyle?: StyleProp<ViewStyle>;
  bottomPad?: number;
}) {
  const insets = useSafeAreaInsets();
  if (!scroll) {
    return <View style={[styles.screen, contentStyle]}>{children}</View>;
  }
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        { padding: spacing.lg, paddingBottom: bottomPad + insets.bottom },
        contentStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  );
}

export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  return (
    <View style={[styles.card, padded && { padding: spacing.lg }, style]}>
      {children}
    </View>
  );
}

export function SectionTitle({
  title,
  subtitle,
  right,
  icon,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  icon?: IconName;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {icon ? <Ionicons name={icon} size={15} color={colors.teal} /> : null}
          <Text style={styles.sectionTitleText}>{title}</Text>
        </View>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Pill({
  label,
  tone,
  icon,
  mono = false,
  solid = false,
}: {
  label: string;
  tone?: string;
  icon?: IconName;
  mono?: boolean;
  solid?: boolean;
}) {
  const palette = tone ? statusTone(tone) : null;
  return (
    <View
      style={[
        styles.pill,
        palette
          ? {
              backgroundColor: solid ? palette.fg : palette.bg,
              borderColor: palette.border,
            }
          : { backgroundColor: colors.lineSoft, borderColor: colors.line },
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={11}
          color={palette ? (solid ? "#FFFFFF" : palette.fg) : colors.inkSoft}
        />
      ) : null}
      <Text
        style={[
          styles.pillText,
          mono && { fontFamily: monoFont },
          palette && { color: solid ? "#FFFFFF" : palette.fg },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  variant = "primary",
  disabled = false,
  loading = false,
  compact = false,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: "primary" | "dark" | "outline" | "danger" | "soft";
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    variant === "primary"
      ? colors.teal
      : variant === "dark"
      ? colors.navy
      : variant === "danger"
      ? colors.rose
      : variant === "soft"
      ? colors.tealSoft
      : "transparent";
  const fg =
    variant === "outline"
      ? colors.ink
      : variant === "soft"
      ? colors.tealInk
      : "#FFFFFF";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        compact && { paddingVertical: 8, paddingHorizontal: 12 },
        {
          backgroundColor: bg,
          borderWidth: variant === "outline" ? 1 : 0,
          borderColor: colors.line,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={compact ? 13 : 15} color={fg} /> : null}
          <Text
            style={[styles.buttonText, { color: fg }, compact && { fontSize: 11 }]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  style,
  ...props
}: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.mutedLight}
        {...props}
        style={[styles.input, props.multiline && { height: 84, textAlignVertical: "top" }, style]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function ChoiceRow<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.choiceWrap}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={String(opt.value)}
              onPress={() => onChange(opt.value)}
              style={[
                styles.choice,
                active && { backgroundColor: colors.teal, borderColor: colors.teal },
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  active && { color: "#FFFFFF" },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function KeyValue({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.kvRow}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={[styles.kvValue, mono && { fontFamily: monoFont }]}>{value}</Text>
    </View>
  );
}

export function MetricBar({
  parameter,
  value,
  unit,
  refMin,
  refMax,
  flag,
}: {
  parameter: string;
  value: number;
  unit: string;
  refMin: number;
  refMax: number;
  flag: string;
}) {
  const palette = statusTone(flag);
  const span = Math.max((refMax - refMin) * 1.6, 1);
  const pct = Math.min(94, Math.max(6, Math.round(((value - refMin * 0.7) / span) * 100)));
  return (
    <View style={styles.metric}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <Text style={styles.metricName} numberOfLines={1}>
          {parameter}
        </Text>
        <Text style={styles.metricValue}>
          {value} {unit}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={styles.refBand} />
        <View
          style={[
            styles.marker,
            { left: `${pct}%`, backgroundColor: palette.fg },
          ]}
        />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={styles.metricRef}>
          ref {refMin}–{refMax} {unit}
        </Text>
        <Text style={[styles.metricFlag, { color: palette.fg }]}>{flag}</Text>
      </View>
    </View>
  );
}

export function EmptyState({
  icon = "file-tray-outline",
  title,
  body,
  action,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={22} color={colors.teal} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
      {action ? <View style={{ marginTop: spacing.md }}>{action}</View> : null}
    </View>
  );
}

export function LoadingState({ label = "Loading clinical data…" }: { label?: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.teal} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

export function Avatar({
  name,
  color,
  size = 38,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  const initials = name
    .replace(/^Dr\.?\s*/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 3,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: size / 2.8 }}>
        {initials}
      </Text>
    </View>
  );
}

export function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetTitle}>{title}</Text>
              {subtitle ? <Text style={styles.sheetSubtitle}>{subtitle}</Text> : null}
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={styles.sheetClose}>
              <Ionicons name="close" size={18} color={colors.inkSoft} />
            </Pressable>
          </View>
          <ScrollView
            style={{ maxHeight: "92%" }}
            contentContainerStyle={{ paddingBottom: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: spacing.md,
    ...shadow,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  sectionTitleText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.7,
    color: colors.muted,
    textTransform: "uppercase",
  },
  sectionSubtitle: { fontSize: 11, color: colors.muted, marginTop: 2 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  pillText: { fontSize: 10, fontWeight: "700" },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignSelf: "flex-start",
  },
  badgeText: { color: "#FFFFFF", fontSize: 9.5, fontWeight: "800", letterSpacing: 0.4 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: radius.md,
  },
  buttonText: { fontSize: 12.5, fontWeight: "700" },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.inkSoft,
    marginBottom: 5,
  },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  hint: { fontSize: 10.5, color: colors.muted, marginTop: 4 },
  choiceWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  choice: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  choiceText: { fontSize: 11, fontWeight: "700", color: colors.inkSoft },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 5,
  },
  kvLabel: { fontSize: 11.5, color: colors.muted, flexShrink: 1 },
  kvValue: { fontSize: 11.5, fontWeight: "700", color: colors.ink, maxWidth: "62%", textAlign: "right" },
  metric: {
    backgroundColor: colors.lineSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 10,
    marginBottom: 8,
  },
  metricName: { fontSize: 11.5, fontWeight: "700", color: colors.ink, flex: 1 },
  metricValue: { fontSize: 11.5, fontWeight: "800", color: colors.ink, fontFamily: monoFont },
  track: {
    height: 8,
    backgroundColor: colors.line,
    borderRadius: radius.pill,
    marginVertical: 8,
    overflow: "hidden",
  },
  refBand: {
    position: "absolute",
    left: "18%",
    width: "55%",
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(5,150,105,0.22)",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "rgba(5,150,105,0.45)",
  },
  marker: {
    position: "absolute",
    top: -2,
    width: 10,
    height: 12,
    borderRadius: 5,
    marginLeft: -5,
  },
  metricRef: { fontSize: 9.5, color: colors.muted, fontFamily: monoFont },
  metricFlag: { fontSize: 9.5, fontWeight: "800" },
  empty: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.tealSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  emptyTitle: { fontSize: 13, fontWeight: "800", color: colors.ink, textAlign: "center" },
  emptyBody: {
    fontSize: 11.5,
    color: colors.muted,
    textAlign: "center",
    marginTop: 4,
    lineHeight: 17,
  },
  loading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.lg,
    justifyContent: "center",
  },
  loadingText: { fontSize: 12, color: colors.muted },
  sheetBackdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    maxHeight: "92%",
    ...shadowStrong,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    alignSelf: "center",
    marginBottom: spacing.sm,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    marginBottom: spacing.md,
  },
  sheetTitle: { fontSize: 15, fontWeight: "800", color: colors.ink },
  sheetSubtitle: { fontSize: 11, color: colors.muted, marginTop: 2 },
  sheetClose: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    backgroundColor: colors.lineSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
