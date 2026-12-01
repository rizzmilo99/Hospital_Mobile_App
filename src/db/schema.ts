import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export interface CustomFieldDefinition {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "boolean";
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
  flag: "NORMAL" | "HIGH" | "LOW" | "CRITICAL";
}

export interface FieldMappingItem {
  sourceField: string;
  sourceValue: string;
  targetField: string;
  transformation: string;
}

export const hospitals = pgTable("hospitals", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  appName: text("app_name").notNull(),
  city: text("city").notNull(),
  specialtyFocus: text("specialty_focus").notNull(),
  accentColor: text("accent_color").notNull().default("#0F766E"),
  departments: jsonb("departments").$type<string[]>().notNull(),
  customFieldsSchema: jsonb("custom_fields_schema")
    .$type<CustomFieldDefinition[]>()
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(), // 'DOCTOR' | 'PATIENT' | 'ADMIN'
  title: text("title").notNull(),
  specialty: text("specialty").notNull(),
  hospitalId: integer("hospital_id"),
  clearanceLevel: integer("clearance_level").notNull().default(1), // 1 to 4
  badgeNumber: text("badge_number").notNull(),
  patientGlobalMrn: text("patient_global_mrn"),
  avatarColor: text("avatar_color").notNull().default("#0F766E"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const patientRecords = pgTable("patient_records", {
  id: serial("id").primaryKey(),
  hospitalId: integer("hospital_id").notNull(),
  globalMrn: text("global_mrn").notNull(),
  patientName: text("patient_name").notNull(),
  dateOfBirth: text("date_of_birth").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  bloodType: text("blood_type").notNull(),
  allergies: jsonb("allergies").$type<string[]>().notNull(),
  contactPhone: text("contact_phone").notNull(),
  homeLocation: text("home_location").notNull(),
  department: text("department").notNull(),
  attendingDoctorName: text("attending_doctor_name").notNull(),
  requiredClearance: integer("required_clearance").notNull().default(2), // 1 to 4
  clinicalStatus: text("clinical_status").notNull().default("STABLE"),
  primaryDiagnosis: text("primary_diagnosis").notNull(),
  clinicalSummary: text("clinical_summary").notNull(),
  vitals: jsonb("vitals").$type<VitalsData>().notNull(),
  customData: jsonb("custom_data")
    .$type<Record<string, string | number | boolean>>()
    .notNull(),
  transferredFromHospitalId: integer("transferred_from_hospital_id"),
  transferAuditHash: text("transfer_audit_hash"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const labResults = pgTable("lab_results", {
  id: serial("id").primaryKey(),
  hospitalId: integer("hospital_id").notNull(),
  patientRecordId: integer("patient_record_id").notNull(),
  globalMrn: text("global_mrn").notNull(),
  patientName: text("patient_name").notNull(),
  testCode: text("test_code").notNull(),
  testName: text("test_name").notNull(),
  category: text("category").notNull(),
  orderedByDoctor: text("ordered_by_doctor").notNull(),
  performedAt: text("performed_at").notNull(),
  status: text("status").notNull().default("FINAL_VERIFIED"),
  abnormalFlag: text("abnormal_flag").notNull().default("NORMAL"), // 'NORMAL' | 'BORDERLINE' | 'CRITICAL'
  summaryInterpretation: text("summary_interpretation").notNull(),
  metrics: jsonb("metrics").$type<LabMetricItem[]>().notNull(),
  remoteDownloadCount: integer("remote_download_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const doctorConsultations = pgTable("doctor_consultations", {
  id: serial("id").primaryKey(),
  patientRecordId: integer("patient_record_id").notNull(),
  globalMrn: text("global_mrn").notNull(),
  hospitalId: integer("hospital_id").notNull(),
  authorDoctorName: text("author_doctor_name").notNull(),
  authorSpecialty: text("author_specialty").notNull(),
  authorHospitalName: text("author_hospital_name").notNull(),
  consultationType: text("consultation_type").notNull(), // 'JOINT_REVIEW' | 'SECOND_OPINION' | 'MEDICATION_ADJUSTMENT' | 'DIAGNOSTIC_SUGGESTION'
  urgency: text("urgency").notNull().default("ROUTINE"), // 'ROUTINE' | 'PRIORITY' | 'URGENT'
  suggestionText: text("suggestion_text").notNull(),
  recommendedAction: text("recommended_action").notNull(),
  isAppliedToRecord: boolean("is_applied_to_record").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transferRequests = pgTable("transfer_requests", {
  id: serial("id").primaryKey(),
  globalMrn: text("global_mrn").notNull(),
  patientName: text("patient_name").notNull(),
  sourceHospitalId: integer("source_hospital_id").notNull(),
  sourceHospitalName: text("source_hospital_name").notNull(),
  destinationHospitalId: integer("destination_hospital_id").notNull(),
  destinationHospitalName: text("destination_hospital_name").notNull(),
  requestingDoctorName: text("requesting_doctor_name").notNull(),
  clinicalReason: text("clinical_reason").notNull(),
  includeLabResults: boolean("include_lab_results").notNull().default(true),
  status: text("status").notNull().default("PENDING_PATIENT_APPROVAL"), // 'PENDING_PATIENT_APPROVAL' | 'APPROVED_AND_IMPORTED' | 'DECLINED_BY_PATIENT'
  fieldMappingPreview: jsonb("field_mapping_preview")
    .$type<FieldMappingItem[]>()
    .notNull(),
  consentSignature: text("consent_signature"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const accessAuditLogs = pgTable("access_audit_logs", {
  id: serial("id").primaryKey(),
  actorName: text("actor_name").notNull(),
  actorRole: text("actor_role").notNull(),
  hospitalName: text("hospital_name").notNull(),
  action: text("action").notNull(),
  targetMrn: text("target_mrn").notNull(),
  clearanceUsed: integer("clearance_used").notNull(),
  status: text("status").notNull(), // 'GRANTED' | 'RESTRICTED_BLOCKED' | 'EMERGENCY_OVERRIDE' | 'PATIENT_CONSENT'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
