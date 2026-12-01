"use client";

import React, { useState } from "react";
import type {
  Hospital,
  CustomFieldDefinition,
  UserAccount,
} from "@/types/clinical";
import {
  Database,
  Plus,
  Trash2,
  Building2,
  Smartphone,
  Shield,
  Layers,
  CheckCircle2,
  Sparkles,
  Settings2,
} from "lucide-react";

interface HospitalSchemaArchitectProps {
  hospitals: Hospital[];
  activeHospital: Hospital;
  currentUser: UserAccount;
  onSelectHospital: (hospitalId: number) => void;
  onUpdateHospitalSchema: (
    hospitalId: number,
    departments: string[],
    customFieldsSchema: CustomFieldDefinition[]
  ) => Promise<void>;
  onCreateHospital: (payload: {
    code: string;
    name: string;
    appName: string;
    city: string;
    specialtyFocus: string;
    accentColor: string;
    departments: string[];
    customFieldsSchema: CustomFieldDefinition[];
  }) => Promise<void>;
}

export default function HospitalSchemaArchitect({
  hospitals,
  activeHospital,
  currentUser,
  onSelectHospital,
  onUpdateHospitalSchema,
  onCreateHospital,
}: HospitalSchemaArchitectProps) {
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldKey, setNewFieldKey] = useState("");
  const [newFieldType, setNewFieldType] = useState<
    "text" | "number" | "select" | "boolean"
  >("text");
  const [newFieldUnit, setNewFieldUnit] = useState("");
  const [newFieldCategory, setNewFieldCategory] = useState(
    "Specialty Telemetry"
  );
  const [newFieldMinClearance, setNewFieldMinClearance] = useState(2);
  const [newFieldOptions, setNewFieldOptions] = useState("");
  const [newDeptName, setNewDeptName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Create New Hospital Modal State
  const [showNewHospitalModal, setShowNewHospitalModal] = useState(false);
  const [hospName, setHospName] = useState("");
  const [hospCode, setHospCode] = useState("");
  const [hospAppName, setHospAppName] = useState("");
  const [hospCity, setHospCity] = useState("");
  const [hospSpecialty, setHospSpecialty] = useState("");
  const [hospColor, setHospColor] = useState("#0F766E");
  const [hospDepts, setHospDepts] = useState(
    "Oncology Center, Precision Surgery, Tele-Diagnostics"
  );

  const handleAddField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFieldLabel.trim()) return;

    const generatedKey =
      newFieldKey.trim() ||
      newFieldLabel
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
        .replace(/[^a-zA-Z0-9]/g, "");

    const fieldDef: CustomFieldDefinition = {
      key: generatedKey,
      label: newFieldLabel.trim(),
      type: newFieldType,
      unit: newFieldUnit.trim() || undefined,
      category: newFieldCategory.trim() || "Clinical Metric",
      required: false,
      minClearance: Number(newFieldMinClearance),
      options:
        newFieldType === "select"
          ? newFieldOptions
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
    };

    setIsSaving(true);
    try {
      await onUpdateHospitalSchema(
        activeHospital.id,
        activeHospital.departments,
        [...activeHospital.customFieldsSchema, fieldDef]
      );
      setNewFieldLabel("");
      setNewFieldKey("");
      setNewFieldUnit("");
      setNewFieldOptions("");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveField = async (keyToRemove: string) => {
    setIsSaving(true);
    try {
      const updated = activeHospital.customFieldsSchema.filter(
        (f) => f.key !== keyToRemove
      );
      await onUpdateHospitalSchema(
        activeHospital.id,
        activeHospital.departments,
        updated
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setIsSaving(true);
    try {
      await onUpdateHospitalSchema(
        activeHospital.id,
        [...activeHospital.departments, newDeptName.trim()],
        activeHospital.customFieldsSchema
      );
      setNewDeptName("");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateNewHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hospName.trim() || !hospCode.trim()) return;
    setIsSaving(true);
    try {
      await onCreateHospital({
        code: hospCode.trim().toUpperCase(),
        name: hospName.trim(),
        appName: hospAppName.trim() || `${hospName.trim()} Mobile App`,
        city: hospCity.trim() || "Chicago, IL",
        specialtyFocus:
          hospSpecialty.trim() || "Multispecialty Clinical Care & Diagnostics",
        accentColor: hospColor,
        departments: hospDepts
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean),
        customFieldsSchema: [
          {
            key: "specialtyAcuityIndex",
            label: "Specialty Acuity Index",
            type: "number",
            unit: "pts",
            category: "Core Assessment",
            required: true,
            minClearance: 1,
          },
          {
            key: "attendingCareProtocol",
            label: "Hospital-Specific Care Protocol",
            type: "select",
            category: "Care Pathway",
            required: true,
            minClearance: 2,
            options: [
              "Standard Pathway",
              "Enhanced Remote Telemetry",
              "Intensive Specialist Review",
            ],
          },
        ],
      });
      setShowNewHospitalModal(false);
      setHospName("");
      setHospCode("");
      setHospAppName("");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner explaining Multi-Hospital Custom Structures */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold mb-2">
              <Database className="w-3.5 h-3.5" />
              CUSTOM HOSPITAL DATABASE & APP SCHEMA ENGINE
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Hospital-Specific Record Structures & Mobile App Configurations
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Each hospital operates its own branded mobile app and defines its
              own clinical database schema. Add custom specialty fields,
              configure clearance thresholds per field, or provision a new
              hospital node on the interoperable network.
            </p>
          </div>
          <button
            onClick={() => setShowNewHospitalModal(true)}
            className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm flex items-center gap-2 shadow-xs transition-all shrink-0 self-start lg:self-center"
          >
            <Plus className="w-4 h-4" />
            Provision New Hospital & App
          </button>
        </div>

        {/* Hospital Selector Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {hospitals.map((hosp) => {
            const isActive = hosp.id === activeHospital.id;
            return (
              <button
                key={hosp.id}
                onClick={() => onSelectHospital(hosp.id)}
                className={`text-left p-4 rounded-xl border transition-all ${
                  isActive
                    ? "border-teal-600 bg-teal-50/40 ring-2 ring-teal-600/15"
                    : "border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className="px-2.5 py-0.5 rounded-md text-[11px] font-mono-code font-bold text-white"
                    style={{ backgroundColor: hosp.accentColor }}
                  >
                    {hosp.code}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <Smartphone className="w-3.5 h-3.5 text-teal-700" />
                    {hosp.appName}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {hosp.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {hosp.city} • {hosp.specialtyFocus}
                </p>
                <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-slate-200/80 text-xs font-medium text-slate-700">
                  <span>{hosp.departments.length} Departments</span>
                  <span>•</span>
                  <span className="text-teal-700 font-semibold">
                    {hosp.customFieldsSchema.length} Custom DB Fields
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Hospital Custom Schema Inspector & Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Custom Fields Table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-teal-700" />
                {activeHospital.name} — Custom Record Fields
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                These structured fields are dynamically rendered in the{" "}
                <strong>{activeHospital.appName}</strong> patient chart and
                mapped during inter-hospital transfers.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono-code text-xs font-semibold">
              {activeHospital.customFieldsSchema.length} Fields
            </span>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {activeHospital.customFieldsSchema.map((field) => (
              <div
                key={field.key}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">
                      {field.label}
                    </span>
                    <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                      {field.key}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 font-semibold border border-teal-200 uppercase">
                      {field.type}
                      {field.unit ? ` (${field.unit})` : ""}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${
                        field.minClearance >= 4
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      <Shield className="w-3 h-3" />
                      Min Clearance L{field.minClearance}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Category: <strong>{field.category}</strong>
                    {field.options && field.options.length > 0
                      ? ` • Options: ${field.options.join(", ")}`
                      : ""}
                  </p>
                </div>
                <button
                  onClick={() => handleRemoveField(field.key)}
                  disabled={isSaving}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors self-start sm:self-center"
                  title="Remove custom field from hospital schema"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Departments Management */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-teal-700" />
              Configured Hospital Departments ({activeHospital.departments.length})
            </h4>
            <div className="flex flex-wrap gap-2 mb-4">
              {activeHospital.departments.map((dept) => (
                <span
                  key={dept}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                  {dept}
                </span>
              ))}
            </div>
            <form onSubmit={handleAddDepartment} className="flex gap-2">
              <input
                type="text"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                placeholder="Add new clinical department (e.g., Pediatric Cardiology)..."
                className="flex-1 h-10 px-3.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
              <button
                type="submit"
                disabled={isSaving || !newDeptName.trim()}
                className="px-4 h-10 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
              >
                Add Department
              </button>
            </form>
          </div>
        </div>

        {/* Right 5 Cols: Add Custom Schema Field Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center gap-2 pb-4 border-b border-slate-200">
            <Sparkles className="w-4 h-4 text-teal-700" />
            <h3 className="text-base font-bold text-slate-900">
              Add Custom Field to {activeHospital.code} Database
            </h3>
          </div>

          <form onSubmit={handleAddField} className="space-y-4 mt-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Field Label (Clinical Name) *
              </label>
              <input
                type="text"
                required
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                placeholder="e.g., Pulmonary Artery Systolic Pressure"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Database Key (Optional)
                </label>
                <input
                  type="text"
                  value={newFieldKey}
                  onChange={(e) => setNewFieldKey(e.target.value)}
                  placeholder="auto-generatedCamelCase"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono-code focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Data Type
                </label>
                <select
                  value={newFieldType}
                  onChange={(e) =>
                    setNewFieldType(
                      e.target.value as "text" | "number" | "select" | "boolean"
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                >
                  <option value="text">Text / Clinical Note</option>
                  <option value="number">Quantitative Number</option>
                  <option value="select">Dropdown Selection</option>
                  <option value="boolean">Yes / No Protocol Flag</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Measurement Unit (Optional)
                </label>
                <input
                  type="text"
                  value={newFieldUnit}
                  onChange={(e) => setNewFieldUnit(e.target.value)}
                  placeholder="e.g., mmHg, %, mL/min"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Required Clearance Level
                </label>
                <select
                  value={newFieldMinClearance}
                  onChange={(e) =>
                    setNewFieldMinClearance(Number(e.target.value))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                >
                  <option value={1}>Level 1 (General / Patient Viewable)</option>
                  <option value={2}>Level 2 (Resident / Nurse Cleared)</option>
                  <option value={3}>Level 3 (Attending Specialist)</option>
                  <option value={4}>Level 4 (Restricted Genomic/Psych)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Schema Section / Category
              </label>
              <input
                type="text"
                value={newFieldCategory}
                onChange={(e) => setNewFieldCategory(e.target.value)}
                placeholder="e.g., Hemodynamics, Genomics, Triage"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>

            {newFieldType === "select" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dropdown Options (Comma-separated)
                </label>
                <input
                  type="text"
                  value={newFieldOptions}
                  onChange={(e) => setNewFieldOptions(e.target.value)}
                  placeholder="Low Risk, Moderate Risk, High Priority"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="w-full h-11 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs transition-all"
            >
              <Plus className="w-4 h-4" />
              {isSaving
                ? "Updating Hospital Database Schema..."
                : `Add Field to ${activeHospital.code} Schema`}
            </button>
          </form>
        </div>
      </div>

      {/* Modal to Provision a New Hospital Node */}
      {showNewHospitalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-teal-700" />
                <h3 className="text-lg font-bold text-slate-900">
                  Provision New Hospital & Custom Mobile App
                </h3>
              </div>
              <button
                onClick={() => setShowNewHospitalModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateNewHospital} className="space-y-4 mt-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Official Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={hospName}
                    onChange={(e) => setHospName(e.target.value)}
                    placeholder="e.g., Johns Hopkins Bayview Center"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Node Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={hospCode}
                    onChange={(e) => setHospCode(e.target.value)}
                    placeholder="JHB-MED-04"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs font-mono-code uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Custom Mobile App Name
                  </label>
                  <input
                    type="text"
                    value={hospAppName}
                    onChange={(e) => setHospAppName(e.target.value)}
                    placeholder="e.g., Bayview CareConnect App"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City & State
                  </label>
                  <input
                    type="text"
                    value={hospCity}
                    onChange={(e) => setHospCity(e.target.value)}
                    placeholder="Baltimore, MD"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clinical Specialty Focus
                  </label>
                  <input
                    type="text"
                    value={hospSpecialty}
                    onChange={(e) => setHospSpecialty(e.target.value)}
                    placeholder="Pulmonology, Oncology & Critical Care"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    App Brand Color
                  </label>
                  <input
                    type="color"
                    value={hospColor}
                    onChange={(e) => setHospColor(e.target.value)}
                    className="w-full h-10 p-1 rounded-lg border border-slate-300 bg-white cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Departments (Comma-separated)
                </label>
                <input
                  type="text"
                  value={hospDepts}
                  onChange={(e) => setHospDepts(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewHospitalModal(false)}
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
                    ? "Provisioning..."
                    : "Create Hospital Database & App"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
