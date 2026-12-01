import Constants from "expo-constants";
import type { NetworkState } from "./types";

/**
 * Point this at your running MedLedger server.
 *
 * Priority order:
 * 1. app.json → expo.extra.apiBaseUrl (edit this file, then restart Expo)
 * 2. The in-app override saved from More → Hospital server (AsyncStorage)
 * 3. EXPO_PUBLIC_API_URL when you start the bundler
 *
 * Expo Go on a physical phone cannot reach "localhost" — that is the phone
 * itself. Use your computer's LAN IP (e.g. http://192.168.1.24:3000) or the
 * deployed sandbox URL below.
 */
const extra = Constants.expoConfig?.extra as
  | { apiBaseUrl?: string; apiToken?: string }
  | undefined;

const configuredBase = extra?.apiBaseUrl ?? process.env.EXPO_PUBLIC_API_URL;

/**
 * Optional header for token-protected preview sandboxes (e.g. E2B traffic
 * access tokens). Leave empty for a normal deployment or a LAN dev server.
 */
export const API_TOKEN = extra?.apiToken ?? process.env.EXPO_PUBLIC_API_TOKEN ?? "";

export const DEFAULT_API_BASE =
  configuredBase ?? "https://3000-ib07cmivg18qfkx7pgc6e.e2b.app";

export const normalizeBaseUrl = (value: string) =>
  value.trim().replace(/\/+$/, "");

async function request<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<T> {
  const { timeoutMs = 9000, ...rest } = init ?? {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(API_TOKEN ? { "e2b-traffic-access-token": API_TOKEN } : {}),
        ...(rest.headers ?? {}),
      },
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (!res.ok) {
      throw new Error(json?.error ?? `Request failed (${res.status})`);
    }
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchNetworkState(baseUrl: string) {
  return request<NetworkState>(baseUrl, "/api/state", { method: "GET" });
}

export async function apiSend<T>(
  baseUrl: string,
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown
) {
  return request<T>(baseUrl, path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Plain-text diagnostic report that can be shared from the phone. */
export function buildReportText(args: {
  href: string;
  hospital: string;
  appName: string;
  testCode: string;
  testName: string;
  patientName: string;
  mrn: string;
  orderedByDoctor: string;
  performedAt: string;
  abnormalFlag: string;
  summary: string;
  metrics: { parameter: string; value: number; unit: string; refMin: number; refMax: number; flag: string }[];
}) {
  const rows = args.metrics
    .map(
      (m) =>
        `• ${m.parameter}: ${m.value} ${m.unit} (ref ${m.refMin}–${m.refMax} ${m.unit}) — ${m.flag}`
    )
    .join("\n");

  return `${args.hospital}
${args.appName} • Remote Diagnostic Release

${args.testName} (${args.testCode})
Patient: ${args.patientName} (${args.mrn})
Ordered by: ${args.orderedByDoctor}
Performed: ${args.performedAt}
Overall flag: ${args.abnormalFlag}

RESULTS
${rows}

PHYSICIAN INTERPRETATION
${args.summary}

Verified via MedLedger interoperability network.
Open the full hospital web record: ${args.href}`;
}
