import { Platform } from "react-native";

export const colors = {
  bg: "#F8FAFC",
  surface: "#FFFFFF",
  ink: "#0F172A",
  inkSoft: "#334155",
  muted: "#64748B",
  mutedLight: "#94A3B8",
  line: "#E2E8F0",
  lineSoft: "#F1F5F9",
  navy: "#0F172A",
  navySoft: "#1E293B",
  navyLine: "#334155",
  teal: "#0F766E",
  tealDark: "#115E59",
  tealSoft: "#F0FDFA",
  tealBorder: "#99F6E4",
  tealInk: "#134E4A",
  sky: "#0369A1",
  skySoft: "#F0F9FF",
  skyBorder: "#BAE6FD",
  amber: "#B45309",
  amberSoft: "#FFFBEB",
  amberBorder: "#FDE68A",
  rose: "#BE123C",
  roseSoft: "#FFF1F2",
  roseBorder: "#FECDD3",
  emerald: "#047857",
  emeraldSoft: "#ECFDF5",
  emeraldBorder: "#A7F3D0",
  violet: "#4F46E5",
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const shadow = Platform.select({
  ios: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  android: { elevation: 2 },
  default: {},
});

export const shadowStrong = Platform.select({
  ios: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.18,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
  },
  android: { elevation: 8 },
  default: {},
});

export const monoFont = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
});

export const statusTone = (status: string) => {
  switch (status) {
    case "CRITICAL":
    case "DECLINED_BY_PATIENT":
    case "RESTRICTED_BLOCKED":
      return { bg: colors.roseSoft, fg: colors.rose, border: colors.roseBorder };
    case "MONITORING":
    case "PENDING_PATIENT_APPROVAL":
    case "EMERGENCY_OVERRIDE":
    case "BORDERLINE":
      return {
        bg: colors.amberSoft,
        fg: colors.amber,
        border: colors.amberBorder,
      };
    case "TRANSFERRED_IN":
    case "URGENT":
      return { bg: colors.skySoft, fg: colors.sky, border: colors.skyBorder };
    case "APPROVED_AND_IMPORTED":
    case "STABLE":
    case "NORMAL":
    case "GRANTED":
    case "PATIENT_CONSENT":
      return {
        bg: colors.emeraldSoft,
        fg: colors.emerald,
        border: colors.emeraldBorder,
      };
    default:
      return { bg: colors.lineSoft, fg: colors.inkSoft, border: colors.line };
  }
};

export const clearanceLabel = (level: number) =>
  level >= 4
    ? "Restricted Consultant"
    : level >= 3
    ? "Attending Specialist"
    : level >= 2
    ? "Resident Physician"
    : "General Access";
