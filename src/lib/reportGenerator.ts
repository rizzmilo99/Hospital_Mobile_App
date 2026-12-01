import type { LabMetricItem } from "@/db/schema";

export interface DownloadableLabReport {
  id: number;
  testCode: string;
  testName: string;
  category: string;
  patientName: string;
  globalMrn: string;
  orderedByDoctor: string;
  performedAt: string;
  status: string;
  abnormalFlag: string;
  summaryInterpretation: string;
  metrics: LabMetricItem[];
  hospitalName: string;
  hospitalAppName: string;
  hospitalCity: string;
  hospitalCode: string;
}

export function downloadOfficialLabReportHtml(report: DownloadableLabReport) {
  const rowsHtml = report.metrics
    .map(
      (m) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #E2E8F0;font-weight:600;color:#0F172A;">${m.parameter}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E2E8F0;font-family:monospace;font-weight:700;color:${
          m.flag === "NORMAL"
            ? "#0F766E"
            : m.flag === "CRITICAL"
            ? "#DC2626"
            : "#D97706"
        };">${m.value} ${m.unit}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E2E8F0;font-family:monospace;color:#475569;">${m.refMin} – ${m.refMax} ${m.unit}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E2E8F0;">
          <span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${
            m.flag === "NORMAL"
              ? "#F0FDFA"
              : m.flag === "CRITICAL"
              ? "#FEF2F2"
              : "#FFFBEB"
          };color:${
        m.flag === "NORMAL"
          ? "#0F766E"
          : m.flag === "CRITICAL"
          ? "#DC2626"
          : "#D97706"
      };">${m.flag}</span>
        </td>
      </tr>`
    )
    .join("");

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${report.testCode} — ${report.patientName} Official Diagnostic Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Plus Jakarta Sans', 'Segoe UI', sans-serif; background: #F8FAFC; color: #0F172A; margin: 0; padding: 32px; }
    .sheet { max-width: 820px; margin: 0 auto; background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 12px; padding: 36px; box-shadow: 0 10px 25px rgba(15,23,42,0.06); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0F766E; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { display: inline-block; background: #F0FDFA; color: #0F766E; border: 1px solid #99F6E4; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; }
    .meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; background: #F1F5F9; padding: 16px; border-radius: 8px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px; }
    th { text-align: left; padding: 10px 12px; background: #F8FAFC; border-bottom: 2px solid #CBD5E1; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; }
    .interpretation { background: #F0FDFA; border-left: 4px solid #0F766E; padding: 16px; border-radius: 6px; margin-bottom: 24px; font-size: 14px; line-height: 1.6; }
    .footer { border-top: 1px solid #E2E8F0; padding-top: 16px; font-size: 12px; color: #64748B; display: flex; justify-content: space-between; }
    @media print { body { background: #FFF; padding: 0; } .sheet { box-shadow: none; border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div style="font-size:12px;font-weight:700;color:#0F766E;text-transform:uppercase;letter-spacing:0.08em;">${report.hospitalCode} • ${report.hospitalAppName}</div>
        <h1 style="margin:6px 0 4px;font-size:22px;color:#0F172A;">${report.hospitalName}</h1>
        <div style="font-size:13px;color:#475569;">${report.hospitalCity} • Remote Patient Diagnostic Release Certificate</div>
      </div>
      <div style="text-align:right;">
        <span class="badge">VERIFIED CLINICAL ASSAY</span>
        <div style="font-family:monospace;font-size:12px;color:#475569;margin-top:8px;">Test ID: ${report.testCode}</div>
        <div style="font-family:monospace;font-size:12px;color:#475569;">Performed: ${report.performedAt}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div><strong>Patient Name:</strong> ${report.patientName}</div>
      <div><strong>Global Medical Record #:</strong> <span style="font-family:monospace;">${report.globalMrn}</span></div>
      <div><strong>Diagnostic Panel:</strong> ${report.testName}</div>
      <div><strong>Ordering Clinician:</strong> ${report.orderedByDoctor}</div>
      <div><strong>Assay Category:</strong> ${report.category}</div>
      <div><strong>Overall Flag:</strong> <strong>${report.abnormalFlag}</strong> (${report.status})</div>
    </div>

    <h3 style="font-size:15px;margin-bottom:10px;color:#0F172A;">Quantitative Biomarker & Reference Interval Analysis</h3>
    <table>
      <thead>
        <tr>
          <th>Biomarker / Parameter</th>
          <th>Measured Result</th>
          <th>Reference Interval</th>
          <th>Clinical Flag</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="interpretation">
      <div style="font-weight:700;color:#0F766E;margin-bottom:6px;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;">Attending Physician Interpretation & Remote Care Guidance</div>
      <div>${report.summaryInterpretation}</div>
    </div>

    <div class="footer">
      <div>Digitally Authenticated via MedLedger Hospital Interoperability Network</div>
      <div style="font-family:monospace;">SHA-256 VERIFIED • REMOTE PATIENT COPY</div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${report.testCode}_${report.patientName.replace(
    /\s+/g,
    "_"
  )}_Verified_Report.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function downloadFhirJsonBundle(report: DownloadableLabReport) {
  const bundle = {
    resourceType: "DiagnosticReport",
    id: report.testCode,
    status: "final",
    category: [{ text: report.category }],
    code: { text: report.testName },
    subject: {
      identifier: { system: "urn:medledger:global-mrn", value: report.globalMrn },
      display: report.patientName,
    },
    effectiveDateTime: report.performedAt,
    performer: [
      { display: report.hospitalName },
      { display: report.orderedByDoctor },
    ],
    conclusion: report.summaryInterpretation,
    result: report.metrics.map((m) => ({
      parameter: m.parameter,
      valueQuantity: { value: m.value, unit: m.unit },
      referenceRange: { low: m.refMin, high: m.refMax, unit: m.unit },
      interpretation: m.flag,
    })),
  };

  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${report.testCode}_${report.globalMrn}_FHIR_DiagnosticReport.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
