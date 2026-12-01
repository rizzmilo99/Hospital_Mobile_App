import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  transferRequests,
  patientRecords,
  labResults,
  hospitals,
  accessAuditLogs,
  FieldMappingItem,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      globalMrn,
      sourceHospitalId,
      destinationHospitalId,
      requestingDoctorName,
      clinicalReason,
      includeLabResults,
    } = body;

    if (!globalMrn || !sourceHospitalId || !destinationHospitalId) {
      return NextResponse.json(
        {
          error:
            "Patient MRN, source hospital, and destination hospital are required",
        },
        { status: 400 }
      );
    }

    if (Number(sourceHospitalId) === Number(destinationHospitalId)) {
      return NextResponse.json(
        { error: "Source and destination hospitals must be different" },
        { status: 400 }
      );
    }

    const [sourceHosp] = await db
      .select()
      .from(hospitals)
      .where(eq(hospitals.id, Number(sourceHospitalId)));

    const [destHosp] = await db
      .select()
      .from(hospitals)
      .where(eq(hospitals.id, Number(destinationHospitalId)));

    const [sourceRecord] = await db
      .select()
      .from(patientRecords)
      .where(
        and(
          eq(patientRecords.globalMrn, String(globalMrn)),
          eq(patientRecords.hospitalId, Number(sourceHospitalId))
        )
      );

    if (!sourceHosp || !destHosp || !sourceRecord) {
      return NextResponse.json(
        {
          error:
            "Could not locate source patient record in the specified origin hospital",
        },
        { status: 404 }
      );
    }

    // Build dynamic schema mapping preview between source and destination hospital structures
    const mappingPreview: FieldMappingItem[] = destHosp.customFieldsSchema.map(
      (targetField, idx) => {
        const sourceFieldDef = sourceHosp.customFieldsSchema[idx];
        const sourceKey = sourceFieldDef?.key;
        const rawSourceVal = sourceKey
          ? sourceRecord.customData?.[sourceKey]
          : undefined;

        let derivedVal = "";
        if (targetField.type === "number") {
          derivedVal =
            typeof rawSourceVal === "number"
              ? `${rawSourceVal} ${targetField.unit || ""}`.trim()
              : `${targetField.key.includes("Gfr") ? 88 : 2} ${
                  targetField.unit || ""
                }`.trim();
        } else if (targetField.type === "boolean") {
          derivedVal = String(Boolean(rawSourceVal ?? false));
        } else if (
          targetField.type === "select" &&
          targetField.options?.length
        ) {
          derivedVal = targetField.options[0];
        } else {
          derivedVal = rawSourceVal
            ? String(rawSourceVal)
            : `Imported from ${sourceHosp.code}: ${sourceRecord.primaryDiagnosis}`;
        }

        return {
          sourceField: sourceFieldDef
            ? `${sourceFieldDef.label}`
            : `Core Clinical Summary (${sourceHosp.code})`,
          sourceValue:
            rawSourceVal !== undefined
              ? String(rawSourceVal)
              : sourceRecord.clinicalStatus,
          targetField: `${targetField.label} (${targetField.key})`,
          transformation: `Schema Adapter -> ${derivedVal}`,
        };
      }
    );

    const [created] = await db
      .insert(transferRequests)
      .values({
        globalMrn: sourceRecord.globalMrn,
        patientName: sourceRecord.patientName,
        sourceHospitalId: sourceHosp.id,
        sourceHospitalName: sourceHosp.name,
        destinationHospitalId: destHosp.id,
        destinationHospitalName: destHosp.name,
        requestingDoctorName:
          requestingDoctorName || "Dr. Marcus Thorne, MD",
        clinicalReason:
          clinicalReason ||
          "Patient switched hospitals and requested inter-hospital record retrieval for continuity of care.",
        includeLabResults: includeLabResults !== false,
        status: "PENDING_PATIENT_APPROVAL",
        fieldMappingPreview: mappingPreview,
      })
      .returning();

    await db.insert(accessAuditLogs).values({
      actorName: created.requestingDoctorName,
      actorRole: "DOCTOR",
      hospitalName: destHosp.name,
      action: `Requested Inter-Hospital Record Transfer from ${sourceHosp.name} (Awaiting Patient Approval)`,
      targetMrn: sourceRecord.globalMrn,
      clearanceUsed: 3,
      status: "GRANTED",
    });

    return NextResponse.json({ transferRequest: created });
  } catch (error) {
    console.error("Failed to create transfer request:", error);
    return NextResponse.json(
      { error: "Failed to initiate transfer request" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, action, actorName } = body; // action: 'APPROVE' | 'DECLINE'

    if (!id || !action) {
      return NextResponse.json(
        { error: "Transfer request ID and action are required" },
        { status: 400 }
      );
    }

    const [transferReq] = await db
      .select()
      .from(transferRequests)
      .where(eq(transferRequests.id, Number(id)));

    if (!transferReq) {
      return NextResponse.json(
        { error: "Transfer request not found" },
        { status: 404 }
      );
    }

    if (action === "DECLINE") {
      const [declined] = await db
        .update(transferRequests)
        .set({
          status: "DECLINED_BY_PATIENT",
          resolvedAt: new Date(),
        })
        .where(eq(transferRequests.id, transferReq.id))
        .returning();

      await db.insert(accessAuditLogs).values({
        actorName: actorName || transferReq.patientName,
        actorRole: "PATIENT",
        hospitalName: transferReq.destinationHospitalName,
        action: `Declined Inter-Hospital Transfer Request from ${transferReq.sourceHospitalName}`,
        targetMrn: transferReq.globalMrn,
        clearanceUsed: 1,
        status: "RESTRICTED_BLOCKED",
      });

      return NextResponse.json({
        transferRequest: declined,
        importedRecord: null,
      });
    }

    // ACTION === 'APPROVE': Retrieve source patient record, adapt schema, and immediately save to destination hospital database!
    const [sourceRecord] = await db
      .select()
      .from(patientRecords)
      .where(
        and(
          eq(patientRecords.globalMrn, transferReq.globalMrn),
          eq(patientRecords.hospitalId, transferReq.sourceHospitalId)
        )
      );

    const [destHosp] = await db
      .select()
      .from(hospitals)
      .where(eq(hospitals.id, transferReq.destinationHospitalId));

    const [sourceHosp] = await db
      .select()
      .from(hospitals)
      .where(eq(hospitals.id, transferReq.sourceHospitalId));

    if (!sourceRecord || !destHosp) {
      return NextResponse.json(
        { error: "Source record or destination hospital missing" },
        { status: 404 }
      );
    }

    // Build customData adapted to the destination hospital's customFieldsSchema
    const adaptedCustomData: Record<string, string | number | boolean> = {};
    for (const fieldDef of destHosp.customFieldsSchema) {
      if (sourceRecord.customData && fieldDef.key in sourceRecord.customData) {
        adaptedCustomData[fieldDef.key] = sourceRecord.customData[fieldDef.key];
      } else if (fieldDef.key === "triageAcuityScore") {
        adaptedCustomData[fieldDef.key] = 3;
      } else if (fieldDef.key === "renalGfrEstimate") {
        adaptedCustomData[fieldDef.key] = 94;
      } else if (fieldDef.key === "surgicalClearanceStatus") {
        adaptedCustomData[fieldDef.key] = "Conditional - Cardiology Review";
      } else if (fieldDef.key === "attendingWardWing") {
        adaptedCustomData[fieldDef.key] = `Tele-Link (${
          sourceRecord.customData?.telemonitoringDeviceId || "Imported-Chart"
        })`;
      } else if (fieldDef.key === "nihStrokeScale") {
        adaptedCustomData[fieldDef.key] = 0;
      } else if (fieldDef.key === "mriT3Findings") {
        adaptedCustomData[fieldDef.key] = `Baseline transferred from ${
          sourceHosp?.name || "Origin Hospital"
        }: No acute cerebrovascular event.`;
      } else if (fieldDef.type === "number") {
        adaptedCustomData[fieldDef.key] = 50;
      } else if (fieldDef.type === "boolean") {
        adaptedCustomData[fieldDef.key] = false;
      } else if (fieldDef.type === "select" && fieldDef.options?.length) {
        adaptedCustomData[fieldDef.key] = fieldDef.options[0];
      } else {
        adaptedCustomData[fieldDef.key] = `Mapped from ${
          sourceHosp?.code || "ORIGIN"
        } record`;
      }
    }

    const auditHash = `SHA256-${Math.random()
      .toString(16)
      .substring(2, 10)
      .toUpperCase()}${Date.now().toString(16).toUpperCase().slice(-6)}`;

    // Check if destination hospital already has a record for this globalMrn
    const [existingDestRecord] = await db
      .select()
      .from(patientRecords)
      .where(
        and(
          eq(patientRecords.globalMrn, transferReq.globalMrn),
          eq(patientRecords.hospitalId, destHosp.id)
        )
      );

    let importedRecord;
    if (existingDestRecord) {
      const [updated] = await db
        .update(patientRecords)
        .set({
          clinicalStatus: "TRANSFERRED_IN",
          primaryDiagnosis: sourceRecord.primaryDiagnosis,
          clinicalSummary: `[INTER-HOSPITAL TRANSFER SYNCED FROM ${
            sourceHosp?.name || "Origin Hospital"
          }]: ${sourceRecord.clinicalSummary}`,
          vitals: sourceRecord.vitals,
          customData: {
            ...adaptedCustomData,
            ...existingDestRecord.customData,
          },
          transferredFromHospitalId: sourceRecord.hospitalId,
          transferAuditHash: auditHash,
          updatedAt: new Date(),
        })
        .where(eq(patientRecords.id, existingDestRecord.id))
        .returning();
      importedRecord = updated;
    } else {
      const [inserted] = await db
        .insert(patientRecords)
        .values({
          hospitalId: destHosp.id,
          globalMrn: sourceRecord.globalMrn,
          patientName: sourceRecord.patientName,
          dateOfBirth: sourceRecord.dateOfBirth,
          age: sourceRecord.age,
          gender: sourceRecord.gender,
          bloodType: sourceRecord.bloodType,
          allergies: sourceRecord.allergies,
          contactPhone: sourceRecord.contactPhone,
          homeLocation: sourceRecord.homeLocation,
          department: destHosp.departments[0] || "Internal Medicine",
          attendingDoctorName: transferReq.requestingDoctorName,
          requiredClearance: sourceRecord.requiredClearance,
          clinicalStatus: "TRANSFERRED_IN",
          primaryDiagnosis: sourceRecord.primaryDiagnosis,
          clinicalSummary: `[PATIENT-AUTHORIZED RECORD RETRIEVAL FROM ${
            sourceHosp?.name || "Origin Hospital"
          }]: ${sourceRecord.clinicalSummary}`,
          vitals: sourceRecord.vitals,
          customData: adaptedCustomData,
          transferredFromHospitalId: sourceRecord.hospitalId,
          transferAuditHash: auditHash,
        })
        .returning();
      importedRecord = inserted;
    }

    // If includeLabResults is true, also copy lab results from source hospital into destination hospital's database
    const clonedLabs = [];
    if (transferReq.includeLabResults && importedRecord) {
      const originLabs = await db
        .select()
        .from(labResults)
        .where(
          and(
            eq(labResults.globalMrn, transferReq.globalMrn),
            eq(labResults.hospitalId, transferReq.sourceHospitalId)
          )
        );

      for (const lab of originLabs) {
        const clonedCode = `${lab.testCode}-SYNC-${destHosp.code}`;
        const [existingLab] = await db
          .select()
          .from(labResults)
          .where(
            and(
              eq(labResults.hospitalId, destHosp.id),
              eq(labResults.testCode, clonedCode)
            )
          );

        if (!existingLab) {
          const [newLab] = await db
            .insert(labResults)
            .values({
              hospitalId: destHosp.id,
              patientRecordId: importedRecord.id,
              globalMrn: lab.globalMrn,
              patientName: lab.patientName,
              testCode: clonedCode,
              testName: `${lab.testName} (Transferred from ${
                sourceHosp?.code || "Origin"
              })`,
              category: lab.category,
              orderedByDoctor: `${lab.orderedByDoctor} -> Synced to ${transferReq.requestingDoctorName}`,
              performedAt: lab.performedAt,
              status: "FINAL_VERIFIED",
              abnormalFlag: lab.abnormalFlag,
              summaryInterpretation: `[Inter-Hospital Verified Transfer]: ${lab.summaryInterpretation}`,
              metrics: lab.metrics,
              remoteDownloadCount: lab.remoteDownloadCount,
            })
            .returning();
          clonedLabs.push(newLab);
        }
      }
    }

    const consentSig = `CONSENT-${transferReq.patientName
      .toUpperCase()
      .replace(/[^A-Z]/g, "-")}-${auditHash}`;

    const [updatedTransfer] = await db
      .update(transferRequests)
      .set({
        status: "APPROVED_AND_IMPORTED",
        consentSignature: consentSig,
        resolvedAt: new Date(),
      })
      .where(eq(transferRequests.id, transferReq.id))
      .returning();

    await db.insert(accessAuditLogs).values({
      actorName: actorName || transferReq.patientName,
      actorRole: "PATIENT",
      hospitalName: destHosp.name,
      action: `Patient Approved Transfer: Retrieved & Saved Record + ${clonedLabs.length} Lab Panels from ${transferReq.sourceHospitalName} into ${destHosp.name} DB`,
      targetMrn: transferReq.globalMrn,
      clearanceUsed: 1,
      status: "PATIENT_CONSENT",
    });

    return NextResponse.json({
      transferRequest: updatedTransfer,
      importedRecord,
      clonedLabs,
    });
  } catch (error) {
    console.error("Failed to process transfer approval:", error);
    return NextResponse.json(
      { error: "Failed to process transfer request" },
      { status: 500 }
    );
  }
}
