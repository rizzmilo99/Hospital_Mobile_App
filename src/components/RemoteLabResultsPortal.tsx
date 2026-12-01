"use client";

import React, { useState } from "react";
import type {
  LabResult,
  PatientRecord,
  Hospital,
  UserAccount,
  LabMetricItem,
} from "@/types/clinical";
import {
  downloadOfficialLabReportHtml,
  downloadFhirJsonBundle,
} from "@/lib/reportGenerator";
import {
  FlaskConical,
  Download,
  FileCode2,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Building2,
  User,
  Sparkles,
} from "lucide-react";

interface RemoteLabResultsPortalProps {
  labResults: LabResult[];
  records: PatientRecord[];
  hospitals: Hospital[];
  currentUser: UserAccount;
  onRecordDownload: (labId: number, hospitalName: string) => Promise<void>;
  onCreateLabResult: (payload: {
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
  }) => Promise<void>;
}

export default function RemoteLabResultsPortal({
  labResults,
  records,
  hospitals,
  currentUser,
  onRecordDownload,
  onCreateLabResult,
}: RemoteLabResultsPortalProps) {
  const [selectedMrn, setSelectedMrn] = useState<string>(
    currentUser.role === "PATIENT" && currentUser.patientGlobalMrn
      ? currentUser.patientGlobalMrn
      : "ALL"
  );
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);

  // New Lab Result Modal State
  const [targetRecordId, setTargetRecordId] = useState<number>(
    records[0]?.id || 1
  );
  const [testName, setTestName] = useState("");
  const [category, setCategory] = useState("Cardiology Biomarkers");
  const [abnormalFlag, setAbnormalFlag] = useState("NORMAL");
  const [summaryInterpretation, setSummaryInterpretation] = useState("");
  const [param1Name, setParam1Name] = useState("Hemoglobin A1c");
  const [param1Val, setParam1Val] = useState("5.4");
  const [param1Unit, setParam1Unit] = useState("%");
  const [param1Min, setParam1Min] = useState("4.0");
  const [param1Max, setParam1Max] = useState("5.6");
  const [param2Name, setParam2Name] = useState("eGFR Renal Clearance");
  const [param2Val, setParam2Val] = useState("92");
  const [param2Unit, setParam2Unit] = useState("mL/min");
  const [param2Min, setParam2Min] = useState("60");
  const [param2Max, setParam2Max] = useState("120");
  const [isPublishing, setIsPublishing] = useState(false);

  // Unique patients for filter bar
  const uniquePlayers = Array.from(
    new Map(records.map((r) => [r.globalMrn, r])).values()
  );

  const effectiveMrnFilter =
    currentUser.role === "PATIENT" && currentUser.patientGlobalMrn
      ? currentUser.patientGlobalMrn
      : selectedMrn;

  const visibleLabs = labResults.filter((lab) =>
    effectiveMrnFilter === "ALL" ? true : lab.globalMrn === effectiveMrnFilter
  );

  const handleDownloadReport = async (
    lab: LabResult,
    format: "HTML" | "JSON"
  ) => {
    const hosp = hospitals.find((h) => h.id === lab.hospitalId) || hospitals[0];
    setDownloadingId(lab.id);
    try {
      const payload = {
        id: lab.id,
        testCode: lab.testCode,
        testName: lab.testName,
        category: lab.category,
        patientName: lab.patientName,
        globalMrn: lab.globalMrn,
        orderedByDoctor: lab.orderedByDoctor,
        performedAt: lab.performedAt,
        status: lab.status,
        abnormalFlag: lab.abnormalFlag,
        summaryInterpretation: lab.summaryInterpretation,
        metrics: lab.metrics,
        hospitalName: hosp?.name || "Hospital Diagnostic Center",
        hospitalAppName: hosp?.appName || "Hospital Mobile App",
        hospitalCity: hosp?.city || "Metropolitan Medical District",
        hospitalCode: hosp?.code || "HOSP-01",
      };

      if (format === "HTML") {
        downloadOfficialLabReportHtml(payload);
      } else {
        downloadFhirJsonBundle(payload);
      }

      await onRecordDownload(lab.id, hosp?.name || "Hospital Portal");
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePublishLab = async (e: React.FormEvent) => {
    e.preventDefault();
    const rec = records.find((r) => r.id === Number(targetRecordId)) || records[0];
    if (!rec || !testName.trim()) return;

    const hosp = hospitals.find((h) => h.id === rec.hospitalId);
    const v1 = parseFloat(param1Val) || 5.4;
    const min1 = parseFloat(param1Min) || 4.0;
    const max1 = parseFloat(param1Max) || 5.6;

    const v2 = parseFloat(param2Val) || 92;
    const min2 = parseFloat(param2Min) || 60;
    const max2 = parseFloat(param2Max) || 120;

    const metrics: LabMetricItem[] = [
      {
        parameter: param1Name || "Biomarker 1",
        value: v1,
        unit: param1Unit || "units",
        refMin: min1,
        refMax: max1,
        flag: v1 > max1 ? "HIGH" : v1 < min1 ? "LOW" : "NORMAL",
      },
      {
        parameter: param2Name || "Biomarker 2",
        value: v2,
        unit: param2Unit || "units",
        refMin: min2,
        refMax: max2,
        flag: v2 > max2 ? "HIGH" : v2 < min2 ? "LOW" : "NORMAL",
      },
    ];

    setIsPublishing(true);
    try {
      await onCreateLabResult({
        hospitalId: rec.hospitalId,
        patientRecordId: rec.id,
        globalMrn: rec.globalMrn,
        patientName: rec.patientName,
        testName: testName.trim(),
        category,
        orderedByDoctor:
          currentUser.role === "DOCTOR"
            ? currentUser.name
            : rec.attendingDoctorName,
        abnormalFlag,
        summaryInterpretation:
          summaryInterpretation.trim() ||
          "Diagnostic panel verified and released for remote patient viewing and mobile report download.",
        metrics,
        hospitalName: hosp?.name || "Hospital Laboratory",
      });
      setShowPublishModal(false);
      setTestName("");
      setSummaryInterpretation("");
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner highlighting Remote Patient Lab Access & Download */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold mb-2">
              <FlaskConical className="w-3.5 h-3.5" />
              REMOTE PATIENT LAB & DIAGNOSTIC REPORT PORTAL
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Verified Test Results & Instant Remote Report Downloads
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Patients who live far away from the hospital can view their
              quantitative laboratory biomarkers, read their doctor&apos;s
              interpretation, and download official signed reports directly from
              the app—saving long-distance travel back to the hospital.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {currentUser.role !== "PATIENT" && (
              <button
                onClick={() => setShowPublishModal(true)}
                className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs flex items-center gap-2 shadow-xs transition-all"
              >
                <Plus className="w-4 h-4" />
                Publish New Lab Result to Patient App
              </button>
            )}
          </div>
        </div>

        {/* Patient Filter Pills */}
        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 mr-1">
              Filter by Patient:
            </span>
            {currentUser.role !== "PATIENT" && (
              <button
                onClick={() => setSelectedMrn("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  effectiveMrnFilter === "ALL"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                All Patients ({labResults.length} Panels)
              </button>
            )}
            {uniquePlayers.map((p) => {
              const isSelected = effectiveMrnFilter === p.globalMrn;
              return (
                <button
                  key={p.globalMrn}
                  onClick={() => setSelectedMrn(p.globalMrn)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    isSelected
                      ? "bg-teal-700 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{p.patientName}</span>
                  <span className="font-mono-code text-[10px] opacity-80">
                    ({p.globalMrn})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lab Result Cards */}
      <div className="space-y-5">
        {visibleLabs.map((lab) => {
          const hosp = hospitals.find((h) => h.id === lab.hospitalId);
          const patientRec = records.find((r) => r.globalMrn === lab.globalMrn);

          return (
            <div
              key={lab.id}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5"
            >
              {/* Card Header */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className="px-2.5 py-0.5 rounded text-[11px] font-mono-code font-bold text-white"
                      style={{ backgroundColor: hosp?.accentColor || "#0F766E" }}
                    >
                      {hosp?.appName || "Hospital App"}
                    </span>
                    <span className="font-mono-code text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      {lab.testCode}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                        lab.abnormalFlag === "CRITICAL"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : lab.abnormalFlag === "BORDERLINE"
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      {lab.abnormalFlag === "NORMAL" ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {lab.abnormalFlag}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    {lab.testName}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                    <span>
                      Patient: <strong className="text-slate-900">{lab.patientName}</strong>{" "}
                      (<span className="font-mono-code">{lab.globalMrn}</span>)
                    </span>
                    <span className="inline-flex items-center gap-1 text-teal-800 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-teal-600" />
                      {patientRec?.homeLocation || "Remote Regional Residence"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      {hosp?.name} • Ordered by {lab.orderedByDoctor}
                    </span>
                  </div>
                </div>

                {/* Remote Download Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleDownloadReport(lab, "HTML")}
                    disabled={downloadingId === lab.id}
                    className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {downloadingId === lab.id
                      ? "Generating Report..."
                      : "Download Official Report (HTML/Print)"}
                  </button>
                  <button
                    onClick={() => handleDownloadReport(lab, "JSON")}
                    disabled={downloadingId === lab.id}
                    className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                    title="Download portable FHIR-compatible JSON diagnostic report"
                  >
                    <FileCode2 className="w-4 h-4 text-teal-700" />
                    FHIR JSON ({lab.remoteDownloadCount} downloads)
                  </button>
                </div>
              </div>

              {/* Quantitative Biomarker Reference Range Bars */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Quantitative Biomarker Breakdown & Reference Intervals
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {lab.metrics.map((metric, idx) => {
                    // Calculate position percentage along bar
                    const span = Math.max(
                      (metric.refMax - metric.refMin) * 1.6,
                      1
                    );
                    const pct = Math.min(
                      96,
                      Math.max(
                        6,
                        Math.round(((metric.value - metric.refMin * 0.7) / span) * 100)
                      )
                    );

                    return (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {metric.parameter}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-code text-sm font-bold text-slate-900">
                              {metric.value} {metric.unit}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                metric.flag === "NORMAL"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : metric.flag === "CRITICAL"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {metric.flag}
                            </span>
                          </div>
                        </div>

                        {/* Visual Range Bar */}
                        <div className="relative h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="absolute inset-y-0 bg-emerald-500/25 border-x border-emerald-500/50"
                            style={{ left: "18%", width: "55%" }}
                          />
                          <div
                            className={`absolute top-0 bottom-0 w-3 rounded-full shadow-xs ${
                              metric.flag === "NORMAL"
                                ? "bg-teal-600"
                                : metric.flag === "CRITICAL"
                                ? "bg-rose-600"
                                : "bg-amber-500"
                            }`}
                            style={{ left: `calc(${pct}% - 6px)` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-mono-code text-slate-500">
                          <span>
                            Normal Range: {metric.refMin} – {metric.refMax}{" "}
                            {metric.unit}
                          </span>
                          <span>Performed: {lab.performedAt}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Attending Doctor Interpretation for Remote Patient */}
              <div className="p-4 rounded-xl bg-teal-50/60 border border-teal-200 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-900">
                    Attending Physician Remote Guidance ({lab.orderedByDoctor})
                  </div>
                  <p className="text-sm text-slate-800 mt-1 leading-relaxed">
                    {lab.summaryInterpretation}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal for Doctor to Publish New Lab Result */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-teal-700" />
                <h3 className="text-lg font-bold text-slate-900">
                  Publish Verified Lab Result to Patient App
                </h3>
              </div>
              <button
                onClick={() => setShowPublishModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePublishLab} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Patient Chart *
                </label>
                <select
                  value={targetRecordId}
                  onChange={(e) => setTargetRecordId(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  {records.map((r) => {
                    const h = hospitals.find((hp) => hp.id === r.hospitalId);
                    return (
                      <option key={r.id} value={r.id}>
                        {r.patientName} ({r.globalMrn}) — {h?.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Diagnostic Test Panel Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    placeholder="e.g., Comprehensive Renal & Electrolyte Panel"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Overall Clinical Status Flag
                  </label>
                  <select
                    value={abnormalFlag}
                    onChange={(e) => setAbnormalFlag(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="NORMAL">NORMAL — Within Reference</option>
                    <option value="BORDERLINE">
                      BORDERLINE — Mild Deviation
                    </option>
                    <option value="CRITICAL">CRITICAL — Urgent Action</option>
                  </select>
                </div>
              </div>

              {/* Quantitative Biomarker Inputs */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-700">
                  Quantitative Biomarker Parameters
                </div>
                <div className="grid grid-cols-5 gap-2">
                  <input
                    type="text"
                    value={param1Name}
                    onChange={(e) => setParam1Name(e.target.value)}
                    placeholder="Biomarker 1"
                    className="col-span-2 h-9 px-2.5 rounded border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={param1Val}
                    onChange={(e) => setParam1Val(e.target.value)}
                    placeholder="Value"
                    className="h-9 px-2 rounded border border-slate-300 text-xs font-mono-code bg-white"
                  />
                  <input
                    type="text"
                    value={param1Unit}
                    onChange={(e) => setParam1Unit(e.target.value)}
                    placeholder="Unit"
                    className="h-9 px-2 rounded border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={`${param1Min}-${param1Max}`}
                    onChange={(e) => {
                      const [mn, mx] = e.target.value.split("-");
                      if (mn) setParam1Min(mn);
                      if (mx) setParam1Max(mx);
                    }}
                    placeholder="Min-Max"
                    className="h-9 px-2 rounded border border-slate-300 text-xs font-mono-code bg-white"
                  />
                </div>

                <div className="grid grid-cols-5 gap-2">
                  <input
                    type="text"
                    value={param2Name}
                    onChange={(e) => setParam2Name(e.target.value)}
                    placeholder="Biomarker 2"
                    className="col-span-2 h-9 px-2.5 rounded border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={param2Val}
                    onChange={(e) => setParam2Val(e.target.value)}
                    placeholder="Value"
                    className="h-9 px-2 rounded border border-slate-300 text-xs font-mono-code bg-white"
                  />
                  <input
                    type="text"
                    value={param2Unit}
                    onChange={(e) => setParam2Unit(e.target.value)}
                    placeholder="Unit"
                    className="h-9 px-2 rounded border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={`${param2Min}-${param2Max}`}
                    onChange={(e) => {
                      const [mn, mx] = e.target.value.split("-");
                      if (mn) setParam2Min(mn);
                      if (mx) setParam2Max(mx);
                    }}
                    placeholder="Min-Max"
                    className="h-9 px-2 rounded border border-slate-300 text-xs font-mono-code bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Physician Summary & Remote Patient Guidance *
                </label>
                <textarea
                  rows={3}
                  required
                  value={summaryInterpretation}
                  onChange={(e) => setSummaryInterpretation(e.target.value)}
                  placeholder="Explain the test result clearly for the remote patient so they know whether an in-person hospital visit is needed..."
                  className="w-full p-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPublishing}
                  className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  {isPublishing
                    ? "Publishing..."
                    : "Release Result to Patient App"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
