"use client";

import React, { useState } from "react";
import type {
  PatientRecord,
  DoctorConsultation,
  UserAccount,
  Hospital,
} from "@/types/clinical";
import {
  Users,
  MessageSquarePlus,
  CheckCircle2,
  Stethoscope,
  Sparkles,
  AlertCircle,
  Send,
  UserPlus,
  FileCheck2,
} from "lucide-react";

interface JointConsultationBoardProps {
  records: PatientRecord[];
  consultations: DoctorConsultation[];
  doctors: UserAccount[];
  hospitals: Hospital[];
  currentUser: UserAccount;
  selectedRecordId: number | null;
  onSelectRecord: (recordId: number) => void;
  onAddConsultation: (payload: {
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
  }) => Promise<void>;
  onApplyConsultation: (consultationId: number) => Promise<void>;
}

export default function JointConsultationBoard({
  records,
  consultations,
  doctors,
  hospitals,
  currentUser,
  selectedRecordId,
  onSelectRecord,
  onAddConsultation,
  onApplyConsultation,
}: JointConsultationBoardProps) {
  const activeRecord =
    records.find((r) => r.id === selectedRecordId) || records[0] || null;

  const [coViewingDocIds, setCoViewingDocIds] = useState<number[]>(() =>
    doctors.slice(0, 3).map((d) => d.id)
  );
  const [consultationType, setConsultationType] = useState("JOINT_REVIEW");
  const [urgency, setUrgency] = useState("PRIORITY");
  const [suggestionText, setSuggestionText] = useState("");
  const [recommendedAction, setRecommendedAction] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [applyingId, setApplyingId] = useState<number | null>(null);

  const toggleInviteDoctor = (docId: number) => {
    setCoViewingDocIds((prev) =>
      prev.includes(docId)
        ? prev.filter((id) => id !== docId)
        : [...prev, docId]
    );
  };

  const recordConsultations = activeRecord
    ? consultations.filter(
        (c) =>
          c.patientRecordId === activeRecord.id ||
          c.globalMrn === activeRecord.globalMrn
      )
    : consultations;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecord || !suggestionText.trim()) return;

    const userHosp =
      hospitals.find((h) => h.id === currentUser.hospitalId)?.name ||
      "St. Jude Metropolitan Medical Center";

    setSubmitting(true);
    try {
      await onAddConsultation({
        patientRecordId: activeRecord.id,
        globalMrn: activeRecord.globalMrn,
        hospitalId: activeRecord.hospitalId,
        authorDoctorName:
          currentUser.role === "DOCTOR"
            ? currentUser.name
            : "Dr. Elena Vance, MD, FACC",
        authorSpecialty:
          currentUser.role === "DOCTOR"
            ? currentUser.specialty
            : "Interventional Cardiology & Genomics",
        authorHospitalName: userHosp,
        consultationType,
        urgency,
        suggestionText: suggestionText.trim(),
        recommendedAction:
          recommendedAction.trim() ||
          "Incorporate joint specialist recommendation into active treatment protocol.",
        patientName: activeRecord.patientName,
      });
      setSuggestionText("");
      setRecommendedAction("");
    } finally {
      setSubmitting(false);
    }
  };

  if (!activeRecord) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <Users className="w-10 h-10 text-teal-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">
          No Patient Record Selected for Joint Consultation
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          Create or select a patient record to launch a multi-doctor joint
          viewing session.
        </p>
      </div>
    );
  }

  const recordHospital = hospitals.find(
    (h) => h.id === activeRecord.hospitalId
  );

  return (
    <div className="space-y-6">
      {/* Joint Viewing Session Banner */}
      <div className="bg-slate-900 text-white rounded-xl p-6 shadow-md border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-bold mb-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              LIVE JOINT PHYSICIAN RECORD CO-VIEWING SESSION
            </div>
            <h2 className="text-xl font-bold tracking-tight">
              Collaborative Case Review & Specialist Second-Opinion Board
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Doctors can jointly inspect patient records across departments or
              partner hospitals, compare custom schema telemetry, and contribute
              peer suggestions directly into the care plan.
            </p>
          </div>

          {/* Patient Switcher for Joint Consultation */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <label className="text-xs text-slate-300 font-semibold">
              Co-Viewing Chart:
            </label>
            <select
              value={activeRecord.id}
              onChange={(e) => onSelectRecord(Number(e.target.value))}
              className="h-10 px-3.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs font-semibold focus:outline-none focus:border-teal-400"
            >
              {records.map((rec) => {
                const h = hospitals.find((hp) => hp.id === rec.hospitalId);
                return (
                  <option key={rec.id} value={rec.id}>
                    {rec.patientName} ({rec.globalMrn}) — {h?.code || "HOSP"}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Co-Viewing Doctors Bar */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mr-1">
              <UserPlus className="w-3.5 h-3.5 text-teal-400" />
              Co-Viewing Physicians (Click to invite/toggle):
            </span>
            {doctors.map((doc) => {
              const isJoined = coViewingDocIds.includes(doc.id);
              return (
                <button
                  key={doc.id}
                  onClick={() => toggleInviteDoctor(doc.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 transition-all border ${
                    isJoined
                      ? "bg-teal-950/90 border-teal-400/50 text-teal-200"
                      : "bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isJoined ? "bg-emerald-400" : "bg-slate-500"
                    }`}
                  />
                  <span>{doc.name}</span>
                  <span className="text-[10px] opacity-75">
                    (L{doc.clearanceLevel})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split Grid: Shared Patient Snapshot (Left) + Suggestions Thread & Composer (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 5 Cols: Jointly Viewed Patient Chart Summary */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <span className="font-mono-code text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  {activeRecord.globalMrn}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {activeRecord.patientName}
                </h3>
                <p className="text-xs text-slate-500">
                  {activeRecord.age} yrs • {activeRecord.gender} • Blood{" "}
                  <strong>{activeRecord.bloodType}</strong> •{" "}
                  {recordHospital?.name}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  activeRecord.clinicalStatus === "CRITICAL"
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-teal-50 text-teal-800 border border-teal-200"
                }`}
              >
                {activeRecord.clinicalStatus}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Primary Diagnosis
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {activeRecord.primaryDiagnosis}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Blood Pressure</span>
                  <strong className="font-mono-code text-slate-900">
                    {activeRecord.vitals.bp}
                  </strong>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">
                    Heart Rate / SpO2
                  </span>
                  <strong className="font-mono-code text-slate-900">
                    {activeRecord.vitals.hr} bpm • {activeRecord.vitals.spo2}%
                  </strong>
                </div>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Hospital Custom Schema Telemetry ({recordHospital?.code})
                </div>
                <div className="space-y-1.5">
                  {Object.entries(activeRecord.customData).map(([k, val]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded bg-slate-50 border border-slate-100"
                    >
                      <span className="font-medium text-slate-600">{k}:</span>
                      <span className="font-mono-code font-semibold text-slate-900 text-right max-w-[220px] truncate">
                        {String(val)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Active Clinical Summary & Applied Consultations
                </div>
                <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-teal-50/40 border border-teal-100 p-3 rounded-lg">
                  {activeRecord.clinicalSummary}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Peer Suggestions Feed + Add Joint Suggestion Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Post a Joint Suggestion Form */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-teal-700" />
                Contribute Joint Physician Suggestion for{" "}
                {activeRecord.patientName}
              </h3>
              <span className="text-xs text-slate-500">
                Posting as{" "}
                <strong className="text-slate-800">{currentUser.name}</strong>
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Consultation Category
                  </label>
                  <select
                    value={consultationType}
                    onChange={(e) => setConsultationType(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="JOINT_REVIEW">
                      Joint Case Review & Differential
                    </option>
                    <option value="SECOND_OPINION">
                      Specialist Second Opinion
                    </option>
                    <option value="MEDICATION_ADJUSTMENT">
                      Pharmacology / Dosing Adjustment
                    </option>
                    <option value="DIAGNOSTIC_SUGGESTION">
                      Recommended Diagnostic / Lab Workup
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clinical Urgency
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="ROUTINE">Routine Collaborative Note</option>
                    <option value="PRIORITY">Priority Care Optimization</option>
                    <option value="URGENT">Urgent Clinical Intervention</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Assessment & Peer Observation *
                </label>
                <textarea
                  rows={3}
                  required
                  value={suggestionText}
                  onChange={(e) => setSuggestionText(e.target.value)}
                  placeholder="Share your clinical interpretation of the patient's biomarkers, imaging, or custom hospital telemetry..."
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Actionable Care Plan Recommendation (Can be applied 1-click to
                  chart)
                </label>
                <input
                  type="text"
                  value={recommendedAction}
                  onChange={(e) => setRecommendedAction(e.target.value)}
                  placeholder="e.g., Titrate Ranolazine to 500mg BID and schedule 30-day remote metabolic panel"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-2 shadow-xs transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting
                    ? "Publishing Suggestion..."
                    : "Post Joint Doctor Suggestion"}
                </button>
              </div>
            </form>
          </div>

          {/* Existing Joint Consultations Feed */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-teal-700" />
              Joint Physician Suggestions for {activeRecord.patientName} (
              {recordConsultations.length})
            </h4>

            {recordConsultations.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {item.authorDoctorName}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold">
                        {item.consultationType.replace(/_/g, " ")}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          item.urgency === "URGENT"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : item.urgency === "PRIORITY"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.urgency}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.authorSpecialty} • {item.authorHospitalName}
                    </p>
                  </div>

                  {item.isAppliedToRecord ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Applied to Official Chart
                    </span>
                  ) : (
                    <button
                      disabled={applyingId === item.id}
                      onClick={async () => {
                        setApplyingId(item.id);
                        await onApplyConsultation(item.id);
                        setApplyingId(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      {applyingId === item.id
                        ? "Applying..."
                        : "Apply Suggestion to Chart"}
                    </button>
                  )}
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {item.suggestionText}
                </p>

                <div className="p-3 rounded-lg bg-teal-50/60 border border-teal-200/80 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-teal-950">
                    <strong className="font-bold">
                      Recommended Clinical Action:{" "}
                    </strong>
                    {item.recommendedAction}
                  </div>
                </div>
              </div>
            ))}

            {recordConsultations.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  No peer suggestions posted for this patient yet.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Use the form above to add the first collaborative specialist
                  opinion.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
