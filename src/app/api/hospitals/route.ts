import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { hospitals, accessAuditLogs, CustomFieldDefinition } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      code,
      name,
      appName,
      city,
      specialtyFocus,
      accentColor,
      departments,
      customFieldsSchema,
      actorName,
    } = body;

    if (!name || !code) {
      return NextResponse.json(
        { error: "Hospital name and code are required" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(hospitals)
      .values({
        code: String(code).toUpperCase().trim(),
        name: String(name).trim(),
        appName: String(appName || `${name} Mobile App`).trim(),
        city: String(city || "Metropolitan District").trim(),
        specialtyFocus: String(
          specialtyFocus || "General & Multispecialty Care"
        ).trim(),
        accentColor: accentColor || "#0F766E",
        departments:
          Array.isArray(departments) && departments.length > 0
            ? departments
            : ["General Internal Medicine", "Emergency Triage", "Diagnostics"],
        customFieldsSchema: Array.isArray(customFieldsSchema)
          ? (customFieldsSchema as CustomFieldDefinition[])
          : [],
      })
      .returning();

    await db.insert(accessAuditLogs).values({
      actorName: actorName || "Hospital System Architect",
      actorRole: "ADMIN",
      hospitalName: created.name,
      action: `Provisioned New Hospital Database & Custom App Schema (${created.code})`,
      targetMrn: "SCHEMA-CONFIG",
      clearanceUsed: 4,
      status: "GRANTED",
    });

    return NextResponse.json({ hospital: created });
  } catch (error) {
    console.error("Failed to create hospital:", error);
    return NextResponse.json(
      { error: "Failed to create hospital" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      name,
      appName,
      city,
      specialtyFocus,
      accentColor,
      departments,
      customFieldsSchema,
      actorName,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Hospital ID is required" },
        { status: 400 }
      );
    }

    const updatePayload: Partial<typeof hospitals.$inferInsert> = {};
    if (name !== undefined) updatePayload.name = name;
    if (appName !== undefined) updatePayload.appName = appName;
    if (city !== undefined) updatePayload.city = city;
    if (specialtyFocus !== undefined)
      updatePayload.specialtyFocus = specialtyFocus;
    if (accentColor !== undefined) updatePayload.accentColor = accentColor;
    if (Array.isArray(departments)) updatePayload.departments = departments;
    if (Array.isArray(customFieldsSchema))
      updatePayload.customFieldsSchema = customFieldsSchema;

    const [updated] = await db
      .update(hospitals)
      .set(updatePayload)
      .where(eq(hospitals.id, Number(id)))
      .returning();

    if (updated) {
      await db.insert(accessAuditLogs).values({
        actorName: actorName || "Hospital System Architect",
        actorRole: "ADMIN",
        hospitalName: updated.name,
        action: `Updated Custom Record Schema (${updated.customFieldsSchema.length} custom fields, ${updated.departments.length} departments)`,
        targetMrn: "SCHEMA-CONFIG",
        clearanceUsed: 4,
        status: "GRANTED",
      });
    }

    return NextResponse.json({ hospital: updated });
  } catch (error) {
    console.error("Failed to update hospital schema:", error);
    return NextResponse.json(
      { error: "Failed to update hospital schema" },
      { status: 500 }
    );
  }
}
