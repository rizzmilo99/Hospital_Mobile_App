import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { accessAuditLogs, users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      actorName,
      actorRole,
      hospitalName,
      action,
      targetMrn,
      clearanceUsed,
      status,
    } = body;

    const [created] = await db
      .insert(accessAuditLogs)
      .values({
        actorName: actorName || "Hospital User",
        actorRole: actorRole || "DOCTOR",
        hospitalName: hospitalName || "Hospital Node",
        action: action || "Clinical Record Access Verification",
        targetMrn: targetMrn || "MRN-SYSTEM",
        clearanceUsed: Number(clearanceUsed || 1),
        status: status || "GRANTED",
      })
      .returning();

    return NextResponse.json({ log: created });
  } catch (error) {
    console.error("Failed to create audit log:", error);
    return NextResponse.json(
      { error: "Failed to log security event" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, clearanceLevel, hospitalId, actorName, hospitalName } =
      body;

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const updateFields: Partial<typeof users.$inferInsert> = {};
    if (clearanceLevel !== undefined)
      updateFields.clearanceLevel = Number(clearanceLevel);
    if (hospitalId !== undefined) updateFields.hospitalId = Number(hospitalId);

    const [updatedUser] = await db
      .update(users)
      .set(updateFields)
      .where(eq(users.id, Number(userId)))
      .returning();

    if (updatedUser) {
      await db.insert(accessAuditLogs).values({
        actorName: actorName || "Security Governance Admin",
        actorRole: "ADMIN",
        hospitalName: hospitalName || "Network Governance",
        action: `Updated Clearance Credentials for ${updatedUser.name} -> Level ${updatedUser.clearanceLevel}`,
        targetMrn: updatedUser.badgeNumber,
        clearanceUsed: 4,
        status: "GRANTED",
      });
    }

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error("Failed to update user clearance:", error);
    return NextResponse.json(
      { error: "Failed to update user clearance" },
      { status: 500 }
    );
  }
}
