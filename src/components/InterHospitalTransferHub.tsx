"use client";

import React, { useState } from "react";
import type {
  TransferRequest,
  Hospital,
  PatientRecord,
  UserAccount,
} from "@/types/clinical";
import {
  ArrowRightLeft,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Database,
  ArrowRight,
  Plus,
  Building2,
  FileSpreadsheet,
  Sparkles,
} from "lucide-react";

interface InterHospitalTransferHubProps {
  transferRequests: TransferRequest[];
  hospitals: Hospital[];
  records: PatientRecord[];
  currentUser: UserAccount;
  onCreateTransferRequest: (payload: {
    globalMrn: string;
    sourceHospitalId: number;
    destinationHospitalId: number;
    requestingDoctorName: string;
    clinicalReason: string;
    includeLabResults: boolean;
  }) => Promise<void>;
  onResolveTransferRequest: (
    transferId: number,
    action: "APPROVE" | "DECLINE"
  ) => Promise<void>;
  onJumpToHospitalRecord: (hospitalId: number, globalMrn: string) => void;
}

export default function InterHospitalTransferHub({
  transferRequests,
  hospitals,
  records,
  currentUser,
  onCreateTransferRequest,
  onResolveTransferRequest,
  onJumpToHospitalRecord,
}: InterHospitalTransferHubProps) {
  const [selectedRecordKey, setSelectedRecordKey] = useState<string>(() => {
    const first = records[0];
    return first ? `${first.globalMrn}::${first.hospitalId}` : "";
  });
  const [destHospitalId, setDestHospitalId] = useState<number>(
    hospitals[1]?.id || 2
  );
  const [clinicalReason, setClinicalReason] = useState(
    "Patient switched hospitals and requested inter-hospital record retrieval and schema import for continuity of care."
  );
  const [includeLabs, setIncludeLabs] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [lastImportedBanner, setLastImportedBanner] = useState<{
    patientName: string;
    destHospitalId: number;
    destHospitalName: string;
    globalMrn: string;
  } | null>(null);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecordKey) return;
    const [mrn, srcIdStr] = selectedRecordKey.split("::");
    const srcHospitalId = Number(srcIdStr);

    if (srcHospitalId === Number(destHospitalId)) {
      alert("Please choose a destination hospital different from the source hospital.");
      return;
    }

    setIsCreating(true);
    try {
      await onCreateTransferRequest({
        globalMrn: mrn,
        sourceHospitalId: srcHospitalId,
        destinationHospitalId: Number(destHospitalId),
        requestingDoctorName:
          currentUser.role === "DOCTOR"
            ? currentUser.name
            : "Dr. Marcus Thorne, MD",
        clinicalReason,
        includeLabResults: includeLabs,
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleResolve = async (
    req: TransferRequest,
    action: "APPROVE" | "DECLINE"
  ) => {
    setProcessingId(req.id);
    try {
      await onResolveTransferRequest(req.id, action);
      if (action === "APPROVE") {
        setLastImportedBanner({
          patientName: req.patientName,
          destHospitalId: req.destinationHospitalId,
          destHospitalName: req.destinationHospitalName,
          globalMrn: req.globalMrn,
        });
      }
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Architecture Pipeline Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold mb-2">
          <ArrowRightLeft className="w-3.5 h-3.5" />
          PATIENT-CONSENTED INTER-HOSPITAL RECORD RETRIEVAL & DB CLONING
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          Cross-Hospital Patient Switching & Automatic Schema Mapping Engine
        </h2>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          When a patient switches hospitals, the new hospital&apos;s app can
          request their clinical records and lab history. Once the patient
          approves, our interoperability engine adapts the source hospital&apos;s
          custom fields and immediately saves the record into the destination
          hospital&apos;s database.
        </p>

        {/* 3-Step Visual Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-200">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
              1
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Destination Hospital Request
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Receiving hospital doctor requests patient data using Global MRN
                from the origin hospital&apos;s app.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
              2
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-950">
                Patient Approval Gate
              </h3>
              <p className="text-xs text-amber-900/80 mt-1">
                Patient reviews the transfer request and schema mapping preview
                in their app and grants cryptographic consent.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
              3
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                Immediate DB Schema Save
              </h3>
              <p className="text-xs text-emerald-900/80 mt-1">
                Patient chart and verified lab panels are transformed and saved
                directly into the destination hospital&apos;s PostgreSQL schema.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Live Confirmation Banner when a Record is Approved & Saved */}
      {lastImportedBanner && (
        <div className="p-5 rounded-xl bg-emerald-900 text-white shadow-lg border border-emerald-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold">
                Patient Record Retrieved & Saved to{" "}
                {lastImportedBanner.destHospitalName} Database!
              </h3>
              <p className="text-xs text-emerald-100 mt-0.5">
                {lastImportedBanner.patientName} ({lastImportedBanner.globalMrn}
                ) and linked lab panels have been mapped into{" "}
                {lastImportedBanner.destHospitalName}&apos;s custom schema.
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              onJumpToHospitalRecord(
                lastImportedBanner.destHospitalId,
                lastImportedBanner.globalMrn
              )
            }
            className="px-4 py-2.5 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 font-bold text-xs flex items-center gap-2 shrink-0 shadow-xs transition-all cursor-pointer"
          >
            <span>Open {lastImportedBanner.destHospitalName} App & View Chart</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split Grid: Active Transfer Requests (Left 7) + Request Initiator (Right 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Consent Queue & Completed Transfers */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-700" />
            Inter-Hospital Record Transfer Queue ({transferRequests.length})
          </h3>

          {transferRequests.map((req) => {
            const isPending = req.status === "PENDING_PATIENT_APPROVAL";
            const isApproved = req.status === "APPROVED_AND_IMPORTED";

            return (
              <div
                key={req.id}
                className={`bg-white rounded-xl p-6 shadow-xs border transition-all space-y-4 ${
                  isPending
                    ? "border-amber-300 ring-2 ring-amber-500/10"
                    : isApproved
                    ? "border-emerald-200"
                    : "border-slate-200 opacity-75"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-base text-slate-900">
                        {req.patientName}
                      </span>
                      <span className="font-mono-code text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {req.globalMrn}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Requested by <strong>{req.requestingDoctorName}</strong> •
                      Includes Verified Lab Results:{" "}
                      <strong>{req.includeLabResults ? "Yes" : "No"}</strong>
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                      isPending
                        ? "bg-amber-50 text-amber-800 border border-amber-300"
                        : isApproved
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {isPending ? (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        Awaiting Patient Approval
                      </>
                    ) : isApproved ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approved & Saved in Destination DB
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        Declined by Patient
                      </>
                    )}
                  </span>
                </div>

                {/* Source -> Destination Hospital Route Visual */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="w-4 h-4 text-slate-500 shrink-0" />
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        Origin Hospital DB
                      </div>
                      <div className="text-xs font-bold text-slate-900">
                        {req.sourceHospitalName}
                      </div>
                    </div>
                  </div>

                  <ArrowRight className="w-4 h-4 text-teal-600 hidden sm:block shrink-0" />

                  <div className="flex items-center gap-2.5">
                    <Database className="w-4 h-4 text-teal-700 shrink-0" />
                    <div>
                      <div className="text-[10px] font-bold uppercase text-teal-700">
                        Destination Hospital DB
                      </div>
                      <div className="text-xs font-bold text-slate-900">
                        {req.destinationHospitalName}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong>Clinical Reason for Transfer:</strong>{" "}
                  {req.clinicalReason}
                </p>

                {/* Schema Mapping Table */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700" />
                    Cross-Hospital Schema Adaptation Preview
                  </div>
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 uppercase">
                          <th className="py-2 px-3">Source Field</th>
                          <th className="py-2 px-3">Destination Field</th>
                          <th className="py-2 px-3">Mapped Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {req.fieldMappingPreview.map((m, idx) => (
                          <tr key={idx}>
                            <td className="py-2 px-3 font-medium text-slate-700">
                              {m.sourceField}
                            </td>
                            <td className="py-2 px-3 font-semibold text-teal-800">
                              {m.targetField}
                            </td>
                            <td className="py-2 px-3 font-mono-code text-[11px] text-slate-600">
                              {m.transformation}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Action Footer */}
                {isPending ? (
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-amber-800 font-medium flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      Patient Consent Gate Active — Click Approve to execute live
                      DB import:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        disabled={processingId === req.id}
                        onClick={() => handleResolve(req, "DECLINE")}
                        className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Decline Transfer
                      </button>
                      <button
                        disabled={processingId === req.id}
                        onClick={() => handleResolve(req, "APPROVE")}
                        className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {processingId === req.id
                          ? "Importing into Destination DB..."
                          : "Approve & Save to Destination Hospital DB"}
                      </button>
                    </div>
                  </div>
                ) : isApproved ? (
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono-code text-[11px] text-slate-500 truncate max-w-md">
                      Consent Token: {req.consentSignature}
                    </span>
                    <button
                      onClick={() =>
                        onJumpToHospitalRecord(
                          req.destinationHospitalId,
                          req.globalMrn
                        )
                      }
                      className="text-teal-700 hover:text-teal-900 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Imported Record in {req.destinationHospitalName}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Right 5 Cols: Initiate New Inter-Hospital Retrieval Request */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs sticky top-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-200">
              <Plus className="w-4 h-4 text-teal-700" />
              <h3 className="text-base font-bold text-slate-900">
                Request Patient Data from Another Hospital
              </h3>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  1. Select Patient & Origin Hospital Record *
                </label>
                <select
                  value={selectedRecordKey}
                  onChange={(e) => setSelectedRecordKey(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  {records.map((rec) => {
                    const h = hospitals.find((hp) => hp.id === rec.hospitalId);
                    return (
                      <option
                        key={`${rec.globalMrn}::${rec.hospitalId}`}
                        value={`${rec.globalMrn}::${rec.hospitalId}`}
                      >
                        {rec.patientName} ({rec.globalMrn}) — Origin: {h?.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  2. Destination Hospital (Requesting App & Database) *
                </label>
                <select
                  value={destHospitalId}
                  onChange={(e) => setDestHospitalId(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.appName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  3. Clinical Justification for Patient Consent *
                </label>
                <textarea
                  rows={3}
                  required
                  value={clinicalReason}
                  onChange={(e) => setClinicalReason(e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLabs}
                  onChange={(e) => setIncludeLabs(e.target.checked)}
                  className="w-4 h-4 accent-teal-700 rounded"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Include verified diagnostic & lab test panels in database
                  transfer
                </span>
              </label>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full h-11 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <ArrowRightLeft className="w-4 h-4" />
                {isCreating
                  ? "Generating Schema Mapping & Sending Request..."
                  : "Send Retrieval Request for Patient Approval"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
