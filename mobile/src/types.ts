export type FieldType = "text" | "number" | "select" | "boolean";

export interface CustomFieldDefinition {
  key: string;
  label: string;
  type: FieldType;
  unit?: string;
  category: string;
  required: boolean;
  minClearance: number;
  options?: string[];
}

export interface VitalsData {
  bp: string;
  hr: number;
  spo2: number;
  temp: string;
  respRate: number;
}

export interface LabMetricItem {
  parameter: string;
  value: number;
  unit: string;
  refMin: number;
  refMax: number;
  flag: "NORMAL" | "HIGH" | "LOW" | "CRITICAL" | string;
}

export interface FieldMappingItem {
  sourceField: string;
  sourceValue: string;
  targetField: string;
  transformation: string;
}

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
  createdAt?: string;
}

export type UserRole = "DOCTOR" | "PATIENT" | "ADMIN";

export interface UserAccount {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  specialty: string;
  hospitalId: number | null;
  clearanceLevel: number;
  badgeNumber: string;
  patientGlobalMrn: string | null;
  avatarColor: string;
  createdAt?: string;
}

export type CustomData = Record<string, string | number | boolean>;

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
  customData: CustomData;
  transferredFromHospitalId: number | null;
  transferAuditHash: string | null;
  updatedAt?: string;
  createdAt?: string;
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
  createdAt?: string;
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
  createdAt?: string;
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
  createdAt?: string;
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
  createdAt?: string;
}

export interface NetworkState {
  hospitals: Hospital[];
  users: UserAccount[];
  patientRecords: PatientRecord[];
  labResults: LabResult[];
  doctorConsultations: DoctorConsultation[];
  transferRequests: TransferRequest[];
  accessAuditLogs: AccessAuditLog[];
}

export interface NewRecordInput {
  hospitalId: number;
  patientName: string;
  globalMrn: string;
  age: number;
  gender: string;
  bloodType: string;
  allergies: string;
  homeLocation: string;
  department: string;
  requiredClearance: number;
  clinicalStatus: string;
  primaryDiagnosis: string;
  clinicalSummary: string;
  vitals: VitalsData;
  customData: CustomData;
}

export interface RecordUpdateInput {
  department?: string;
  requiredClearance?: number;
  clinicalStatus?: string;
  primaryDiagnosis?: string;
  clinicalSummary?: string;
  vitals?: VitalsData;
  customData?: CustomData;
}

export interface NewLabInput {
  hospitalId: number;
  patientRecordId: number;
  globalMrn: string;
  patientName: string;
  testName: string;
  category: string;
  abnormalFlag: string;
  summaryInterpretation: string;
  metrics: LabMetricItem[];
}

export interface NewConsultationInput {
  patientRecordId: number;
  globalMrn: string;
  hospitalId: number;
  consultationType: string;
  urgency: string;
  suggestionText: string;
  recommendedAction: string;
}

export interface NewTransferInput {
  globalMrn: string;
  sourceHospitalId: number;
  destinationHospitalId: number;
  clinicalReason: string;
  includeLabResults: boolean;
}
