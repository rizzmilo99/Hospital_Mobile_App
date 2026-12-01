import type {
  CustomFieldDefinition,
  VitalsData,
  LabMetricItem,
  FieldMappingItem,
} from "@/db/schema";

export type {
  CustomFieldDefinition,
  VitalsData,
  LabMetricItem,
  FieldMappingItem,
};

export interface Hospital {
  id: number;
  code: string;
  name: string;
  appName: string;
  city: string;
  specialtyFocus: string;
  accentColor: string;
  departments: string[];
  customFieldsSchema: CustomFieldDefinition[];
  createdAt: string;
}

export interface UserAccount {
  id: number;
  name: string;
  email: string;
  role: "DOCTOR" | "PATIENT" | "ADMIN";
  title: string;
  specialty: string;
  hospitalId: number | null;
  clearanceLevel: number;
  badgeNumber: string;
  patientGlobalMrn: string | null;
  avatarColor: string;
  createdAt: string;
}

export interface PatientRecord {
  id: number;
  hospitalId: number;
  globalMrn: string;
  patientName: string;
  dateOfBirth: string;
  age: number;
  gender: string;
  bloodType: string;
  allergies: string[];
  contactPhone: string;
  homeLocation: string;
  department: string;
  attendingDoctorName: string;
  requiredClearance: number;
  clinicalStatus: string;
  primaryDiagnosis: string;
  clinicalSummary: string;
  vitals: VitalsData;
  customData: Record<string, string | number | boolean>;
  transferredFromHospitalId: number | null;
  transferAuditHash: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface LabResult {
  id: number;
  hospitalId: number;
  patientRecordId: number;
  globalMrn: string;
  patientName: string;
  testCode: string;
  testName: string;
  category: string;
  orderedByDoctor: string;
  performedAt: string;
  status: string;
  abnormalFlag: "NORMAL" | "BORDERLINE" | "CRITICAL" | string;
  summaryInterpretation: string;
  metrics: LabMetricItem[];
  remoteDownloadCount: number;
  createdAt: string;
}

export interface DoctorConsultation {
  id: number;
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
  isAppliedToRecord: boolean;
  createdAt: string;
}

export interface TransferRequest {
  id: number;
  globalMrn: string;
  patientName: string;
  sourceHospitalId: number;
  sourceHospitalName: string;
  destinationHospitalId: number;
  destinationHospitalName: string;
  requestingDoctorName: string;
  clinicalReason: string;
  includeLabResults: boolean;
  status:
    | "PENDING_PATIENT_APPROVAL"
    | "APPROVED_AND_IMPORTED"
    | "DECLINED_BY_PATIENT"
    | string;
  fieldMappingPreview: FieldMappingItem[];
  consentSignature: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface AccessAuditLog {
  id: number;
  actorName: string;
  actorRole: string;
  hospitalName: string;
  action: string;
  targetMrn: string;
  clearanceUsed: number;
  status: string;
  createdAt: string;
}

export interface ClinicalNetworkState {
  hospitals: Hospital[];
  users: UserAccount[];
  patientRecords: PatientRecord[];
  labResults: LabResult[];
  doctorConsultations: DoctorConsultation[];
  transferRequests: TransferRequest[];
  accessAuditLogs: AccessAuditLog[];
}
