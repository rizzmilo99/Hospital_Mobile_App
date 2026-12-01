import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  hospitals,
  users,
  patientRecords,
  labResults,
  doctorConsultations,
  transferRequests,
  accessAuditLogs,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { desc, asc } from "drizzle-orm";

export async function GET() {
  try {
    await ensureSeeded();

    const [
      allHospitals,
      allUsers,
      allRecords,
      allLabs,
      allConsultations,
      allTransfers,
      allAudits,
    ] = await Promise.all([
      db.select().from(hospitals).orderBy(asc(hospitals.id)),
      db.select().from(users).orderBy(asc(users.id)),
      db.select().from(patientRecords).orderBy(desc(patientRecords.updatedAt)),
      db.select().from(labResults).orderBy(desc(labResults.id)),
      db
        .select()
        .from(doctorConsultations)
        .orderBy(desc(doctorConsultations.createdAt)),
      db
        .select()
        .from(transferRequests)
        .orderBy(desc(transferRequests.createdAt)),
      db
        .select()
        .from(accessAuditLogs)
        .orderBy(desc(accessAuditLogs.createdAt))
        .limit(50),
    ]);

    return NextResponse.json({
      hospitals: allHospitals,
      users: allUsers,
      patientRecords: allRecords,
      labResults: allLabs,
      doctorConsultations: allConsultations,
      transferRequests: allTransfers,
      accessAuditLogs: allAudits,
    });
  } catch (error) {
    console.error("Failed to fetch state:", error);
    return NextResponse.json(
      { error: "Failed to load clinical network state" },
      { status: 500 }
    );
  }
}
