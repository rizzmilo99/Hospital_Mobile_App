import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { patientRecords, accessAuditLogs, hospitals } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      hospitalId,
      globalMrn,
      patientName,
      dateOfBirth,
      age,
      gender,
      bloodType,
      allergies,
      contactPhone,
      homeLocation,
      department,
      attendingDoctorName,
      requiredClearance,
      clinicalStatus,
      primaryDiagnosis,
      clinicalSummary,
      vitals,
      customData,
      actorName,
      actorClearance,
    } = body;

    if (!hospitalId || !patientName || !primaryDiagnosis) {
      return NextResponse.json(
        { error: "Hospital, patient name, and primary diagnosis are required" },
        { status: 400 }
      );
    }

    const mrn =
      globalMrn && String(globalMrn).trim().length > 0
        ? String(globalMrn).trim()
        : `MRN-${Math.floor(100000 + Math.random() * 900000)}`;

    const [created] = await db
      .insert(patientRecords)
      .values({
        hospitalId: Number(hospitalId),
        globalMrn: mrn,
        patientName: String(patientName).trim(),
        dateOfBirth: dateOfBirth || "1985-06-15",
        age: Number(age || 40),
        gender: gender || "Female",
        bloodType: bloodType || "O+",
        allergies: Array.isArray(allergies)
          ? allergies
          : allergies
          ? String(allergies)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : ["None Known (NKDA)"],
        contactPhone: contactPhone || "+1 (617) 555-0100",
        homeLocation: homeLocation || "Regional Catchment (65 miles away)",
        department: department || "Internal Medicine",
        attendingDoctorName: attendingDoctorName || "Dr. Elena Vance, MD, FACC",
        requiredClearance: Number(requiredClearance || 2),
        clinicalStatus: clinicalStatus || "STABLE",
        primaryDiagnosis: String(primaryDiagnosis).trim(),
        clinicalSummary:
          clinicalSummary ||
          "Patient admitted to hospital database. Initial structured assessment and custom departmental telemetry recorded.",
        vitals: vitals || {
          bp: "122/78 mmHg",
          hr: 72,
          spo2: 98,
          temp: "36.7 °C",
          respRate: 15,
        },
        customData: customData || {},
      })
      .returning();

    const [hosp] = await db
      .select()
      .from(hospitals)
      .where(eq(hospitals.id, Number(hospitalId)));

    await db.insert(accessAuditLogs).values({
      actorName: actorName || attendingDoctorName || "Attending Physician",
      actorRole: "DOCTOR",
      hospitalName: hosp?.name || "Hospital Node",
      action: `Created Patient Record for ${created.patientName} (Clearance Level ${created.requiredClearance})`,
      targetMrn: created.globalMrn,
      clearanceUsed: Number(actorClearance || 4),
      status: "GRANTED",
    });

    return NextResponse.json({ record: created });
  } catch (error) {
    console.error("Failed to create patient record:", error);
    return NextResponse.json(
      { error: "Failed to create patient record" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      department,
      attendingDoctorName,
      requiredClearance,
      clinicalStatus,
      primaryDiagnosis,
      clinicalSummary,
      vitals,
      customData,
      allergies,
      homeLocation,
      actorName,
      actorClearance,
      hospitalName,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Record ID is required" },
        { status: 400 }
      );
    }

    const updateData: Partial<typeof patientRecords.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (department !== undefined) updateData.department = department;
    if (attendingDoctorName !== undefined)
      updateData.attendingDoctorName = attendingDoctorName;
    if (requiredClearance !== undefined)
      updateData.requiredClearance = Number(requiredClearance);
    if (clinicalStatus !== undefined)
      updateData.clinicalStatus = clinicalStatus;
    if (primaryDiagnosis !== undefined)
      updateData.primaryDiagnosis = primaryDiagnosis;
    if (clinicalSummary !== undefined)
      updateData.clinicalSummary = clinicalSummary;
    if (vitals !== undefined) updateData.vitals = vitals;
    if (customData !== undefined) updateData.customData = customData;
    if (allergies !== undefined) updateData.allergies = allergies;
    if (homeLocation !== undefined) updateData.homeLocation = homeLocation;

    const [updated] = await db
      .update(patientRecords)
      .set(updateData)
      .where(eq(patientRecords.id, Number(id)))
      .returning();

    if (updated) {
      await db.insert(accessAuditLogs).values({
        actorName: actorName || "Attending Physician",
        actorRole: "DOCTOR",
        hospitalName: hospitalName || "Hospital Node",
        action: `Updated Clinical Chart & Custom Schema Fields for ${updated.patientName}`,
        targetMrn: updated.globalMrn,
        clearanceUsed: Number(actorClearance || 4),
        status: "GRANTED",
      });
    }

    return NextResponse.json({ record: updated });
  } catch (error) {
    console.error("Failed to update patient record:", error);
    return NextResponse.json(
      { error: "Failed to update patient record" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const actorName = searchParams.get("actorName") || "Hospital Clinician";
    const hospitalName = searchParams.get("hospitalName") || "Hospital Node";

    if (!id) {
      return NextResponse.json(
        { error: "Record ID is required" },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(patientRecords)
      .where(eq(patientRecords.id, Number(id)))
      .returning();

    if (deleted) {
      await db.insert(accessAuditLogs).values({
        actorName,
        actorRole: "DOCTOR",
        hospitalName,
        action: `Archived/Removed Patient Record (${deleted.patientName})`,
        targetMrn: deleted.globalMrn,
        clearanceUsed: 4,
        status: "GRANTED",
      });
    }

    return NextResponse.json({ deleted });
  } catch (error) {
    console.error("Failed to delete patient record:", error);
    return NextResponse.json(
      { error: "Failed to delete patient record" },
      { status: 500 }
    );
  }
}
