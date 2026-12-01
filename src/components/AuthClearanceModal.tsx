"use client";

import React, { useState } from "react";
import type { UserAccount, Hospital } from "@/types/clinical";
import {
  ShieldCheck,
  UserCheck,
  Lock,
  Stethoscope,
  User,
  Building2,
  KeyRound,
  X,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

interface AuthClearanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: UserAccount[];
  hospitals: Hospital[];
  currentUser: UserAccount;
  onSelectUser: (user: UserAccount) => void;
  onUpdateClearance: (userId: number, newClearance: number) => Promise<void>;
}

export default function AuthClearanceModal({
  isOpen,
  onClose,
  users,
  hospitals,
  currentUser,
  onSelectUser,
  onUpdateClearance,
}: AuthClearanceModalProps) {
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [filterRole, setFilterRole] = useState<"ALL" | "DOCTOR" | "PATIENT" | "ADMIN">("ALL");

  if (!isOpen) return null;

  const filteredUsers = users.filter((u) =>
    filterRole === "ALL" ? true : u.role === filterRole
  );

  const getHospitalName = (hospitalId: number | null) => {
    if (!hospitalId) return "Multi-Hospital Network";
    return (
      hospitals.find((h) => h.id === hospitalId)?.name || "Hospital Node"
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                Hospital Identity & Clearance Authentication Center
              </h2>
              <p className="text-xs text-slate-300">
                Switch active clinician or patient sessions to test hospital-scoped clearance gates, remote lab downloads, and patient transfer approvals.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(["ALL", "DOCTOR", "PATIENT", "ADMIN"] as const).map((role) => (
              <button
                key={role}
                onClick={() => setFilterRole(role)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterRole === role
                    ? "bg-teal-700 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {role === "ALL"
                  ? "All Identities"
                  : role === "DOCTOR"
                  ? "Doctors & Fellows"
                  : role === "PATIENT"
                  ? "Patients (Remote App)"
                  : "Schema Admins"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <KeyRound className="w-3.5 h-3.5 text-teal-700" />
            <span>
              Active Session:{" "}
              <strong className="text-slate-900">{currentUser.name}</strong>{" "}
              (Level {currentUser.clearanceLevel})
            </span>
          </div>
        </div>

        {/* Identity List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {filteredUsers.map((user) => {
            const isSelected = user.id === currentUser.id;
            const hospName = getHospitalName(user.hospitalId);

            return (
              <div
                key={user.id}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isSelected
                    ? "border-teal-600 bg-teal-50/50 ring-2 ring-teal-600/20"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-xs"
                    style={{ backgroundColor: user.avatarColor }}
                  >
                    {user.role === "DOCTOR" ? (
                      <Stethoscope className="w-5 h-5" />
                    ) : user.role === "PATIENT" ? (
                      <User className="w-5 h-5" />
                    ) : (
                      <Building2 className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {user.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          user.role === "DOCTOR"
                            ? "bg-teal-100 text-teal-800"
                            : user.role === "PATIENT"
                            ? "bg-sky-100 text-sky-800"
                            : "bg-slate-200 text-slate-800"
                        }`}
                      >
                        {user.role}
                      </span>
                      <span className="font-mono-code text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {user.badgeNumber}
                      </span>
                      {user.patientGlobalMrn && (
                        <span className="font-mono-code text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                          {user.patientGlobalMrn}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {user.title} • {user.specialty}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                      <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                        <Building2 className="w-3.5 h-3.5 text-teal-700" />
                        {hospName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-teal-800 bg-teal-100/80 px-2 py-0.5 rounded-md">
                        <Lock className="w-3 h-3" />
                        Clearance Level {user.clearanceLevel} / 4
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <button
                    onClick={() => {
                      onSelectUser(user);
                      onClose();
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      isSelected
                        ? "bg-teal-700 text-white"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Active Session
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-4 h-4" />
                        Switch to Identity
                      </>
                    )}
                  </button>

                  {user.role === "DOCTOR" && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <span>Clearance:</span>
                      {[1, 2, 3, 4].map((lvl) => (
                        <button
                          key={lvl}
                          disabled={updatingId === user.id}
                          onClick={async () => {
                            setUpdatingId(user.id);
                            await onUpdateClearance(user.id, lvl);
                            setUpdatingId(null);
                          }}
                          className={`w-6 h-6 rounded font-mono-code font-bold transition-colors ${
                            user.clearanceLevel === lvl
                              ? "bg-teal-700 text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                          title={`Set ${user.name}'s hospital clearance to Level ${lvl}`}
                        >
                          L{lvl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer note explaining Clearance Rules */}
        <div className="px-6 py-3.5 bg-amber-50 border-t border-amber-200 flex items-center justify-between gap-4 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Clearance Enforcement Tip:</strong> Switch to{" "}
              <strong>Dr. Julian Brooks (Level 2)</strong> to see how Level 3–4
              restricted genomic/psychiatric records are locked, or switch to{" "}
              <strong>Amara Okafor (Patient)</strong> to approve hospital record
              transfers and download remote lab reports.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
