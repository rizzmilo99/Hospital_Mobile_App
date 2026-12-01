import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { labResults, accessAuditLogs, LabMetricItem } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      hospitalId,
      patientRecordId,
      globalMrn,
      patientName,
      testCode,
      testName,
      category,
      orderedByDoctor,
      abnormalFlag,
      summaryInterpretation,
      metrics,
      hospitalName,
    } = body;

    if (!hospitalId || !patientRecordId || !testName) {
      return NextResponse.json(
        { error: "Hospital, patient record, and test name are required" },
        { status: 400 }
      );
    }

    const code =
      testCode ||
      `LAB-${Math.floor(1000 + Math.random() * 9000)}-${new Date().getFullYear()}`;

    const [created] = await db
      .insert(labResults)
      .values({
        hospitalId: Number(hospitalId),
        patientRecordId: Number(patientRecordId),
        globalMrn: globalMrn || "MRN-UNKNOWN",
        patientName: patientName || "Patient",
        testCode: code,
        testName: String(testName).trim(),
        category: category || "Metabolic Panel",
        orderedByDoctor: orderedByDoctor || "Dr. Elena Vance, MD, FACC",
        performedAt: new Date().toISOString().slice(0, 16).replace("T", " ") + " EST",
        status: "FINAL_VERIFIED",
        abnormalFlag: abnormalFlag || "NORMAL",
        summaryInterpretation:
          summaryInterpretation ||
          "Verified diagnostic assay released to patient mobile portal for remote viewing and download.",
        metrics: Array.isArray(metrics) ? (metrics as LabMetricItem[]) : [],
        remoteDownloadCount: 0,
      })
      .returning();

    await db.insert(accessAuditLogs).values({
      actorName: orderedByDoctor || "Attending Physician",
      actorRole: "DOCTOR",
      hospitalName: hospitalName || "Hospital Laboratory",
      action: `Published Remote-Accessible Lab Result: ${created.testName} (${created.testCode})`,
      targetMrn: created.globalMrn,
      clearanceUsed: 3,
      status: "GRANTED",
    });

    return NextResponse.json({ labResult: created });
  } catch (error) {
    console.error("Failed to create lab result:", error);
    return NextResponse.json(
      { error: "Failed to publish lab result" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, actorName, actorRole, hospitalName } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Lab result ID is required" },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(labResults)
      .set({
        remoteDownloadCount: sql`${labResults.remoteDownloadCount} + 1`,
      })
      .where(eq(labResults.id, Number(id)))
      .returning();

    if (updated) {
      await db.insert(accessAuditLogs).values({
        actorName: actorName || updated.patientName,
        actorRole: actorRole || "PATIENT",
        hospitalName: hospitalName || "Hospital Portal",
        action: `Remotely Downloaded Verified Lab Report (${updated.testCode}: ${updated.testName})`,
        targetMrn: updated.globalMrn,
        clearanceUsed: 1,
        status: "GRANTED",
      });
    }

    return NextResponse.json({ labResult: updated });
  } catch (error) {
    console.error("Failed to update lab download count:", error);
    return NextResponse.json(
      { error: "Failed to update lab result" },
      { status: 500 }
    );
  }
}
