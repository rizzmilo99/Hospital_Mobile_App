import { db } from "./index";
import {
  hospitals,
  users,
  patientRecords,
  labResults,
  doctorConsultations,
  transferRequests,
  accessAuditLogs,
} from "./schema";
import { count } from "drizzle-orm";

let isSeeding = false;

export async function ensureSeeded() {
  if (isSeeding) return;
  try {
    const existingHospitals = await db
      .select({ value: count() })
      .from(hospitals);
    if ((existingHospitals[0]?.value ?? 0) > 0) {
      return;
    }

    isSeeding = true;

    // 1. Seed 3 Hospitals with distinct custom schemas and app structures
    const insertedHospitals = await db
      .insert(hospitals)
      .values([
        {
          code: "ST-JUDE-01",
          name: "St. Jude Metropolitan Medical Center",
          appName: "St. Jude CarePulse Mobile",
          city: "Boston, MA",
          specialtyFocus: "Cardiology, Genomics & Complex Internal Medicine",
          accentColor: "#0F766E",
          departments: [
            "Cardiovascular Institute",
            "Oncology & Precision Genomics",
            "Internal Medicine",
            "Executive Diagnostic Unit",
          ],
          customFieldsSchema: [
            {
              key: "ejectionFraction",
              label: "LV Ejection Fraction (LVEF)",
              type: "number",
              unit: "%",
              category: "Cardiology Metrics",
              required: true,
              minClearance: 2,
            },
            {
              key: "nyhaClass",
              label: "NYHA Functional Classification",
              type: "select",
              category: "Cardiology Metrics",
              required: true,
              minClearance: 1,
              options: ["Class I", "Class II", "Class III", "Class IV"],
            },
            {
              key: "telemonitoringDeviceId",
              label: "Remote Telemetry Implant ID",
              type: "text",
              category: "Connected Devices",
              required: false,
              minClearance: 2,
            },
            {
              key: "anticoagulationProtocol",
              label: "Active Anticoagulation Regimen",
              type: "boolean",
              category: "Pharmacology",
              required: true,
              minClearance: 1,
            },
            {
              key: "genomicRiskMarker",
              label: "Restricted Genomic / Pharmacogenetic Profile",
              type: "text",
              category: "Restricted Genomics",
              required: false,
              minClearance: 4,
            },
          ],
        },
        {
          code: "MERCY-GEN-02",
          name: "Mercy General Regional Hospital",
          appName: "MercyHealth Direct App",
          city: "Hartford, CT",
          specialtyFocus: "Regional Acute Care, Nephrology & Surgical Triage",
          accentColor: "#0284C7",
          departments: [
            "Acute Care & Trauma",
            "Renal & Metabolic Unit",
            "Perioperative Surgery",
            "Outpatient Tele-Clinic",
          ],
          customFieldsSchema: [
            {
              key: "triageAcuityScore",
              label: "ESI Acute Triage Score (1-5)",
              type: "number",
              unit: "pts",
              category: "Acute Triage",
              required: true,
              minClearance: 1,
            },
            {
              key: "renalGfrEstimate",
              label: "Baseline eGFR Renal Function",
              type: "number",
              unit: "mL/min/1.73m²",
              category: "Nephrology",
              required: true,
              minClearance: 2,
            },
            {
              key: "surgicalClearanceStatus",
              label: "Perioperative Surgical Clearance",
              type: "select",
              category: "Surgical Readiness",
              required: true,
              minClearance: 2,
              options: [
                "Cleared - Low Risk",
                "Conditional - Cardiology Review",
                "Hold - Lab Stabilization Needed",
              ],
            },
            {
              key: "attendingWardWing",
              label: "Regional Ward & Telemetry Bay",
              type: "text",
              category: "Facility Logistics",
              required: false,
              minClearance: 1,
            },
            {
              key: "infectiousIsolationFlag",
              label: "Enhanced Isolation Protocol",
              type: "boolean",
              category: "Infection Control",
              required: false,
              minClearance: 2,
            },
          ],
        },
        {
          code: "PACIFIC-MED-03",
          name: "Pacific Neuro & Vascular Institute",
          appName: "Pacific NeuroLink App",
          city: "Providence, RI",
          specialtyFocus: "Neurology, Cerebrovascular & Diagnostic Imaging",
          accentColor: "#4F46E5",
          departments: [
            "Cerebrovascular & Stroke Unit",
            "Neuro-Diagnostic Imaging",
            "Autonomic & Peripheral Neurology",
            "Neuro-Rehabilitation",
          ],
          customFieldsSchema: [
            {
              key: "nihStrokeScale",
              label: "NIH Stroke Scale (NIHSS)",
              type: "number",
              unit: "score",
              category: "Neurological Exam",
              required: true,
              minClearance: 2,
            },
            {
              key: "mriT3Findings",
              label: "3T High-Res Neurovascular MRI Summary",
              type: "text",
              category: "Imaging Structure",
              required: true,
              minClearance: 2,
            },
            {
              key: "rehabMobilityTier",
              label: "Functional Mobility Tier",
              type: "select",
              category: "Rehabilitation",
              required: true,
              minClearance: 1,
              options: [
                "Independent Ambulation",
                "Assisted Gait Supervision",
                "Bedside Neuro-PT Only",
              ],
            },
            {
              key: "neuropsychConfidentialNotes",
              label: "Protected Neuropsychiatric Evaluation",
              type: "text",
              category: "Restricted Behavioral Health",
              required: false,
              minClearance: 4,
            },
          ],
        },
      ])
      .returning();

    const stJude = insertedHospitals[0];
    const mercyGen = insertedHospitals[1];
    const pacificNeuro = insertedHospitals[2];

    // 2. Seed Users (Doctors with different clearances, Patients, Admin)
    await db.insert(users).values([
      {
        name: "Dr. Elena Vance, MD, FACC",
        email: "elena.vance@stjude-metro.org",
        role: "DOCTOR",
        title: "Chief of Cardiology",
        specialty: "Interventional Cardiology & Genomics",
        hospitalId: stJude.id,
        clearanceLevel: 4,
        badgeNumber: "MD-99412-SJ",
        avatarColor: "#0F766E",
      },
      {
        name: "Dr. Marcus Thorne, MD",
        email: "marcus.thorne@mercyregional.org",
        role: "DOCTOR",
        title: "Senior Attending Physician",
        specialty: "Acute Internal Medicine & Nephrology",
        hospitalId: mercyGen.id,
        clearanceLevel: 3,
        badgeNumber: "MD-78201-MG",
        avatarColor: "#0284C7",
      },
      {
        name: "Dr. Priya Nair, MD, PhD",
        email: "priya.nair@pacificneuro.org",
        role: "DOCTOR",
        title: "Director of Neurovascular Care",
        specialty: "Vascular Neurology & Neuroimaging",
        hospitalId: pacificNeuro.id,
        clearanceLevel: 4,
        badgeNumber: "MD-55109-PN",
        avatarColor: "#4F46E5",
      },
      {
        name: "Dr. Julian Brooks, MD",
        email: "julian.brooks@stjude-metro.org",
        role: "DOCTOR",
        title: "Junior Clinical Fellow",
        specialty: "General Internal Medicine",
        hospitalId: stJude.id,
        clearanceLevel: 2,
        badgeNumber: "FEL-20418-SJ",
        avatarColor: "#D97706",
      },
      {
        name: "Amara Okafor",
        email: "amara.okafor@patient-portal.io",
        role: "PATIENT",
        title: "Verified Patient Account",
        specialty: "Patient Self-Service & Consent Holder",
        hospitalId: stJude.id,
        clearanceLevel: 1,
        badgeNumber: "PT-884920",
        patientGlobalMrn: "MRN-884920",
        avatarColor: "#0D9488",
      },
      {
        name: "David Chen",
        email: "david.chen@patient-portal.io",
        role: "PATIENT",
        title: "Verified Patient Account",
        specialty: "Patient Self-Service & Consent Holder",
        hospitalId: stJude.id,
        clearanceLevel: 1,
        badgeNumber: "PT-773104",
        patientGlobalMrn: "MRN-773104",
        avatarColor: "#2563EB",
      },
      {
        name: "Sarah Jenkins, CISSP, MHA",
        email: "sarah.jenkins@medledger-network.org",
        role: "ADMIN",
        title: "Chief Clinical Information Architect",
        specialty: "Multi-Hospital Database & Clearance Governance",
        hospitalId: stJude.id,
        clearanceLevel: 4,
        badgeNumber: "ADM-00104-NET",
        avatarColor: "#334155",
      },
    ]);

    // 3. Seed Patient Records across Hospitals
    const insertedRecords = await db
      .insert(patientRecords)
      .values([
        {
          hospitalId: stJude.id,
          globalMrn: "MRN-884920",
          patientName: "Amara Okafor",
          dateOfBirth: "1986-04-14",
          age: 39,
          gender: "Female",
          bloodType: "O+",
          allergies: ["Penicillin", "Iodinated Contrast Dye"],
          contactPhone: "+1 (617) 555-0194",
          homeLocation: "Oakridge Valley (145 miles from St. Jude)",
          department: "Cardiovascular Institute",
          attendingDoctorName: "Dr. Elena Vance, MD, FACC",
          requiredClearance: 2,
          clinicalStatus: "MONITORING",
          primaryDiagnosis:
            "Paroxysmal Atrial Fibrillation & Mild Non-Ischemic Cardiomyopathy",
          clinicalSummary:
            "39yo female managed via remote telemetry implant and oral anticoagulation. Lives 145 miles from Boston; relies on mobile app for remote biomarker review. Recently relocated closer to Hartford and requested continuity-of-care record link with Mercy General Regional.",
          vitals: {
            bp: "126/78 mmHg",
            hr: 74,
            spo2: 98,
            temp: "36.7 °C",
            respRate: 15,
          },
          customData: {
            ejectionFraction: 52,
            nyhaClass: "Class II",
            telemonitoringDeviceId: "LINQ-II-8849-BOS",
            anticoagulationProtocol: true,
            genomicRiskMarker:
              "CYP2C9 *1/*1 normal metabolizer; KCNQ1 benign polymorphism verified.",
          },
        },
        {
          hospitalId: stJude.id,
          globalMrn: "MRN-773104",
          patientName: "David Chen",
          dateOfBirth: "1968-11-02",
          age: 57,
          gender: "Male",
          bloodType: "A-",
          allergies: ["Sulfa Antibiotics", "Lisinopril (ACE Cough)"],
          contactPhone: "+1 (617) 555-0288",
          homeLocation: "Harborview Coastal District (92 miles away)",
          department: "Oncology & Precision Genomics",
          attendingDoctorName: "Dr. Elena Vance, MD, FACC",
          requiredClearance: 4,
          clinicalStatus: "CRITICAL",
          primaryDiagnosis:
            "Refractory Microvascular Angina with Clonal Hematopoiesis Risk Marker",
          clinicalSummary:
            "HIGH-CLEARANCE RECORD (Level 4): Patient undergoing joint cardiology-neurology evaluation for microvascular coronary spasm and transient ischemic episodes. Requires Level 4 clearance due to protected genomic assay disclosures.",
          vitals: {
            bp: "148/92 mmHg",
            hr: 88,
            spo2: 95,
            temp: "37.0 °C",
            respRate: 18,
          },
          customData: {
            ejectionFraction: 46,
            nyhaClass: "Class III",
            telemonitoringDeviceId: "CARDIO-MEMS-7731",
            anticoagulationProtocol: true,
            genomicRiskMarker:
              "CONFIDENTIAL LEVEL-4: TET2 somatic variant (VAF 14.2%) associated with accelerated vascular inflammation; dual antiplatelet + statin intensification recommended.",
          },
        },
        {
          hospitalId: mercyGen.id,
          globalMrn: "MRN-662918",
          patientName: "Sofia Martinez",
          dateOfBirth: "1992-08-23",
          age: 33,
          gender: "Female",
          bloodType: "B+",
          allergies: ["None Known (NKDA)"],
          contactPhone: "+1 (860) 555-0147",
          homeLocation: "West Hartford, CT (38 miles away)",
          department: "Renal & Metabolic Unit",
          attendingDoctorName: "Dr. Marcus Thorne, MD",
          requiredClearance: 2,
          clinicalStatus: "STABLE",
          primaryDiagnosis:
            "Stage 2 Automated Lupus Nephritis in Clinical Remission",
          clinicalSummary:
            "Outpatient renal monitoring following successful steroid-sparing regimen. Patient utilizes MercyHealth Direct App to download monthly metabolic and eGFR panels from home without commuting to the hospital.",
          vitals: {
            bp: "118/74 mmHg",
            hr: 68,
            spo2: 99,
            temp: "36.6 °C",
            respRate: 14,
          },
          customData: {
            triageAcuityScore: 4,
            renalGfrEstimate: 78,
            surgicalClearanceStatus: "Cleared - Low Risk",
            attendingWardWing: "Outpatient Tele-Renal Suite B4",
            infectiousIsolationFlag: false,
          },
        },
        {
          hospitalId: pacificNeuro.id,
          globalMrn: "MRN-773104",
          patientName: "David Chen",
          dateOfBirth: "1968-11-02",
          age: 57,
          gender: "Male",
          bloodType: "A-",
          allergies: ["Sulfa Antibiotics", "Lisinopril (ACE Cough)"],
          contactPhone: "+1 (617) 555-0288",
          homeLocation: "Harborview Coastal District (92 miles away)",
          department: "Cerebrovascular & Stroke Unit",
          attendingDoctorName: "Dr. Priya Nair, MD, PhD",
          requiredClearance: 3,
          clinicalStatus: "MONITORING",
          primaryDiagnosis:
            "Vertebrobasilar Transient Ischemic Attack (Resolved) — Cardioembolic Workup",
          clinicalSummary:
            "Imported via patient-authorized inter-hospital transfer from St. Jude Metropolitan. Adapted automatically to Pacific Neuro's custom NIHSS and 3T Neurovascular MRI schema.",
          vitals: {
            bp: "142/86 mmHg",
            hr: 82,
            spo2: 96,
            temp: "36.8 °C",
            respRate: 16,
          },
          customData: {
            nihStrokeScale: 1,
            mriT3Findings:
              "No acute diffusion restriction; mild chronic periventricular microvascular changes; basilar artery patent.",
            rehabMobilityTier: "Independent Ambulation",
            neuropsychConfidentialNotes:
              "Executive function intact (MoCA 28/30); mild situational health anxiety managed supportively.",
          },
          transferredFromHospitalId: stJude.id,
          transferAuditHash: "SHA256-9F82A14C7B3E09D1",
        },
        {
          hospitalId: mercyGen.id,
          globalMrn: "MRN-551092",
          patientName: "Robert Sterling",
          dateOfBirth: "1954-02-19",
          age: 72,
          gender: "Male",
          bloodType: "AB+",
          allergies: ["Latex", "Codeine"],
          contactPhone: "+1 (860) 555-0923",
          homeLocation: "Litchfield Hills, CT (64 miles away)",
          department: "Perioperative Surgery",
          attendingDoctorName: "Dr. Marcus Thorne, MD",
          requiredClearance: 3,
          clinicalStatus: "MONITORING",
          primaryDiagnosis:
            "Pre-Operative Aortic Valve Replacement & Chronic Kidney Disease Stage 3a",
          clinicalSummary:
            "Awaiting joint cardiology-nephrology clearance prior to TAVR procedure. Jointly reviewed by Dr. Marcus Thorne (Mercy General) and Dr. Elena Vance (St. Jude).",
          vitals: {
            bp: "136/82 mmHg",
            hr: 71,
            spo2: 97,
            temp: "36.5 °C",
            respRate: 16,
          },
          customData: {
            triageAcuityScore: 2,
            renalGfrEstimate: 54,
            surgicalClearanceStatus: "Conditional - Cardiology Review",
            attendingWardWing: "East Wing Telemetry 308B",
            infectiousIsolationFlag: false,
          },
        },
      ])
      .returning();

    const amaraRecord = insertedRecords[0];
    const davidStJudeRecord = insertedRecords[1];
    const sofiaRecord = insertedRecords[2];
    const davidPacificRecord = insertedRecords[3];
    const robertRecord = insertedRecords[4];

    // 4. Seed Remote-Viewable & Downloadable Lab Results
    await db.insert(labResults).values([
      {
        hospitalId: stJude.id,
        patientRecordId: amaraRecord.id,
        globalMrn: "MRN-884920",
        patientName: "Amara Okafor",
        testCode: "LAB-CARD-2025-881",
        testName:
          "High-Sensitivity Cardiac Biomarker & Coagulation Panel",
        category: "Cardiology Biomarkers",
        orderedByDoctor: "Dr. Elena Vance, MD, FACC",
        performedAt: "2025-05-12 09:30 EST",
        status: "FINAL_VERIFIED",
        abnormalFlag: "BORDERLINE",
        summaryInterpretation:
          "hs-Troponin I remains well within normal limits, ruling out acute myocardial injury. NT-proBNP is mildly elevated at 168 pg/mL consistent with known paroxysmal AFib. Continue Apixaban 5mg BID; no inpatient visit required.",
        metrics: [
          {
            parameter: "hs-Troponin I",
            value: 6.4,
            unit: "ng/L",
            refMin: 0,
            refMax: 14,
            flag: "NORMAL",
          },
          {
            parameter: "NT-proBNP",
            value: 168,
            unit: "pg/mL",
            refMin: 0,
            refMax: 125,
            flag: "HIGH",
          },
          {
            parameter: "Hemoglobin",
            value: 13.6,
            unit: "g/dL",
            refMin: 12.0,
            refMax: 15.5,
            flag: "NORMAL",
          },
          {
            parameter: "Serum Potassium (K+)",
            value: 4.3,
            unit: "mmol/L",
            refMin: 3.5,
            refMax: 5.1,
            flag: "NORMAL",
          },
          {
            parameter: "D-Dimer Quantitative",
            value: 0.28,
            unit: "mg/L FEU",
            refMin: 0,
            refMax: 0.5,
            flag: "NORMAL",
          },
        ],
        remoteDownloadCount: 3,
      },
      {
        hospitalId: stJude.id,
        patientRecordId: amaraRecord.id,
        globalMrn: "MRN-884920",
        patientName: "Amara Okafor",
        testCode: "LAB-MET-2025-849",
        testName: "Comprehensive Metabolic, Thyroid & Lipid Profile",
        category: "Metabolic Panel",
        orderedByDoctor: "Dr. Elena Vance, MD, FACC",
        performedAt: "2025-05-04 14:15 EST",
        status: "FINAL_VERIFIED",
        abnormalFlag: "NORMAL",
        summaryInterpretation:
          "Thyroid function (TSH 1.92 mIU/L) and hepatic/renal clearance are optimal, supporting safe continuation of antiarrhythmic therapy. Patient notified remotely via St. Jude CarePulse Mobile.",
        metrics: [
          {
            parameter: "TSH (Thyroid Stimulating Hormone)",
            value: 1.92,
            unit: "mIU/L",
            refMin: 0.45,
            refMax: 4.5,
            flag: "NORMAL",
          },
          {
            parameter: "eGFR (Creatinine-based)",
            value: 94,
            unit: "mL/min/1.73m²",
            refMin: 60,
            refMax: 120,
            flag: "NORMAL",
          },
          {
            parameter: "LDL Cholesterol (Direct)",
            value: 82,
            unit: "mg/dL",
            refMin: 0,
            refMax: 100,
            flag: "NORMAL",
          },
          {
            parameter: "HbA1c",
            value: 5.3,
            unit: "%",
            refMin: 4.0,
            refMax: 5.6,
            flag: "NORMAL",
          },
        ],
        remoteDownloadCount: 5,
      },
      {
        hospitalId: stJude.id,
        patientRecordId: davidStJudeRecord.id,
        globalMrn: "MRN-773104",
        patientName: "David Chen",
        testCode: "LAB-VASC-2025-912",
        testName: "Vascular Inflammation & Coronary Biomarker Assay",
        category: "Cardiology Biomarkers",
        orderedByDoctor: "Dr. Elena Vance, MD, FACC",
        performedAt: "2025-05-14 08:10 EST",
        status: "FINAL_VERIFIED",
        abnormalFlag: "CRITICAL",
        summaryInterpretation:
          "Markedly elevated hs-CRP (6.8 mg/L) and Lipoprotein(a) (142 nmol/L) correlating with microvascular angina flare. Joint neurology-cardiology consultation initiated for dual anti-inflammatory and vasodilator optimization.",
        metrics: [
          {
            parameter: "High-Sensitivity CRP (hs-CRP)",
            value: 6.8,
            unit: "mg/L",
            refMin: 0,
            refMax: 2.0,
            flag: "CRITICAL",
          },
          {
            parameter: "Lipoprotein(a)",
            value: 142,
            unit: "nmol/L",
            refMin: 0,
            refMax: 75,
            flag: "HIGH",
          },
          {
            parameter: "hs-Troponin I",
            value: 19.2,
            unit: "ng/L",
            refMin: 0,
            refMax: 14,
            flag: "HIGH",
          },
          {
            parameter: "Fasting Glucose",
            value: 104,
            unit: "mg/dL",
            refMin: 70,
            refMax: 99,
            flag: "HIGH",
          },
        ],
        remoteDownloadCount: 2,
      },
      {
        hospitalId: mercyGen.id,
        patientRecordId: sofiaRecord.id,
        globalMrn: "MRN-662918",
        patientName: "Sofia Martinez",
        testCode: "LAB-REN-2025-407",
        testName: "Renal Function, Complement C3/C4 & Urinalysis Panel",
        category: "Metabolic Panel",
        orderedByDoctor: "Dr. Marcus Thorne, MD",
        performedAt: "2025-05-11 11:20 EST",
        status: "FINAL_VERIFIED",
        abnormalFlag: "NORMAL",
        summaryInterpretation:
          "Stable eGFR (78 mL/min) and normalized Complement C3/C4 levels confirm sustained remission. Patient saved a 76-mile round trip by reviewing and downloading this signed report via the MercyHealth Direct App.",
        metrics: [
          {
            parameter: "Serum Creatinine",
            value: 0.89,
            unit: "mg/dL",
            refMin: 0.6,
            refMax: 1.1,
            flag: "NORMAL",
          },
          {
            parameter: "eGFR",
            value: 78,
            unit: "mL/min/1.73m²",
            refMin: 60,
            refMax: 120,
            flag: "NORMAL",
          },
          {
            parameter: "Urine Protein/Creatinine Ratio",
            value: 140,
            unit: "mg/g",
            refMin: 0,
            refMax: 200,
            flag: "NORMAL",
          },
          {
            parameter: "Complement C3",
            value: 112,
            unit: "mg/dL",
            refMin: 90,
            refMax: 180,
            flag: "NORMAL",
          },
        ],
        remoteDownloadCount: 4,
      },
      {
        hospitalId: pacificNeuro.id,
        patientRecordId: davidPacificRecord.id,
        globalMrn: "MRN-773104",
        patientName: "David Chen",
        testCode: "IMG-NEURO-2025-309",
        testName: "3T Brain MRI/MRA & Transcranial Doppler Quantitative Flow",
        category: "Diagnostic Imaging",
        orderedByDoctor: "Dr. Priya Nair, MD, PhD",
        performedAt: "2025-05-13 16:40 EST",
        status: "FINAL_VERIFIED",
        abnormalFlag: "BORDERLINE",
        summaryInterpretation:
          "Basilar and bilateral vertebral arteries show preserved laminar flow without hemodynamically significant stenosis. Mild pulsatility index elevation consistent with systemic microvascular stiffness.",
        metrics: [
          {
            parameter: "Basilar Artery Mean Flow Velocity",
            value: 44,
            unit: "cm/s",
            refMin: 30,
            refMax: 60,
            flag: "NORMAL",
          },
          {
            parameter: "Left MCA Mean Flow Velocity",
            value: 62,
            unit: "cm/s",
            refMin: 45,
            refMax: 80,
            flag: "NORMAL",
          },
          {
            parameter: "Cerebrovascular Pulsatility Index",
            value: 1.24,
            unit: "ratio",
            refMin: 0.6,
            refMax: 1.1,
            flag: "HIGH",
          },
        ],
        remoteDownloadCount: 1,
      },
    ]);

    // 5. Seed Joint Doctor Consultations (Co-viewing & Peer Suggestions)
    await db.insert(doctorConsultations).values([
      {
        patientRecordId: amaraRecord.id,
        globalMrn: "MRN-884920",
        hospitalId: stJude.id,
        authorDoctorName: "Dr. Marcus Thorne, MD",
        authorSpecialty: "Acute Internal Medicine & Nephrology",
        authorHospitalName: "Mercy General Regional Hospital",
        consultationType: "JOINT_REVIEW",
        urgency: "PRIORITY",
        suggestionText:
          "Reviewed Amara's cardiac biomarker panel jointly with Dr. Vance ahead of her regional transition to Hartford. Given her preserved eGFR (94 mL/min) and mildly elevated NT-proBNP (168 pg/mL), I suggest maintaining standard-dose Apixaban 5mg BID and adding low-dose SGLT2 inhibitor (Empagliflozin 10mg) for atrial remodeling protection.",
        recommendedAction:
          "Initiate Empagliflozin 10mg QD and map telemetry device ID LINQ-II-8849-BOS into Mercy General's outpatient cardiac-renal clinic.",
        isAppliedToRecord: true,
      },
      {
        patientRecordId: davidStJudeRecord.id,
        globalMrn: "MRN-773104",
        hospitalId: stJude.id,
        authorDoctorName: "Dr. Priya Nair, MD, PhD",
        authorSpecialty: "Vascular Neurology & Neuroimaging",
        authorHospitalName: "Pacific Neuro & Vascular Institute",
        consultationType: "SECOND_OPINION",
        urgency: "URGENT",
        suggestionText:
          "Co-viewing David Chen's Level-4 genomic and coronary microvascular chart with Dr. Vance. Because 3T MRA excluded large-vessel stenosis while transcranial Doppler showed elevated microvascular pulsatility, long-acting nitrates should be titrated gradually to avoid orthostatic cerebral hypoperfusion.",
        recommendedAction:
          "Switch to Ranolazine 500mg BID + Amlodipine 5mg QD and add low-dose Colchicine 0.5mg daily to target TET2-mediated vascular inflammation.",
        isAppliedToRecord: false,
      },
      {
        patientRecordId: robertRecord.id,
        globalMrn: "MRN-551092",
        hospitalId: mercyGen.id,
        authorDoctorName: "Dr. Elena Vance, MD, FACC",
        authorSpecialty: "Interventional Cardiology & Genomics",
        authorHospitalName: "St. Jude Metropolitan Medical Center",
        consultationType: "MEDICATION_ADJUSTMENT",
        urgency: "PRIORITY",
        suggestionText:
          "Jointly reviewed Robert Sterling's pre-op TAVR chart at Dr. Thorne's invitation. To protect his Stage 3a CKD (eGFR 54) during valve angiography, I recommend an iso-osmolar contrast protocol (Iodixanol < 40 mL total) with pre-procedural IV isotonic sodium bicarbonate hydration.",
        recommendedAction:
          "Update Perioperative Surgical Clearance to 'Cleared with Contrast Nephroprotection Protocol'.",
        isAppliedToRecord: false,
      },
    ]);

    // 6. Seed Inter-Hospital Transfer Requests (Patient Approval Workflow)
    await db.insert(transferRequests).values([
      {
        globalMrn: "MRN-884920",
        patientName: "Amara Okafor",
        sourceHospitalId: stJude.id,
        sourceHospitalName: "St. Jude Metropolitan Medical Center",
        destinationHospitalId: mercyGen.id,
        destinationHospitalName: "Mercy General Regional Hospital",
        requestingDoctorName: "Dr. Marcus Thorne, MD",
        clinicalReason:
          "Patient relocated closer to Hartford, CT and requested continuity of care at Mercy General Regional Hospital without repeating baseline cardiac & metabolic diagnostics.",
        includeLabResults: true,
        status: "PENDING_PATIENT_APPROVAL",
        fieldMappingPreview: [
          {
            sourceField: "LV Ejection Fraction (52%)",
            sourceValue: "52% (NYHA Class II)",
            targetField: "ESI Acute Triage Score & Clinical Baseline",
            transformation: "Mapped NYHA Class II -> ESI Score 3 (Stable Monitoring)",
          },
          {
            sourceField: "Lab Panel eGFR (94 mL/min)",
            sourceValue: "94 mL/min/1.73m²",
            targetField: "Baseline eGFR Renal Function (renalGfrEstimate)",
            transformation: "Direct Quantitative Schema Mapping",
          },
          {
            sourceField: "Remote Telemetry Implant ID",
            sourceValue: "LINQ-II-8849-BOS",
            targetField: "Regional Ward & Telemetry Bay (attendingWardWing)",
            transformation: "Mapped to Tele-Clinic Monitoring Feed #LINQ-II-8849-BOS",
          },
          {
            sourceField: "Active Anticoagulation Regimen",
            sourceValue: "true (Apixaban 5mg BID)",
            targetField: "Perioperative Surgical Clearance",
            transformation: "Flagged 'Conditional - Cardiology Review' (Active DOAC)",
          },
        ],
      },
      {
        globalMrn: "MRN-773104",
        patientName: "David Chen",
        sourceHospitalId: stJude.id,
        sourceHospitalName: "St. Jude Metropolitan Medical Center",
        destinationHospitalId: pacificNeuro.id,
        destinationHospitalName: "Pacific Neuro & Vascular Institute",
        requestingDoctorName: "Dr. Priya Nair, MD, PhD",
        clinicalReason:
          "Cross-hospital neurovascular consultation and 3T MRI correlation for transient vertebrobasilar symptoms.",
        includeLabResults: true,
        status: "APPROVED_AND_IMPORTED",
        fieldMappingPreview: [
          {
            sourceField: "Cardiology Microvascular Summary",
            sourceValue: "LVEF 46%, NYHA Class III",
            targetField: "3T High-Res Neurovascular MRI Summary",
            transformation: "Linked Cardioembolic Workup Context",
          },
          {
            sourceField: "Neurological Baseline",
            sourceValue: "Resolved TIA",
            targetField: "NIH Stroke Scale (NIHSS)",
            transformation: "Initialized NIHSS = 1",
          },
        ],
        consentSignature:
          "CONSENT-SIG-DAVID-CHEN-20250513-SHA256:9F82A14C7B3E09D1",
        resolvedAt: new Date(Date.now() - 86400000),
      },
    ]);

    // 7. Seed Access & Security Audit Logs
    await db.insert(accessAuditLogs).values([
      {
        actorName: "Dr. Elena Vance, MD, FACC",
        actorRole: "DOCTOR",
        hospitalName: "St. Jude Metropolitan Medical Center",
        action: "Accessed Level-4 Genomic & Cardiology Record (David Chen)",
        targetMrn: "MRN-773104",
        clearanceUsed: 4,
        status: "GRANTED",
      },
      {
        actorName: "Dr. Julian Brooks, MD",
        actorRole: "DOCTOR",
        hospitalName: "St. Jude Metropolitan Medical Center",
        action: "Attempted Access to Level-4 Restricted Genomic Chart",
        targetMrn: "MRN-773104",
        clearanceUsed: 2,
        status: "RESTRICTED_BLOCKED",
      },
      {
        actorName: "Amara Okafor",
        actorRole: "PATIENT",
        hospitalName: "St. Jude Metropolitan Medical Center",
        action: "Remotely Viewed & Downloaded Cardiac Biomarker PDF Report",
        targetMrn: "MRN-884920",
        clearanceUsed: 1,
        status: "GRANTED",
      },
      {
        actorName: "David Chen",
        actorRole: "PATIENT",
        hospitalName: "Pacific Neuro & Vascular Institute",
        action: "Approved Inter-Hospital Record Transfer (St. Jude -> Pacific Neuro)",
        targetMrn: "MRN-773104",
        clearanceUsed: 1,
        status: "PATIENT_CONSENT",
      },
    ]);
  } finally {
    isSeeding = false;
  }
}
