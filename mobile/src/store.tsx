import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_API_BASE, apiSend, fetchNetworkState, normalizeBaseUrl } from "./api";
import { demoState } from "./demoData";
import type {
  CustomFieldDefinition,
  NetworkState,
  NewConsultationInput,
  NewLabInput,
  NewRecordInput,
  NewTransferInput,
  PatientRecord,
  RecordUpdateInput,
  UserAccount,
} from "./types";

const API_KEY = "medledger.apiBaseUrl";
const USER_KEY = "medledger.userId";

type Toast = { message: string; tone: "success" | "error" | "info" } | null;

interface AppContextValue {
  state: NetworkState;
  booted: boolean;
  refreshing: boolean;
  online: boolean;
  apiBaseUrl: string;
  currentUser: UserAccount | null;
  activeHospitalId: number;
  activeHospital: NetworkState["hospitals"][number];
  selectedRecordId: number | null;
  toast: Toast;
  breakGlassIds: number[];
  setActiveHospitalId: (id: number) => void;
  setSelectedRecordId: (id: number | null) => void;
  showToast: (message: string, tone?: "success" | "error" | "info") => void;
  signIn: (userId: number) => Promise<void>;
  signOut: () => Promise<void>;
  saveApiBaseUrl: (url: string) => Promise<boolean>;
  refresh: (silent?: boolean) => Promise<void>;
  createRecord: (input: NewRecordInput) => Promise<number | null>;
  updateRecord: (id: number, input: RecordUpdateInput) => Promise<void>;
  deleteRecord: (id: number) => Promise<void>;
  publishLab: (input: NewLabInput) => Promise<void>;
  recordLabDownload: (labId: number) => Promise<void>;
  addConsultation: (input: NewConsultationInput) => Promise<void>;
  applyConsultation: (id: number) => Promise<void>;
  createTransfer: (input: NewTransferInput) => Promise<void>;
  resolveTransfer: (id: number, action: "APPROVE" | "DECLINE") => Promise<void>;
  saveSchema: (
    hospitalId: number,
    departments: string[],
    fields: CustomFieldDefinition[]
  ) => Promise<void>;
  updateClearance: (userId: number, level: number) => Promise<void>;
  emergencyOverride: (record: PatientRecord) => Promise<void>;
  hasRecordAccess: (record: PatientRecord) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<NetworkState>(demoState);
  const [booted, setBooted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [online, setOnline] = useState(false);
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_API_BASE);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [activeHospitalId, setActiveHospitalId] = useState<number>(1);
  const [selectedRecordId, setSelectedRecordId] = useState<number | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [breakGlassIds, setBreakGlassIds] = useState<number[]>([]);
  const apiRef = useRef(DEFAULT_API_BASE);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" | "info" = "success") => {
      setToast({ message, tone });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => {
        if (mounted.current) setToast(null);
      }, 4200);
    },
    []
  );

  const loadState = useCallback(async (baseUrl: string, silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const data = await fetchNetworkState(baseUrl);
      if (!mounted.current) return;
      if (!data.hospitals?.length) throw new Error("Empty hospital network");
      setState(data);
      setOnline(true);
      setApiBaseUrl(baseUrl);
      apiRef.current = baseUrl;
      await AsyncStorage.setItem(API_KEY, baseUrl);
    } catch {
      if (!mounted.current) return;
      setOnline(false);
      setState((prev) => (prev.hospitals.length ? prev : demoState));
    } finally {
      if (mounted.current) {
        setRefreshing(false);
        setBooted(true);
      }
    }
  }, []);

  useEffect(() => {
    (async () => {
      let base = DEFAULT_API_BASE;
      let storedUser: string | null = null;
      try {
        const [storedApi, storedUserId] = await Promise.all([
          AsyncStorage.getItem(API_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (storedApi) base = storedApi;
        storedUser = storedUserId;
      } catch {
        // ignore storage failures — still start with defaults
      }
      if (storedUser) setCurrentUserId(Number(storedUser));
      apiRef.current = base;
      setApiBaseUrl(base);
      await loadState(base);
    })();
  }, [loadState]);

  const currentUser = useMemo<UserAccount | null>(() => {
    if (currentUserId === null) return null;
    return state.users.find((u) => u.id === currentUserId) ?? null;
  }, [currentUserId, state.users]);

  const activeHospital = useMemo(() => {
    return (
      state.hospitals.find((h) => h.id === activeHospitalId) ??
      state.hospitals[0] ??
      demoState.hospitals[0]
    );
  }, [activeHospitalId, state.hospitals]);

  const signIn = useCallback(
    async (userId: number) => {
      const user = state.users.find((u) => u.id === userId);
      setCurrentUserId(userId);
      await AsyncStorage.setItem(USER_KEY, String(userId));
      if (user?.hospitalId) setActiveHospitalId(user.hospitalId);
      showToast(`Signed in as ${user?.name ?? "clinician"}`);
    },
    [showToast, state.users]
  );

  const signOut = useCallback(async () => {
    setCurrentUserId(null);
    setBreakGlassIds([]);
    await AsyncStorage.removeItem(USER_KEY);
  }, []);

  const saveApiBaseUrl = useCallback(
    async (url: string) => {
      const clean = normalizeBaseUrl(url);
      if (!/^https?:\/\//i.test(clean)) {
        showToast("Enter a full URL starting with http:// or https://", "error");
        return false;
      }
      await loadState(clean, true);
      showToast(
        apiRef.current === clean
          ? "Connected to hospital server"
          : "Could not reach server — using offline demo data",
        apiRef.current === clean ? "success" : "error"
      );
      return apiRef.current === clean;
    },
    [loadState, showToast]
  );

  const refresh = useCallback(
    async (silent = false) => {
      await loadState(apiRef.current, silent);
    },
    [loadState]
  );

  /** Runs a remote mutation, falls back to local demo mutation when offline. */
  const remote = useCallback(
    async (
      path: string,
      method: "POST" | "PATCH" | "DELETE",
      body: unknown,
      fallback: () => void,
      successMessage: string
    ) => {
      if (online) {
        try {
          await apiSend(apiRef.current, path, method, body);
          await loadState(apiRef.current, true);
          showToast(successMessage);
          return;
        } catch {
          setOnline(false);
        }
      }
      fallback();
      showToast(`${successMessage} (saved offline in demo mode)`, "info");
    },
    [loadState, online, showToast]
  );

  const pushAudit = useCallback((log: NetworkState["accessAuditLogs"][number]) => {
    setState((prev) => ({ ...prev, accessAuditLogs: [log, ...prev.accessAuditLogs] }));
  }, []);

  const hasRecordAccess = useCallback(
    (record: PatientRecord) => {
      if (!currentUser) return false;
      if (
        currentUser.role === "PATIENT" &&
        currentUser.patientGlobalMrn === record.globalMrn
      ) {
        return true;
      }
      if (breakGlassIds.includes(record.id)) return true;
      return currentUser.clearanceLevel >= record.requiredClearance;
    },
    [breakGlassIds, currentUser]
  );

  const emergencyOverride = useCallback(
    async (record: PatientRecord) => {
      setBreakGlassIds((prev) =>
        prev.includes(record.id) ? prev : [...prev, record.id]
      );
      const log = {
        id: Date.now(),
        actorName: currentUser?.name ?? "Unknown clinician",
        actorRole: currentUser?.role ?? "DOCTOR",
        hospitalName: activeHospital.name,
        action: `EMERGENCY BREAK-GLASS override on Level-${record.requiredClearance} record (${record.patientName})`,
        targetMrn: record.globalMrn,
        clearanceUsed: currentUser?.clearanceLevel ?? 1,
        status: "EMERGENCY_OVERRIDE",
      };
      pushAudit(log);
      if (online) {
        try {
          await apiSend(apiRef.current, "/api/audit", "POST", {
            actorName: log.actorName,
            actorRole: log.actorRole,
            hospitalName: log.hospitalName,
            action: log.action,
            targetMrn: log.targetMrn,
            clearanceUsed: log.clearanceUsed,
            status: "EMERGENCY_OVERRIDE",
          });
        } catch {
          /* offline — local audit entry above still stands */
        }
      }
      showToast("Break-glass override granted and written to the audit ledger", "info");
    },
    [activeHospital.name, currentUser, online, pushAudit, showToast]
  );

  const createRecord = useCallback(
    async (input: NewRecordInput) => {
      const record: PatientRecord = {
        id: Date.now(),
        hospitalId: input.hospitalId,
        globalMrn: input.globalMrn,
        patientName: input.patientName,
        dateOfBirth: "1985-06-15",
        age: input.age,
        gender: input.gender,
        bloodType: input.bloodType,
        allergies: input.allergies
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        contactPhone: "+1 (617) 555-0100",
        homeLocation: input.homeLocation,
        department: input.department,
        attendingDoctorName: currentUser?.name ?? "Attending Physician",
        requiredClearance: input.requiredClearance,
        clinicalStatus: input.clinicalStatus,
        primaryDiagnosis: input.primaryDiagnosis,
        clinicalSummary: input.clinicalSummary,
        vitals: input.vitals,
        customData: input.customData,
        transferredFromHospitalId: null,
        transferAuditHash: null,
      };
      let createdId: number | null = record.id;
      await remote(
        "/api/records",
        "POST",
        {
          ...input,
          actorName: currentUser?.name,
          actorClearance: currentUser?.clearanceLevel,
        },
        () => {
          setState((prev) => ({
            ...prev,
            patientRecords: [record, ...prev.patientRecords],
            accessAuditLogs: [
              {
                id: Date.now() + 1,
                actorName: currentUser?.name ?? "Attending Physician",
                actorRole: "DOCTOR",
                hospitalName: activeHospital.name,
                action: `Created patient record for ${input.patientName} (Level ${input.requiredClearance})`,
                targetMrn: input.globalMrn,
                clearanceUsed: currentUser?.clearanceLevel ?? 1,
                status: "GRANTED",
              },
              ...prev.accessAuditLogs,
            ],
          }));
        },
        `Admitted ${input.patientName} to ${activeHospital.code}`
      );
      if (online) {
        // best effort: pick up the server-assigned id from a fresh snapshot
        createdId = record.id;
      }
      setSelectedRecordId(record.id);
      return createdId;
    },
    [activeHospital.code, activeHospital.name, currentUser, online, remote]
  );

  const updateRecord = useCallback(
    async (id: number, input: RecordUpdateInput) => {
      await remote(
        "/api/records",
        "PATCH",
        {
          id,
          ...input,
          actorName: currentUser?.name,
          actorClearance: currentUser?.clearanceLevel,
          hospitalName: activeHospital.name,
        },
        () => {
          setState((prev) => ({
            ...prev,
            patientRecords: prev.patientRecords.map((r) =>
              r.id === id ? { ...r, ...input } : r
            ),
          }));
        },
        "Clinical chart updated"
      );
    },
    [activeHospital.name, currentUser, remote]
  );

  const deleteRecord = useCallback(
    async (id: number) => {
      const record = state.patientRecords.find((r) => r.id === id);
      const query = `?id=${id}&actorName=${encodeURIComponent(
        currentUser?.name ?? "Clinician"
      )}&hospitalName=${encodeURIComponent(activeHospital.name)}`;
      await remote(
        `/api/records${query}`,
        "DELETE",
        undefined,
        () => {
          setState((prev) => ({
            ...prev,
            patientRecords: prev.patientRecords.filter((r) => r.id !== id),
          }));
        },
        `${record?.patientName ?? "Record"} archived`
      );
      setSelectedRecordId(null);
    },
    [activeHospital.name, currentUser, remote, state.patientRecords]
  );

  const publishLab = useCallback(
    async (input: NewLabInput) => {
      const lab = {
        id: Date.now(),
        hospitalId: input.hospitalId,
        patientRecordId: input.patientRecordId,
        globalMrn: input.globalMrn,
        patientName: input.patientName,
        testCode: `LAB-${Math.floor(1000 + Math.random() * 9000)}-2026`,
        testName: input.testName,
        category: input.category,
        orderedByDoctor: currentUser?.name ?? "Attending Physician",
        performedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        status: "FINAL_VERIFIED",
        abnormalFlag: input.abnormalFlag,
        summaryInterpretation: input.summaryInterpretation,
        metrics: input.metrics,
        remoteDownloadCount: 0,
      };
      await remote(
        "/api/labs",
        "POST",
        {
          ...input,
          orderedByDoctor: currentUser?.name,
          hospitalName: activeHospital.name,
        },
        () => {
          setState((prev) => ({ ...prev, labResults: [lab, ...prev.labResults] }));
        },
        "Lab result released to the patient app"
      );
    },
    [activeHospital.name, currentUser, remote]
  );

  const recordLabDownload = useCallback(
    async (labId: number) => {
      const lab = state.labResults.find((l) => l.id === labId);
      await remote(
        "/api/labs",
        "PATCH",
        {
          id: labId,
          actorName: currentUser?.name,
          actorRole: currentUser?.role,
          hospitalName: activeHospital.name,
        },
        () => {
          setState((prev) => ({
            ...prev,
            labResults: prev.labResults.map((l) =>
              l.id === labId
                ? { ...l, remoteDownloadCount: l.remoteDownloadCount + 1 }
                : l
            ),
          }));
        },
        `Remote report downloaded for ${lab?.patientName ?? "patient"}`
      );
    },
    [activeHospital.name, currentUser, remote, state.labResults]
  );

  const addConsultation = useCallback(
    async (input: NewConsultationInput) => {
      const consultation = {
        id: Date.now(),
        ...input,
        authorDoctorName: currentUser?.name ?? "Dr. Elena Vance",
        authorSpecialty:
          currentUser?.specialty ?? "Interventional Cardiology & Genomics",
        authorHospitalName: activeHospital.name,
        isAppliedToRecord: false,
      };
      await remote(
        "/api/consultations",
        "POST",
        { ...consultation, patientName: state.patientRecords.find((r) => r.id === input.patientRecordId)?.patientName },
        () => {
          setState((prev) => ({
            ...prev,
            doctorConsultations: [consultation, ...prev.doctorConsultations],
          }));
        },
        "Joint consultation suggestion posted"
      );
    },
    [activeHospital.name, currentUser, remote, state.patientRecords]
  );

  const applyConsultation = useCallback(
    async (id: number) => {
      const consultation = state.doctorConsultations.find((c) => c.id === id);
      await remote(
        "/api/consultations",
        "PATCH",
        { id, actorName: currentUser?.name, hospitalName: activeHospital.name },
        () => {
          setState((prev) => ({
            ...prev,
            doctorConsultations: prev.doctorConsultations.map((c) =>
              c.id === id ? { ...c, isAppliedToRecord: true } : c
            ),
            patientRecords: prev.patientRecords.map((r) =>
              r.id === consultation?.patientRecordId
                ? {
                    ...r,
                    clinicalSummary: `${r.clinicalSummary}\n\n[JOINT CONSULTATION APPLIED — ${consultation?.authorDoctorName}]: ${consultation?.recommendedAction}`,
                  }
                : r
            ),
          }));
        },
        "Recommendation applied to the official chart"
      );
    },
    [activeHospital.name, currentUser, remote, state.doctorConsultations]
  );

  const createTransfer = useCallback(
    async (input: NewTransferInput) => {
      const source = state.hospitals.find((h) => h.id === input.sourceHospitalId);
      const destination = state.hospitals.find(
        (h) => h.id === input.destinationHospitalId
      );
      const record = state.patientRecords.find(
        (r) =>
          r.globalMrn === input.globalMrn &&
          r.hospitalId === input.sourceHospitalId
      );
      const mapping =
        destination?.customFieldsSchema.map((field, index) => {
          const sourceField = source?.customFieldsSchema[index];
          const raw = sourceField
            ? record?.customData?.[sourceField.key]
            : undefined;
          return {
            sourceField: sourceField?.label ?? "Core clinical summary",
            sourceValue:
              raw !== undefined ? String(raw) : record?.clinicalStatus ?? "Stable",
            targetField: `${field.label} (${field.key})`,
            transformation:
              raw !== undefined
                ? `Schema adapter → ${String(raw)} ${field.unit ?? ""}`.trim()
                : `Seeded into ${field.type === "number" ? "50" : "default"} value`,
          };
        }) ?? [];

      const fallbackRequest = {
        id: Date.now(),
        globalMrn: input.globalMrn,
        patientName: record?.patientName ?? "Patient",
        sourceHospitalId: input.sourceHospitalId,
        sourceHospitalName: source?.name ?? "Origin hospital",
        destinationHospitalId: input.destinationHospitalId,
        destinationHospitalName: destination?.name ?? "Destination hospital",
        requestingDoctorName: currentUser?.name ?? "Requesting physician",
        clinicalReason: input.clinicalReason,
        includeLabResults: input.includeLabResults,
        status: "PENDING_PATIENT_APPROVAL",
        fieldMappingPreview: mapping,
        consentSignature: null,
        resolvedAt: null,
      };

      await remote(
        "/api/transfers",
        "POST",
        {
          ...input,
          requestingDoctorName: currentUser?.name,
        },
        () => {
          setState((prev) => ({
            ...prev,
            transferRequests: [fallbackRequest, ...prev.transferRequests],
          }));
        },
        "Record retrieval request sent to the patient"
      );
    },
    [currentUser, remote, state.hospitals, state.patientRecords]
  );

  const resolveTransfer = useCallback(
    async (id: number, action: "APPROVE" | "DECLINE") => {
      const transfer = state.transferRequests.find((t) => t.id === id);
      await remote(
        "/api/transfers",
        "PATCH",
        { id, action, actorName: currentUser?.name },
        () => {
          if (!transfer) return;
          setState((prev) => {
            const nextTransfers = prev.transferRequests.map((t) =>
              t.id === id
                ? {
                    ...t,
                    status:
                      action === "APPROVE"
                        ? "APPROVED_AND_IMPORTED"
                        : "DECLINED_BY_PATIENT",
                    consentSignature:
                      action === "APPROVE"
                        ? `CONSENT-${t.patientName
                            .toUpperCase()
                            .replace(/[^A-Z]/g, "-")}-${Date.now()}`
                        : null,
                  }
                : t
            );

            let nextRecords = prev.patientRecords;
            if (action === "APPROVE" && transfer) {
              const source = prev.patientRecords.find(
                (r) =>
                  r.globalMrn === transfer.globalMrn &&
                  r.hospitalId === transfer.sourceHospitalId
              );
              const destHospital = prev.hospitals.find(
                (h) => h.id === transfer.destinationHospitalId
              );
              if (source && destHospital) {
                const adapted: Record<string, string | number | boolean> = {};
                for (const field of destHospital.customFieldsSchema) {
                  adapted[field.key] =
                    source.customData?.[field.key] ??
                    (field.type === "number"
                      ? 60
                      : field.type === "boolean"
                      ? false
                      : field.type === "select"
                      ? field.options?.[0] ?? "Standard"
                      : `Mapped from ${transfer.sourceHospitalName}`);
                }
                const alreadyThere = prev.patientRecords.find(
                  (r) =>
                    r.globalMrn === transfer.globalMrn &&
                    r.hospitalId === destHospital.id
                );
                if (alreadyThere) {
                  nextRecords = prev.patientRecords.map((r) =>
                    r.id === alreadyThere.id
                      ? {
                          ...r,
                          clinicalStatus: "TRANSFERRED_IN",
                          primaryDiagnosis: source.primaryDiagnosis,
                          customData: { ...adapted, ...r.customData },
                          transferredFromHospitalId: source.hospitalId,
                          transferAuditHash: "SHA256-OFFLINE-DEMO",
                        }
                      : r
                  );
                } else {
                  nextRecords = [
                    {
                      ...source,
                      id: Date.now(),
                      hospitalId: destHospital.id,
                      department: destHospital.departments[0],
                      attendingDoctorName: transfer.requestingDoctorName,
                      clinicalStatus: "TRANSFERRED_IN",
                      customData: adapted,
                      transferredFromHospitalId: source.hospitalId,
                      transferAuditHash: "SHA256-OFFLINE-DEMO",
                      clinicalSummary: `[PATIENT-AUTHORIZED RECORD RETRIEVAL FROM ${transfer.sourceHospitalName}]: ${source.clinicalSummary}`,
                    },
                    ...prev.patientRecords,
                  ];
                }
              }
            }

            return {
              ...prev,
              transferRequests: nextTransfers,
              patientRecords: nextRecords,
              accessAuditLogs: [
                {
                  id: Date.now() + 2,
                  actorName: currentUser?.name ?? "Patient",
                  actorRole: currentUser?.role ?? "PATIENT",
                  hospitalName: transfer?.destinationHospitalName ?? "Hospital",
                  action:
                    action === "APPROVE"
                      ? `Approved inter-hospital retrieval from ${transfer?.sourceHospitalName} → saved into ${transfer?.destinationHospitalName}`
                      : `Declined inter-hospital retrieval from ${transfer?.sourceHospitalName}`,
                  targetMrn: transfer?.globalMrn ?? "MRN",
                  clearanceUsed: currentUser?.clearanceLevel ?? 1,
                  status:
                    action === "APPROVE" ? "PATIENT_CONSENT" : "RESTRICTED_BLOCKED",
                },
                ...prev.accessAuditLogs,
              ],
            };
          });
        },
        action === "APPROVE"
          ? "Approved — record imported into destination hospital"
          : "Transfer request declined"
      );
    },
    [currentUser, remote, state.transferRequests]
  );

  const saveSchema = useCallback(
    async (
      hospitalId: number,
      departments: string[],
      fields: CustomFieldDefinition[]
    ) => {
      await remote(
        "/api/hospitals",
        "PATCH",
        {
          id: hospitalId,
          departments,
          customFieldsSchema: fields,
          actorName: currentUser?.name,
        },
        () => {
          setState((prev) => ({
            ...prev,
            hospitals: prev.hospitals.map((h) =>
              h.id === hospitalId
                ? { ...h, departments, customFieldsSchema: fields }
                : h
            ),
          }));
        },
        "Hospital database schema updated"
      );
    },
    [currentUser, remote]
  );

  const updateClearance = useCallback(
    async (userId: number, level: number) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, clearanceLevel: level } : u
        ),
      }));
      if (online) {
        try {
          await apiSend(apiRef.current, "/api/audit", "PATCH", {
            userId,
            clearanceLevel: level,
            actorName: currentUser?.name,
            hospitalName: activeHospital.name,
          });
          await loadState(apiRef.current, true);
        } catch {
          /* local update stands */
        }
      }
      showToast(`Clearance updated to Level ${level}`);
    },
    [activeHospital.name, currentUser, loadState, online, showToast]
  );

  const value: AppContextValue = {
    state,
    booted,
    refreshing,
    online,
    apiBaseUrl,
    currentUser,
    activeHospitalId,
    activeHospital,
    selectedRecordId,
    toast,
    breakGlassIds,
    setActiveHospitalId,
    setSelectedRecordId,
    showToast,
    signIn,
    signOut,
    saveApiBaseUrl,
    refresh,
    createRecord,
    updateRecord,
    deleteRecord,
    publishLab,
    recordLabDownload,
    addConsultation,
    applyConsultation,
    createTransfer,
    resolveTransfer,
    saveSchema,
    updateClearance,
    emergencyOverride,
    hasRecordAccess,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
