import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  doctorConsultations,
  patientRecords,
  accessAuditLogs,
} from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      patientRecordId,
      globalMrn,
      hospitalId,
      authorDoctorName,
      authorSpecialty,
      authorHospitalName,
      consultationType,
      urgency,
      suggestionText,
      recommendedAction,
      patientName,
    } = body;

    if (!patientRecordId || !suggestionText) {
      return NextResponse.json(
        { error: "Patient record and suggestion text are required" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(doctorConsultations)
      .values({
        patientRecordId: Number(patientRecordId),
        globalMrn: globalMrn || "MRN-UNKNOWN",
        hospitalId: Number(hospitalId || 1),
        authorDoctorName: authorDoctorName || "Dr. Marcus Thorne, MD",
        authorSpecialty:
          authorSpecialty || "Acute Internal Medicine & Nephrology",
        authorHospitalName:
          authorHospitalName || "Mercy General Regional Hospital",
        consultationType: consultationType || "JOINT_REVIEW",
        urgency: urgency || "PRIORITY",
        suggestionText: String(suggestionText).trim(),
        recommendedAction:
          recommendedAction ||
          "Review jointly with attending team and incorporate into active care plan.",
        isAppliedToRecord: false,
      })
      .returning();

    await db.insert(accessAuditLogs).values({
      actorName: created.authorDoctorName,
      actorRole: "DOCTOR",
      hospitalName: created.authorHospitalName,
      action: `Posted Joint Consultation Suggestion (${created.consultationType}) on ${
        patientName || created.globalMrn
      }`,
      targetMrn: created.globalMrn,
      clearanceUsed: 3,
      status: "GRANTED",
    });

    return NextResponse.json({ consultation: created });
  } catch (error) {
    console.error("Failed to create consultation:", error);
    return NextResponse.json(
      { error: "Failed to post consultation" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, actorName, hospitalName } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Consultation ID is required" },
        { status: 400 }
      );
    }

    const [consultation] = await db
      .update(doctorConsultations)
      .set({ isAppliedToRecord: true })
      .where(eq(doctorConsultations.id, Number(id)))
      .returning();

    let updatedRecord = null;
    if (consultation) {
      const [existingRecord] = await db
        .select()
        .from(patientRecords)
        .where(eq(patientRecords.id, consultation.patientRecordId));

      if (existingRecord) {
        const appendedSummary = `${existingRecord.clinicalSummary}\n\n[JOINT CONSULTATION APPLIED — ${consultation.authorDoctorName}]: ${consultation.recommendedAction}`;
        const [rec] = await db
          .update(patientRecords)
          .set({
            clinicalSummary: appendedSummary,
            updatedAt: new Date(),
          })
          .where(eq(patientRecords.id, existingRecord.id))
          .returning();
        updatedRecord = rec;
      }

      await db.insert(accessAuditLogs).values({
        actorName: actorName || "Attending Physician",
        actorRole: "DOCTOR",
        hospitalName: hospitalName || consultation.authorHospitalName,
        action: `Adopted Joint Consultation Recommendation from ${consultation.authorDoctorName}`,
        targetMrn: consultation.globalMrn,
        clearanceUsed: 4,
        status: "GRANTED",
      });
    }

    return NextResponse.json({ consultation, updatedRecord });
  } catch (error) {
    console.error("Failed to apply consultation:", error);
    return NextResponse.json(
      { error: "Failed to apply consultation" },
      { status: 500 }
    );
  }
}
