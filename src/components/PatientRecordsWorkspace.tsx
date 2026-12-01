"use client";

import React, { useState } from "react";
import type {
  PatientRecord,
  Hospital,
  UserAccount,
  LabResult,
  DoctorConsultation,
} from "@/types/clinical";
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Plus,
  Search,
  Edit3,
  Trash2,
  HeartPulse,
  Activity,
  Thermometer,
  Wind,
  MapPin,
  Users,
  FlaskConical,
  ArrowRightLeft,
  Building2,
  AlertTriangle,
  CheckCircle2,
  FileText,
} from "lucide-react";

interface PatientRecordsWorkspaceProps {
  records: PatientRecord[];
  activeHospital: Hospital;
  hospitals: Hospital[];
  currentUser: UserAccount;
  labResults: LabResult[];
  consultations: DoctorConsultation[];
  selectedRecordId: number | null;
  onSelectRecord: (id: number) => void;
  onCreateRecord: (payload: Record<string, unknown>) => Promise<void>;
  onUpdateRecord: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteRecord: (id: number) => Promise<void>;
  onLogSecurityEvent: (payload: {
    action: string;
    targetMrn: string;
    status: string;
  }) => Promise<void>;
  onNavigateTab: (
    tab: "RECORDS" | "CONSULTATIONS" | "LABS" | "TRANSFERS" | "SCHEMAS"
  ) => void;
  onOpenAuthModal: () => void;
}

export default function PatientRecordsWorkspace({
  records,
  activeHospital,
  hospitals,
  currentUser,
  labResults,
  consultations,
  selectedRecordId,
  onSelectRecord,
  onCreateRecord,
  onUpdateRecord,
  onDeleteRecord,
  onLogSecurityEvent,
  onNavigateTab,
  onOpenAuthModal,
}: PatientRecordsWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [scopeToActiveHospital, setScopeToActiveHospital] = useState(true);
  const [emergencyUnlockedIds, setEmergencyUnlockedIds] = useState<number[]>(
    []
  );

  // Create / Edit Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form states for Create Record
  const [patientName, setPatientName] = useState("");
  const [globalMrn, setGlobalMrn] = useState("");
  const [age, setAge] = useState("45");
  const [gender, setGender] = useState("Female");
  const [bloodType, setBloodType] = useState("O+");
  const [allergiesText, setAllergiesText] = useState("None Known (NKDA)");
  const [homeLocation, setHomeLocation] = useState(
    "Rural Catchment (110 miles from hospital)"
  );
  const [department, setDepartment] = useState(
    activeHospital.departments[0] || "Internal Medicine"
  );
  const [requiredClearance, setRequiredClearance] = useState(2);
  const [clinicalStatus, setClinicalStatus] = useState("MONITORING");
  const [primaryDiagnosis, setPrimaryDiagnosis] = useState("");
  const [clinicalSummary, setClinicalSummary] = useState("");
  const [bp, setBp] = useState("124/78 mmHg");
  const [hr, setHr] = useState("74");
  const [spo2, setSpo2] = useState("98");
  const [customValues, setCustomValues] = useState<
    Record<string, string | number | boolean>
  >({});

  // Filter records based on Hospital Scope, Patient Self-Access Rule, Search, and Status
  const filteredRecords = records.filter((rec) => {
    // If logged in as a PATIENT, only show that patient's own records across hospitals
    if (
      currentUser.role === "PATIENT" &&
      currentUser.patientGlobalMrn &&
      rec.globalMrn !== currentUser.patientGlobalMrn
    ) {
      return false;
    }

    if (
      scopeToActiveHospital &&
      currentUser.role !== "PATIENT" &&
      rec.hospitalId !== activeHospital.id
    ) {
      return false;
    }

    if (statusFilter !== "ALL" && rec.clinicalStatus !== statusFilter) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        rec.patientName.toLowerCase().includes(q) ||
        rec.globalMrn.toLowerCase().includes(q) ||
        rec.primaryDiagnosis.toLowerCase().includes(q) ||
        rec.department.toLowerCase().includes(q)
      );
    }

    return true;
  });

  const activeRecord =
    filteredRecords.find((r) => r.id === selectedRecordId) ||
    filteredRecords[0] ||
    null;

  const activeRecordHospital = activeRecord
    ? hospitals.find((h) => h.id === activeRecord.hospitalId) || activeHospital
    : activeHospital;

  // Check if current user has sufficient clearance to view the selected record
  const hasClearanceForRecord = (rec: PatientRecord) => {
    if (
      currentUser.role === "PATIENT" &&
      currentUser.patientGlobalMrn === rec.globalMrn
    ) {
      return true;
    }
    if (emergencyUnlockedIds.includes(rec.id)) {
      return true;
    }
    return currentUser.clearanceLevel >= rec.requiredClearance;
  };

  const handleEmergencyBreakGlass = async (rec: PatientRecord) => {
    setEmergencyUnlockedIds((prev) => [...prev, rec.id]);
    await onLogSecurityEvent({
      action: `EMERGENCY BREAK-GLASS CLEARANCE OVERRIDE on Level-${rec.requiredClearance} Record (${rec.patientName})`,
      targetMrn: rec.globalMrn,
      status: "EMERGENCY_OVERRIDE",
    });
  };

  const openEditRecordModal = (rec: PatientRecord) => {
    setPatientName(rec.patientName);
    setDepartment(rec.department);
    setRequiredClearance(rec.requiredClearance);
    setClinicalStatus(rec.clinicalStatus);
    setPrimaryDiagnosis(rec.primaryDiagnosis);
    setClinicalSummary(rec.clinicalSummary);
    setBp(rec.vitals.bp);
    setHr(String(rec.vitals.hr));
    setSpo2(String(rec.vitals.spo2));
    setCustomValues({ ...rec.customData });
    setShowEditModal(true);
  };

  const openCreateRecordModal = () => {
    setPatientName("");
    setGlobalMrn(`MRN-${Math.floor(100000 + Math.random() * 900000)}`);
    setPrimaryDiagnosis("");
    setClinicalSummary("");
    setDepartment(activeHospital.departments[0] || "Internal Medicine");
    const defaultCustom: Record<string, string | number | boolean> = {};
    for (const f of activeHospital.customFieldsSchema) {
      if (f.type === "number") defaultCustom[f.key] = 50;
      else if (f.type === "boolean") defaultCustom[f.key] = true;
      else if (f.type === "select" && f.options?.length)
        defaultCustom[f.key] = f.options[0];
      else defaultCustom[f.key] = "";
    }
    setCustomValues(defaultCustom);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !primaryDiagnosis.trim()) return;
    setIsSaving(true);
    try {
      await onCreateRecord({
        hospitalId: activeHospital.id,
        globalMrn,
        patientName: patientName.trim(),
        age: Number(age) || 42,
        gender,
        bloodType,
        allergies: allergiesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        homeLocation,
        department,
        attendingDoctorName:
          currentUser.role === "DOCTOR"
            ? currentUser.name
            : "Dr. Elena Vance, MD, FACC",
        requiredClearance: Number(requiredClearance),
        clinicalStatus,
        primaryDiagnosis: primaryDiagnosis.trim(),
        clinicalSummary:
          clinicalSummary.trim() ||
          "Admitted via hospital mobile workstation. Custom departmental schema metrics initialized.",
        vitals: {
          bp,
          hr: Number(hr) || 74,
          spo2: Number(spo2) || 98,
          temp: "36.7 °C",
          respRate: 16,
        },
        customData: customValues,
      });
      setShowCreateModal(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecord) return;
    setIsSaving(true);
    try {
      await onUpdateRecord({
        id: activeRecord.id,
        department,
        requiredClearance: Number(requiredClearance),
        clinicalStatus,
        primaryDiagnosis,
        clinicalSummary,
        vitals: {
          ...activeRecord.vitals,
          bp,
          hr: Number(hr) || 74,
          spo2: Number(spo2) || 98,
        },
        customData: customValues,
        hospitalName: activeRecordHospital.name,
      });
      setShowEditModal(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold shrink-0 shadow-xs"
              style={{ backgroundColor: activeHospital.accentColor }}
            >
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {activeHospital.name} — Patient Records Database
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono-code font-bold bg-slate-100 text-slate-800 border border-slate-200">
                  {activeHospital.appName}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeHospital.specialtyFocus} • Custom Schema Fields:{" "}
                <strong className="text-slate-700">
                  {activeHospital.customFieldsSchema
                    .map((f) => f.label)
                    .slice(0, 3)
                    .join(", ")}
                  {activeHospital.customFieldsSchema.length > 3
                    ? ` +${activeHospital.customFieldsSchema.length - 3} more`
                    : ""}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {currentUser.role !== "PATIENT" && (
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  onClick={() => setScopeToActiveHospital(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    scopeToActiveHospital
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {activeHospital.code} DB Only
                </button>
                <button
                  onClick={() => setScopeToActiveHospital(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    !scopeToActiveHospital
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All Network Hospitals ({records.length})
                </button>
              </div>
            )}

            {currentUser.role !== "PATIENT" && (
              <button
                onClick={openCreateRecordModal}
                className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Admit Patient to {activeHospital.code} DB
              </button>
            )}
          </div>
        </div>

        {/* Search & Status Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Patient Name, Global MRN (e.g. MRN-884920), or Diagnosis..."
              className="w-full h-10 pl-10 pr-4 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                "ALL",
                "CRITICAL",
                "MONITORING",
                "STABLE",
                "TRANSFERRED_IN",
              ] as const
            ).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st === "ALL" ? "All Statuses" : st.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Patient List (Left 4 Cols) + Selected Patient Full Clinical Chart (Right 8 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 4 Cols: Patient Directory Cards */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            <span>
              {currentUser.role === "PATIENT"
                ? "My Hospital Records"
                : scopeToActiveHospital
                ? `${activeHospital.code} Records (${filteredRecords.length})`
                : `Network Records (${filteredRecords.length})`}
            </span>
            <span className="text-teal-700">
              Your Clearance: L{currentUser.clearanceLevel}
            </span>
          </div>

          {filteredRecords.map((rec) => {
            const isSelected = activeRecord?.id === rec.id;
            const unlocked = hasClearanceForRecord(rec);
            const recHosp = hospitals.find((h) => h.id === rec.hospitalId);

            return (
              <button
                key={rec.id}
                onClick={() => onSelectRecord(rec.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-white border-teal-600 ring-2 ring-teal-600/15 shadow-sm"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-sm text-slate-900">
                        {rec.patientName}
                      </span>
                      <span className="font-mono-code text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {rec.globalMrn}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {rec.age}y • {rec.gender} • {rec.department}
                    </p>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                      rec.clinicalStatus === "CRITICAL"
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : rec.clinicalStatus === "TRANSFERRED_IN"
                        ? "bg-sky-50 text-sky-800 border border-sky-200"
                        : rec.clinicalStatus === "MONITORING"
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    }`}
                  >
                    {rec.clinicalStatus.replace("_", " ")}
                  </span>
                </div>

                <p className="text-xs font-medium text-slate-800 mt-2.5 line-clamp-1">
                  {unlocked
                    ? rec.primaryDiagnosis
                    : "🔒 [Restricted Clinical Record — Clearance Required]"}
                </p>

                <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-100 text-[11px]">
                  <span
                    className="font-mono-code font-bold px-2 py-0.5 rounded text-white"
                    style={{
                      backgroundColor: recHosp?.accentColor || "#0F766E",
                    }}
                  >
                    {recHosp?.code}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded ${
                      unlocked
                        ? "bg-teal-50 text-teal-800"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <Unlock className="w-3 h-3" />
                        Clearance L{rec.requiredClearance} Verified
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" />
                        Requires L{rec.requiredClearance} Clearance
                      </>
                    )}
                  </span>
                </div>
              </button>
            );
          })}

          {filteredRecords.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">
                No matching patient records in this view
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Try switching to &ldquo;All Network Hospitals&rdquo; or admit a
                new patient record.
              </p>
            </div>
          )}
        </div>

        {/* Right 8 Cols: Active Patient Clinical Chart OR Clearance Lock Gate */}
        <div className="lg:col-span-8">
          {!activeRecord ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <HeartPulse className="w-10 h-10 text-teal-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900">
                Select a Patient Record to Inspect Clinical Telemetry
              </h3>
            </div>
          ) : !hasClearanceForRecord(activeRecord) ? (
            /* CLEARANCE BLOCKED SHIELD SCREEN */
            <div className="bg-white border-2 border-rose-200 rounded-2xl p-8 shadow-sm text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8" />
              </div>

              <div className="max-w-lg mx-auto">
                <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold uppercase tracking-wider">
                  Hospital Clearance Gate Active • Access Restricted
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-3">
                  Record Requires Level {activeRecord.requiredClearance}{" "}
                  Clinical Clearance
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  You are currently authenticated as{" "}
                  <strong className="text-slate-900">{currentUser.name}</strong>{" "}
                  with{" "}
                  <strong className="text-rose-700">
                    Clearance Level {currentUser.clearanceLevel}
                  </strong>
                  . Patient chart{" "}
                  <span className="font-mono-code font-semibold">
                    {activeRecord.globalMrn}
                  </span>{" "}
                  ({activeRecord.patientName}) at{" "}
                  <strong>{activeRecordHospital.name}</strong> contains
                  protected Level-{activeRecord.requiredClearance} data.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={onOpenAuthModal}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-teal-400" />
                  Switch to Level-4 Cleared Physician (Dr. Elena Vance)
                </button>

                <button
                  onClick={() => handleEmergencyBreakGlass(activeRecord)}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Execute Audited Emergency Break-Glass Override
                </button>
              </div>

              <p className="text-[11px] font-mono-code text-slate-400">
                HIPAA / HITECH Zero-Trust Policy • Unauthorized & Break-Glass
                access events are written to the immutable Hospital Audit Log.
              </p>
            </div>
          ) : (
            /* UNLOCKED FULL CLINICAL RECORD CHART */
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden space-y-6 p-6">
              {/*Transferred-In Provenance Banner if applicable */}
              {activeRecord.transferredFromHospitalId && (
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-950">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>
                      <strong>Inter-Hospital Imported Record:</strong> Retrieved
                      under patient approval and mapped into{" "}
                      <strong>{activeRecordHospital.name}</strong>&apos;s custom
                      database schema.
                    </span>
                  </div>
                  <span className="font-mono-code text-[11px] bg-white px-2 py-0.5 rounded border border-sky-200 text-sky-800">
                    {activeRecord.transferAuditHash || "VERIFIED-SYNC"}
                  </span>
                </div>
              )}

              {/* Patient Header */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className="px-2.5 py-0.5 rounded text-xs font-mono-code font-bold text-white"
                      style={{
                        backgroundColor: activeRecordHospital.accentColor,
                      }}
                    >
                      {activeRecordHospital.code} •{" "}
                      {activeRecordHospital.appName}
                    </span>
                    <span className="font-mono-code text-xs font-bold px-2.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                      {activeRecord.globalMrn}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Clearance Level {activeRecord.requiredClearance} Verified
                    </span>
                  </div>

                  <h2 className="text-2xl font-bold text-slate-900">
                    {activeRecord.patientName}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                    <span>
                      DOB: <strong>{activeRecord.dateOfBirth}</strong> (
                      {activeRecord.age} yrs, {activeRecord.gender})
                    </span>
                    <span>
                      Blood Type:{" "}
                      <strong className="text-rose-700">
                        {activeRecord.bloodType}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-teal-800 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-teal-600" />
                      {activeRecord.homeLocation}
                    </span>
                  </div>
                </div>

                {/* Chart Actions */}
                {currentUser.role !== "PATIENT" && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => openEditRecordModal(activeRecord)}
                      className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Update Chart & Custom Fields
                    </button>
                    <button
                      onClick={() => onDeleteRecord(activeRecord.id)}
                      className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                      title="Delete / Archive Patient Record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Allergies & Attending Bar */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                      Documented Allergies & Contraindications
                    </div>
                    <div className="text-xs font-bold text-rose-950 mt-0.5">
                      {activeRecord.allergies.join(" • ")}
                    </div>
                  </div>
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Department & Attending Physician
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5">
                      {activeRecord.department} •{" "}
                      {activeRecord.attendingDoctorName}
                    </div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
                </div>
              </div>

              {/* Live Vitals Strip */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                   physiological Vitals & Bedside / Remote Telemetry
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Blood Pressure</span>
                      <HeartPulse className="w-4 h-4 text-teal-600" />
                    </div>
                    <div className="font-mono-code text-base font-bold text-slate-900 mt-1">
                      {activeRecord.vitals.bp}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Heart Rate</span>
                      <Activity className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="font-mono-code text-base font-bold text-slate-900 mt-1">
                      {activeRecord.vitals.hr} bpm
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Oxygen Saturation</span>
                      <Wind className="w-4 h-4 text-sky-600" />
                    </div>
                    <div className="font-mono-code text-base font-bold text-slate-900 mt-1">
                      {activeRecord.vitals.spo2}% SpO2
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Core Temp</span>
                      <Thermometer className="w-4 h-4 text-amber-600" />
                    </div>
                    <div className="font-mono-code text-base font-bold text-slate-900 mt-1">
                      {activeRecord.vitals.temp}
                    </div>
                  </div>
                </div>
              </div>

              {/* HOSPITAL-SPECIFIC CUSTOM DATABASE SCHEMA FIELDS */}
              <div className="p-5 rounded-xl bg-teal-50/40 border border-teal-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {activeRecordHospital.name} — Custom Database Structure
                      Fields
                    </h3>
                    <p className="text-xs text-slate-600">
                      Unique structured fields configured specifically for{" "}
                      <strong>{activeRecordHospital.appName}</strong>.
                    </p>
                  </div>
                  <button
                    onClick={() => onNavigateTab("SCHEMAS")}
                    className="text-xs font-bold text-teal-800 hover:underline cursor-pointer"
                  >
                    Customize {activeRecordHospital.code} Schema →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {activeRecordHospital.customFieldsSchema.map((fieldDef) => {
                    const rawVal = activeRecord.customData?.[fieldDef.key];
                    const fieldUnlocked =
                      currentUser.role === "PATIENT" ||
                      emergencyUnlockedIds.includes(activeRecord.id) ||
                      currentUser.clearanceLevel >= fieldDef.minClearance;

                    return (
                      <div
                        key={fieldDef.key}
                        className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                            {fieldDef.category}
                          </span>
                          <span className="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            L{fieldDef.minClearance} Clearance
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-700 mt-1">
                          {fieldDef.label}
                        </div>
                        <div className="mt-1.5 font-mono-code text-sm font-bold text-slate-900">
                          {!fieldUnlocked ? (
                            <span className="text-rose-600 text-xs">
                              🔒 Requires Level {fieldDef.minClearance} Clearance
                            </span>
                          ) : typeof rawVal === "boolean" ? (
                            rawVal ? (
                              "Active / Yes"
                            ) : (
                              "Inactive / No"
                            )
                          ) : rawVal !== undefined && rawVal !== "" ? (
                            `${rawVal}${
                              fieldDef.unit ? ` ${fieldDef.unit}` : ""
                            }`
                          ) : (
                            <span className="text-slate-400 font-normal">
                              Not recorded yet
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Primary Diagnosis & Narrative Summary */}
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Primary Clinical Diagnosis
                  </div>
                  <div className="text-base font-bold text-slate-900 mt-1">
                    {activeRecord.primaryDiagnosis}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Attending Clinical Progress Note & Joint Consultation Log
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeRecord.clinicalSummary}
                  </p>
                </div>
              </div>

              {/* Connected Workflow Shortcuts Footer */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onNavigateTab("CONSULTATIONS")}
                    className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-teal-700" />
                    Joint Doctor Review (
                    {
                      consultations.filter(
                        (c) => c.globalMrn === activeRecord.globalMrn
                      ).length
                    }{" "}
                    Suggestions)
                  </button>

                  <button
                    onClick={() => onNavigateTab("LABS")}
                    className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FlaskConical className="w-4 h-4 text-sky-700" />
                    Remote Lab Results & Download (
                    {
                      labResults.filter(
                        (l) => l.globalMrn === activeRecord.globalMrn
                      ).length
                    }{" "}
                    Panels)
                  </button>
                </div>

                <button
                  onClick={() => onNavigateTab("TRANSFERS")}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowRightLeft className="w-4 h-4 text-teal-400" />
                  Transfer Record to Another Hospital
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CREATE NEW RECORD MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Admit New Patient to {activeHospital.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Includes {activeHospital.code} custom database schema fields.
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Patient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g., Marcus Vance-Sterling"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Global MRN
                  </label>
                  <input
                    type="text"
                    value={globalMrn}
                    onChange={(e) => setGlobalMrn(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono-code"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Non-Binary">Non-Binary</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Blood Type
                  </label>
                  <select
                    value={bloodType}
                    onChange={(e) => setBloodType(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(
                      (b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Required Clearance
                  </label>
                  <select
                    value={requiredClearance}
                    onChange={(e) =>
                      setRequiredClearance(Number(e.target.value))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                  >
                    <option value={1}>Level 1 (General)</option>
                    <option value={2}>Level 2 (Standard MD)</option>
                    <option value={3}>Level 3 (Senior Specialist)</option>
                    <option value={4}>Level 4 (Restricted Chart)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {activeHospital.departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Patient Distance / Residence
                  </label>
                  <input
                    type="text"
                    value={homeLocation}
                    onChange={(e) => setHomeLocation(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Diagnosis *
                </label>
                <input
                  type="text"
                  required
                  value={primaryDiagnosis}
                  onChange={(e) => setPrimaryDiagnosis(e.target.value)}
                  placeholder="e.g., Hypertrophic Obstructive Cardiomyopathy"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              {/* Dynamic Custom Schema Fields for Active Hospital */}
              <div className="p-4 rounded-xl bg-teal-50/50 border border-teal-200 space-y-3">
                <div className="text-xs font-bold text-teal-950">
                  {activeHospital.name} — Custom Database Schema Fields
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeHospital.customFieldsSchema.map((f) => (
                    <div key={f.key}>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {f.label} {f.unit ? `(${f.unit})` : ""}
                      </label>
                      {f.type === "select" && f.options ? (
                        <select
                          value={String(customValues[f.key] || f.options[0])}
                          onChange={(e) =>
                            setCustomValues({
                              ...customValues,
                              [f.key]: e.target.value,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded border border-slate-300 text-xs bg-white"
                        >
                          {f.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : f.type === "boolean" ? (
                        <select
                          value={String(Boolean(customValues[f.key]))}
                          onChange={(e) =>
                            setCustomValues({
                              ...customValues,
                              [f.key]: e.target.value === "true",
                            })
                          }
                          className="w-full h-9 px-2.5 rounded border border-slate-300 text-xs bg-white"
                        >
                          <option value="true">Yes / Active</option>
                          <option value="false">No / Inactive</option>
                        </select>
                      ) : (
                        <input
                          type={f.type === "number" ? "number" : "text"}
                          value={String(customValues[f.key] ?? "")}
                          onChange={(e) =>
                            setCustomValues({
                              ...customValues,
                              [f.key]:
                                f.type === "number"
                                  ? Number(e.target.value)
                                  : e.target.value,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded border border-slate-300 text-xs bg-white"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Summary & Care Plan
                </label>
                <textarea
                  rows={2}
                  value={clinicalSummary}
                  onChange={(e) => setClinicalSummary(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  {isSaving
                    ? "Saving to Hospital DB..."
                    : `Save Record to ${activeHospital.code} DB`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT RECORD MODAL */}
      {showEditModal && activeRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Update Clinical Record — {activeRecord.patientName} (
                  {activeRecord.globalMrn})
                </h3>
                <p className="text-xs text-slate-500">
                  Editing structured record in{" "}
                  <strong>{activeRecordHospital.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clinical Status
                  </label>
                  <select
                    value={clinicalStatus}
                    onChange={(e) => setClinicalStatus(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                  >
                    <option value="STABLE">STABLE</option>
                    <option value="MONITORING">MONITORING</option>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="TRANSFERRED_IN">TRANSFERRED_IN</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {activeRecordHospital.departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Required Clearance
                  </label>
                  <select
                    value={requiredClearance}
                    onChange={(e) =>
                      setRequiredClearance(Number(e.target.value))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                  >
                    <option value={1}>Level 1</option>
                    <option value={2}>Level 2</option>
                    <option value={3}>Level 3</option>
                    <option value={4}>Level 4 (Restricted)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Blood Pressure
                  </label>
                  <input
                    type="text"
                    value={bp}
                    onChange={(e) => setBp(e.target.value)}
                    className="w-full h-9 px-3 rounded border border-slate-300 text-xs font-mono-code"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Heart Rate (bpm)
                  </label>
                  <input
                    type="number"
                    value={hr}
                    onChange={(e) => setHr(e.target.value)}
                    className="w-full h-9 px-3 rounded border border-slate-300 text-xs font-mono-code"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SpO2 (%)
                  </label>
                  <input
                    type="number"
                    value={spo2}
                    onChange={(e) => setSpo2(e.target.value)}
                    className="w-full h-9 px-3 rounded border border-slate-300 text-xs font-mono-code"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Diagnosis
                </label>
                <input
                  type="text"
                  value={primaryDiagnosis}
                  onChange={(e) => setPrimaryDiagnosis(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              {/* Custom Schema Fields Editor */}
              <div className="p-4 rounded-xl bg-teal-50/50 border border-teal-200 space-y-3">
                <div className="text-xs font-bold text-teal-950">
                  {activeRecordHospital.code} Custom Schema Fields
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeRecordHospital.customFieldsSchema.map((f) => (
                    <div key={f.key}>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {f.label}
                      </label>
                      {f.type === "select" && f.options ? (
                        <select
                          value={String(customValues[f.key] ?? f.options[0])}
                          onChange={(e) =>
                            setCustomValues({
                              ...customValues,
                              [f.key]: e.target.value,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded border border-slate-300 text-xs bg-white"
                        >
                          {f.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : f.type === "boolean" ? (
                        <select
                          value={String(Boolean(customValues[f.key]))}
                          onChange={(e) =>
                            setCustomValues({
                              ...customValues,
                              [f.key]: e.target.value === "true",
                            })
                          }
                          className="w-full h-9 px-2.5 rounded border border-slate-300 text-xs bg-white"
                        >
                          <option value="true">Yes / Active</option>
                          <option value="false">No / Inactive</option>
                        </select>
                      ) : (
                        <input
                          type={f.type === "number" ? "number" : "text"}
                          value={String(customValues[f.key] ?? "")}
                          onChange={(e) =>
                            setCustomValues({
                              ...customValues,
                              [f.key]:
                                f.type === "number"
                                  ? Number(e.target.value)
                                  : e.target.value,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded border border-slate-300 text-xs bg-white"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Narrative & Care Plan
                </label>
                <textarea
                  rows={3}
                  value={clinicalSummary}
                  onChange={(e) => setClinicalSummary(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  {isSaving ? "Saving Changes..." : "Save Clinical Updates"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
