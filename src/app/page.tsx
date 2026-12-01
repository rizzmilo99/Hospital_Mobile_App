"use client";

import React, { useState, useEffect, useCallback } from "react";
import type {
  ClinicalNetworkState,
  UserAccount,
  CustomFieldDefinition,
  LabMetricItem,
} from "@/types/clinical";
import AuthClearanceModal from "@/components/AuthClearanceModal";
import PatientRecordsWorkspace from "@/components/PatientRecordsWorkspace";
import JointConsultationBoard from "@/components/JointConsultationBoard";
import RemoteLabResultsPortal from "@/components/RemoteLabResultsPortal";
import InterHospitalTransferHub from "@/components/InterHospitalTransferHub";
import HospitalSchemaArchitect from "@/components/HospitalSchemaArchitect";
import {
  Stethoscope,
  FileText,
  Users,
  FlaskConical,
  ArrowRightLeft,
  Database,
  ShieldCheck,
  Smartphone,
  Monitor,
  Building2,
  Lock,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ChevronRight,
} from "lucide-react";

type ActiveTab =
  | "RECORDS"
  | "CONSULTATIONS"
  | "LABS"
  | "TRANSFERS"
  | "SCHEMAS";

export default function MedLedgerAppPage() {
  const [state, setState] = useState<ClinicalNetworkState | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("RECORDS");
  const [activeHospitalId, setActiveHospitalId] = useState<number>(1);
  const [currentUserId, setCurrentUserId] = useState<number>(1);
  const [selectedRecordId, setSelectedRecordId] = useState<number | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [mobilePreviewMode, setMobilePreviewMode] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const fetchNetworkState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load clinical state");
      const data: ClinicalNetworkState = await res.json();
      setState(data);
      if (data.hospitals.length > 0) {
        setActiveHospitalId((prev) =>
          data.hospitals.some((h) => h.id === prev)
            ? prev
            : data.hospitals[0].id
        );
      }
      if (data.patientRecords.length > 0 && selectedRecordId === null) {
        setSelectedRecordId(data.patientRecords[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [selectedRecordId]);

  useEffect(() => {
    fetchNetworkState();
  }, [fetchNetworkState]);

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6">
        <div className="w-14 h-14 rounded-2xl bg-teal-700 text-white flex items-center justify-center shadow-lg animate-pulse mb-4">
          <Stethoscope className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          Initializing MedLedger Multi-Hospital Clinical Network...
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Connecting hospital databases, custom schemas, clearance gates &
          patient consent ledgers
        </p>
      </div>
    );
  }

  const activeHospital =
    state.hospitals.find((h) => h.id === activeHospitalId) ||
    state.hospitals[0];

  const currentUser: UserAccount =
    state.users.find((u) => u.id === currentUserId) || state.users[0];

  const doctorsList = state.users.filter((u) => u.role === "DOCTOR");
  const pendingTransfersCount = state.transferRequests.filter(
    (t) => t.status === "PENDING_PATIENT_APPROVAL"
  ).length;

  // --- API Mutation Handlers with Optimistic Refresh ---
  const handleSelectUser = (user: UserAccount) => {
    setCurrentUserId(user.id);
    if (user.hospitalId) {
      setActiveHospitalId(user.hospitalId);
    }
    showToast(
      `Authenticated as ${user.name} (${user.role} • Clearance Level ${user.clearanceLevel})`
    );
  };

  const handleUpdateClearance = async (
    userId: number,
    newClearance: number
  ) => {
    await fetch("/api/audit", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        clearanceLevel: newClearance,
        actorName: currentUser.name,
        hospitalName: activeHospital.name,
      }),
    });
    await fetchNetworkState();
    showToast(`Updated clinician clearance to Level ${newClearance}`);
  };

  const handleCreateRecord = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        actorName: currentUser.name,
        actorClearance: currentUser.clearanceLevel,
      }),
    });
    const data = await res.json();
    await fetchNetworkState();
    if (data.record?.id) {
      setSelectedRecordId(data.record.id);
    }
    showToast(
      `Saved new patient record (${data.record?.patientName}) to ${activeHospital.name} DB`
    );
  };

  const handleUpdateRecord = async (payload: Record<string, unknown>) => {
    await fetch("/api/records", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        actorName: currentUser.name,
        actorClearance: currentUser.clearanceLevel,
      }),
    });
    await fetchNetworkState();
    showToast("Updated clinical record & hospital custom schema telemetry");
  };

  const handleDeleteRecord = async (id: number) => {
    await fetch(
      `/api/records?id=${id}&actorName=${encodeURIComponent(
        currentUser.name
      )}&hospitalName=${encodeURIComponent(activeHospital.name)}`,
      { method: "DELETE" }
    );
    await fetchNetworkState();
    showToast("Archived patient record from hospital database");
  };

  const handleLogSecurityEvent = async (payload: {
    action: string;
    targetMrn: string;
    status: string;
  }) => {
    await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actorName: currentUser.name,
        actorRole: currentUser.role,
        hospitalName: activeHospital.name,
        clearanceUsed: currentUser.clearanceLevel,
        ...payload,
      }),
    });
    await fetchNetworkState();
    showToast("Emergency Break-Glass Clearance Override logged to Audit Trail");
  };

  const handleAddConsultation = async (payload: {
    patientRecordId: number;
    globalMrn: string;
    hospitalId: number;
    authorDoctorName: string;
    authorSpecialty: string;
    authorHospitalName: string;
    consultationType: string;
    urgency: string;
    suggestionText: string;
    recommendedAction: string;
    patientName: string;
  }) => {
    await fetch("/api/consultations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await fetchNetworkState();
    showToast("Posted joint physician consultation suggestion");
  };

  const handleApplyConsultation = async (consultationId: number) => {
    await fetch("/api/consultations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: consultationId,
        actorName: currentUser.name,
        hospitalName: activeHospital.name,
      }),
    });
    await fetchNetworkState();
    showToast(
      "Applied peer doctor recommendation directly to patient's official chart!"
    );
  };

  const handleRecordLabDownload = async (
    labId: number,
    hospitalName: string
  ) => {
    await fetch("/api/labs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: labId,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        hospitalName,
      }),
    });
    await fetchNetworkState();
    showToast(
      "Official diagnostic report downloaded remotely & logged to audit trail"
    );
  };

  const handleCreateLabResult = async (payload: {
    hospitalId: number;
    patientRecordId: number;
    globalMrn: string;
    patientName: string;
    testName: string;
    category: string;
    orderedByDoctor: string;
    abnormalFlag: string;
    summaryInterpretation: string;
    metrics: LabMetricItem[];
    hospitalName: string;
  }) => {
    await fetch("/api/labs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await fetchNetworkState();
    showToast(
      `Published ${payload.testName} to ${payload.patientName}'s mobile app`
    );
  };

  const handleCreateTransferRequest = async (payload: {
    globalMrn: string;
    sourceHospitalId: number;
    destinationHospitalId: number;
    requestingDoctorName: string;
    clinicalReason: string;
    includeLabResults: boolean;
  }) => {
    await fetch("/api/transfers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await fetchNetworkState();
    showToast(
      "Inter-hospital record retrieval request sent to patient for approval"
    );
  };

  const handleResolveTransferRequest = async (
    transferId: number,
    action: "APPROVE" | "DECLINE"
  ) => {
    const res = await fetch("/api/transfers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: transferId,
        action,
        actorName: currentUser.name,
      }),
    });
    const data = await res.json();
    await fetchNetworkState();
    if (action === "APPROVE" && data.importedRecord) {
      setSelectedRecordId(data.importedRecord.id);
      showToast(
        "Patient Approved! Record & labs retrieved, mapped, and saved to destination hospital DB."
      );
    } else {
      showToast("Transfer request declined by patient.");
    }
  };

  const handleJumpToHospitalRecord = (
    hospitalId: number,
    globalMrn: string
  ) => {
    setActiveHospitalId(hospitalId);
    const matchingRec = state.patientRecords.find(
      (r) => r.hospitalId === hospitalId && r.globalMrn === globalMrn
    );
    if (matchingRec) {
      setSelectedRecordId(matchingRec.id);
    }
    setActiveTab("RECORDS");
    showToast("Switched to destination hospital app and opened imported record");
  };

  const handleUpdateHospitalSchema = async (
    hospitalId: number,
    departments: string[],
    customFieldsSchema: CustomFieldDefinition[]
  ) => {
    await fetch("/api/hospitals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: hospitalId,
        departments,
        customFieldsSchema,
        actorName: currentUser.name,
      }),
    });
    await fetchNetworkState();
    showToast(`Updated ${activeHospital.code} custom database schema!`);
  };

  const handleCreateHospital = async (payload: {
    code: string;
    name: string;
    appName: string;
    city: string;
    specialtyFocus: string;
    accentColor: string;
    departments: string[];
    customFieldsSchema: CustomFieldDefinition[];
  }) => {
    const res = await fetch("/api/hospitals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        actorName: currentUser.name,
      }),
    });
    const data = await res.json();
    await fetchNetworkState();
    if (data.hospital?.id) {
      setActiveHospitalId(data.hospital.id);
    }
    showToast(`Provisioned ${payload.name} (${payload.appName}) on network!`);
  };

  const navItems: {
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number | string;
  }[] = [
    {
      id: "RECORDS",
      label: "Patient Records & EHR",
      shortLabel: "Records",
      icon: <FileText className="w-4 h-4" />,
      badge: state.patientRecords.filter(
        (r) => r.hospitalId === activeHospital.id
      ).length,
    },
    {
      id: "CONSULTATIONS",
      label: "Joint Doctor Consults",
      shortLabel: "Consults",
      icon: <Users className="w-4 h-4" />,
      badge: state.doctorConsultations.length,
    },
    {
      id: "LABS",
      label: "Remote Lab Results",
      shortLabel: "Lab Results",
      icon: <FlaskConical className="w-4 h-4" />,
      badge: state.labResults.length,
    },
    {
      id: "TRANSFERS",
      label: "Hospital Transfers",
      shortLabel: "Transfers",
      icon: <ArrowRightLeft className="w-4 h-4" />,
      badge: pendingTransfersCount > 0 ? `${pendingTransfersCount} New` : undefined,
    },
    {
      id: "SCHEMAS",
      label: "Hospital DB Schemas",
      shortLabel: "DB Schema",
      icon: <Database className="w-4 h-4" />,
      badge: `${activeHospital.customFieldsSchema.length} Fields`,
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-teal-500/40 flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Left Clinical Navigation Sidebar (Desktop) */}
      <aside className="hidden lg:flex w-72 bg-[#0F172A] text-[#F8FAFC] flex-col shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-sm transition-colors"
              style={{ backgroundColor: activeHospital.accentColor }}
            >
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono-code uppercase tracking-widest text-teal-400 font-bold">
                MEDLEDGER NETWORK
              </div>
              <h1 className="font-bold text-sm text-white leading-tight">
                {activeHospital.appName}
              </h1>
            </div>
          </div>

          {/* Active Hospital Selector Dropdown inside Sidebar */}
          <div className="mt-4">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Connected Hospital App & Database
            </label>
            <select
              value={activeHospital.id}
              onChange={(e) => setActiveHospitalId(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl bg-slate-800/90 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-teal-400 cursor-pointer"
            >
              {state.hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.code} — {h.name}
                </option>
              ))}
            </select>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 px-1">
              <span>{activeHospital.city}</span>
              <span className="text-teal-400 font-mono-code">
                {activeHospital.customFieldsSchema.length} custom fields
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="p-4 space-y-1.5 flex-1 overflow-y-auto">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-2">
            Hospital App Modules
          </div>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-teal-950/90 text-white border-l-4 border-teal-400 shadow-xs"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={isActive ? "text-teal-400" : "text-slate-400"}
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono-code font-bold ${
                      item.id === "TRANSFERS" && pendingTransfersCount > 0
                        ? "bg-amber-500 text-slate-950"
                        : isActive
                        ? "bg-teal-500/20 text-teal-300"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Quick Role Switcher Card inside Sidebar */}
          <div className="mt-6 pt-5 border-t border-slate-800/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
              Quick Demo Persona Switch
            </div>
            <div className="space-y-1.5">
              {state.users.slice(0, 5).map((u) => {
                const isCurr = u.id === currentUser.id;
                return (
                  <button
                    key={u.id}
                    onClick={() => handleSelectUser(u)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-all cursor-pointer ${
                      isCurr
                        ? "bg-teal-600/20 border border-teal-500/40 text-white font-bold"
                        : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                    }`}
                  >
                    <div className="truncate pr-2">
                      <div className="truncate">{u.name}</div>
                      <div className="text-[10px] opacity-75">
                        {u.role} • Clearance L{u.clearanceLevel}
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Active User & Clearance Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Clearance Level {currentUser.clearanceLevel}/4
              </span>
              <span className="text-[10px] font-semibold text-slate-400 underline">
                Switch Role
              </span>
            </div>
            <div className="font-bold text-xs text-white mt-1 truncate">
              {currentUser.name}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {currentUser.title} ({currentUser.badgeNumber})
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Sticky Top Context Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4">
          {/* Hospital App Switcher Pills */}
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider hidden xl:inline mr-1">
              Hospital Apps:
            </span>
            {state.hospitals.map((hosp) => {
              const isSelected = hosp.id === activeHospital.id;
              return (
                <button
                  key={hosp.id}
                  onClick={() => setActiveHospitalId(hosp.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? "text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: hosp.accentColor }
                      : undefined
                  }
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{hosp.appName}</span>
                  <span className="font-mono-code text-[10px] opacity-85 hidden sm:inline">
                    ({hosp.code})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Controls: Mobile Companion Frame Toggle + Clearance Identity Badge */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="/mobile"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-all"
              title="How to run the native Expo Go app on your phone"
            >
              <Smartphone className="w-3.5 h-3.5 text-teal-700" />
              Expo Go app
            </a>
            <button
              onClick={() => setMobilePreviewMode((prev) => !prev)}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                mobilePreviewMode
                  ? "bg-teal-700 text-white border-teal-700"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
              title="Toggle between Mobile Hospital App Frame and Full Clinical Workstation"
            >
              {mobilePreviewMode ? (
                <>
                  <Monitor className="w-3.5 h-3.5" />
                  Exit Mobile Frame
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-teal-700" />
                  Mobile App View
                </>
              )}
            </button>

            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              <span className="hidden sm:inline">{currentUser.name}</span>
              <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-mono-code text-[11px] font-bold">
                {currentUser.role} • L{currentUser.clearanceLevel}
              </span>
            </button>
          </div>
        </header>

        {/* Workspace Container (Supports Full Desktop OR Mobile Companion App Frame) */}
        <main
          className={`flex-1 p-4 lg:p-8 mx-auto w-full transition-all ${
            mobilePreviewMode
              ? "max-w-[460px] my-6 bg-slate-100 rounded-[36px] border-[8px] border-slate-900 shadow-2xl overflow-y-auto"
              : "max-w-[1440px]"
          }`}
        >
          {/* Mobile Frame Notch Banner when in Mobile Preview Mode */}
          {mobilePreviewMode && (
            <div className="mb-4 pb-3 border-b border-slate-200 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-teal-700" />
                {activeHospital.appName}
              </span>
              <span className="font-mono-code text-[11px] text-teal-700 font-bold">
                5G • HIPAA ENCRYPTED
              </span>
            </div>
          )}

          {/* KPI Clinical Network Strip */}
          <div
            className={`grid gap-4 mb-6 ${
              mobilePreviewMode
                ? "grid-cols-2"
                : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            <button
              onClick={() => setActiveTab("RECORDS")}
              className="text-left bg-white border border-slate-200 hover:border-teal-600/50 rounded-xl p-4 shadow-2xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>{activeHospital.code} Patient Charts</span>
                <FileText className="w-4 h-4 text-teal-700" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {
                  state.patientRecords.filter(
                    (r) => r.hospitalId === activeHospital.id
                  ).length
                }{" "}
                <span className="text-xs font-normal text-slate-500">
                  ({state.patientRecords.length} network total)
                </span>
              </div>
              <div className="text-[11px] text-teal-700 font-semibold mt-1">
                {activeHospital.customFieldsSchema.length} custom DB fields
                active
              </div>
            </button>

            <button
              onClick={() => setActiveTab("CONSULTATIONS")}
              className="text-left bg-white border border-slate-200 hover:border-teal-600/50 rounded-xl p-4 shadow-2xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Joint Doctor Consults</span>
                <Users className="w-4 h-4 text-teal-700" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {state.doctorConsultations.length}{" "}
                <span className="text-xs font-normal text-slate-500">
                  peer reviews
                </span>
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                {doctorsList.length} doctors cleared for co-viewing
              </div>
            </button>

            <button
              onClick={() => setActiveTab("LABS")}
              className="text-left bg-white border border-slate-200 hover:border-teal-600/50 rounded-xl p-4 shadow-2xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Remote Patient Lab Panels</span>
                <FlaskConical className="w-4 h-4 text-sky-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {state.labResults.length}{" "}
                <span className="text-xs font-normal text-slate-500">
                  verified assays
                </span>
              </div>
              <div className="text-[11px] text-sky-700 font-semibold mt-1">
                {state.labResults.reduce(
                  (acc, l) => acc + l.remoteDownloadCount,
                  0
                )}{" "}
                remote patient report downloads
              </div>
            </button>

            <button
              onClick={() => setActiveTab("TRANSFERS")}
              className="text-left bg-white border border-slate-200 hover:border-teal-600/50 rounded-xl p-4 shadow-2xs transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Inter-Hospital Transfers</span>
                <ArrowRightLeft className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {pendingTransfersCount}{" "}
                <span className="text-xs font-normal text-slate-500">
                  awaiting approval
                </span>
              </div>
              <div className="text-[11px] text-amber-700 font-semibold mt-1">
                Patient-consented DB schema sync
              </div>
            </button>
          </div>

          {/* Active Module Content */}
          {activeTab === "RECORDS" && (
            <PatientRecordsWorkspace
              records={state.patientRecords}
              activeHospital={activeHospital}
              hospitals={state.hospitals}
              currentUser={currentUser}
              labResults={state.labResults}
              consultations={state.doctorConsultations}
              selectedRecordId={selectedRecordId}
              onSelectRecord={setSelectedRecordId}
              onCreateRecord={handleCreateRecord}
              onUpdateRecord={handleUpdateRecord}
              onDeleteRecord={handleDeleteRecord}
              onLogSecurityEvent={handleLogSecurityEvent}
              onNavigateTab={setActiveTab}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
            />
          )}

          {activeTab === "CONSULTATIONS" && (
            <JointConsultationBoard
              records={state.patientRecords}
              consultations={state.doctorConsultations}
              doctors={doctorsList}
              hospitals={state.hospitals}
              currentUser={currentUser}
              selectedRecordId={selectedRecordId}
              onSelectRecord={setSelectedRecordId}
              onAddConsultation={handleAddConsultation}
              onApplyConsultation={handleApplyConsultation}
            />
          )}

          {activeTab === "LABS" && (
            <RemoteLabResultsPortal
              labResults={state.labResults}
              records={state.patientRecords}
              hospitals={state.hospitals}
              currentUser={currentUser}
              onRecordDownload={handleRecordLabDownload}
              onCreateLabResult={handleCreateLabResult}
            />
          )}

          {activeTab === "TRANSFERS" && (
            <InterHospitalTransferHub
              transferRequests={state.transferRequests}
              hospitals={state.hospitals}
              records={state.patientRecords}
              currentUser={currentUser}
              onCreateTransferRequest={handleCreateTransferRequest}
              onResolveTransferRequest={handleResolveTransferRequest}
              onJumpToHospitalRecord={handleJumpToHospitalRecord}
            />
          )}

          {activeTab === "SCHEMAS" && (
            <HospitalSchemaArchitect
              hospitals={state.hospitals}
              activeHospital={activeHospital}
              currentUser={currentUser}
              onSelectHospital={setActiveHospitalId}
              onUpdateHospitalSchema={handleUpdateHospitalSchema}
              onCreateHospital={handleCreateHospital}
            />
          )}

          {/* Live Security & Clearance Audit Ledger Section */}
          <section className="mt-8 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-700" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  Immutable Hospital Clearance & Consent Audit Ledger
                </h3>
              </div>
              <button
                onClick={fetchNetworkState}
                className="text-xs font-semibold text-slate-600 hover:text-teal-700 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Ledger
              </button>
            </div>

            <div className="divide-y divide-slate-100 mt-2 max-h-60 overflow-y-auto">
              {state.accessAuditLogs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded font-mono-code text-[10px] font-bold uppercase ${
                        log.status === "GRANTED"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : log.status === "PATIENT_CONSENT"
                          ? "bg-teal-50 text-teal-800 border border-teal-200"
                          : log.status === "EMERGENCY_OVERRIDE"
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {log.status}
                    </span>
                    <strong className="text-slate-900">{log.actorName}</strong>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-700">{log.action}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono-code text-slate-500 shrink-0">
                    <span>{log.hospitalName}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                      {log.targetMrn}
                    </span>
                    <span>L{log.clearanceUsed}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-slate-900 text-white border-t border-slate-800 grid grid-cols-5">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                isActive ? "text-teal-400 bg-slate-800/80" : "text-slate-400"
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[68px]">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Role & Clearance Authentication Modal */}
      <AuthClearanceModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        users={state.users}
        hospitals={state.hospitals}
        currentUser={currentUser}
        onSelectUser={handleSelectUser}
        onUpdateClearance={handleUpdateClearance}
      />
    </div>
  );
}
