import { jsPDF } from 'jspdf';
import { DetectedField, FieldVerifyResult } from '../types';

function maskMethodLabel(method: string, masked: boolean): string {
  if (!masked) return 'Not masked';
  if (method === 'black') return 'Solid black box';
  if (method === 'blur') return 'Blur';
  if (method === 'pixelate') return 'Pixelate';
  return method;
}

/**
 * Generates a single-page Minimal Navy audit PDF strictly WITHOUT raw sensitive values.
 */
export function downloadAuditReportPdf(params: {
  documentType: string;
  imageHash: string;
  fields: DetectedField[];
  verifyResults: FieldVerifyResult[];
  createdAt?: Date;
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const dateStr = (params.createdAt || new Date()).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // Navy Header Bar
  doc.setFillColor(10, 25, 47); // #0a192f
  doc.rect(0, 0, pageWidth, 72, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('SafeShare — Privacy Audit Report', 40, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(`Generated: ${dateStr}`, 40, 54);

  // Summary Card
  let y = 98;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(40, y, pageWidth - 80, 68, 6, 6, 'FD');

  const maskedCount = params.fields.filter((f) => f.masked).length;
  const passCount = params.verifyResults.filter((r) => r.status === 'PASS').length;
  const failCount = params.verifyResults.filter((r) => r.status === 'FAIL').length;
  const overallVerify =
    maskedCount === 0
      ? 'No regions masked'
      : failCount === 0
      ? `Passed (${passCount}/${maskedCount} verified)`
      : `Needs review (${failCount} failed)`;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Document Type:', 56, y + 22);
  doc.text('OCR Attack Test:', 56, y + 42);
  doc.text('Fields Masked:', 310, y + 22);
  doc.text('Document Hash:', 310, y + 42);

  doc.setFont('helvetica', 'normal');
  doc.text(params.documentType, 148, y + 22);
  doc.text(overallVerify, 148, y + 42);
  doc.text(`${maskedCount} of ${params.fields.length}`, 400, y + 22);
  doc.text(`${params.imageHash.slice(0, 16)}...`, 400, y + 42);

  // Fields Table Header
  y += 92;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Detected Fields & Verification Summary', 40, y);

  y += 14;
  doc.setFillColor(241, 245, 249);
  doc.rect(40, y, pageWidth - 80, 22, 'F');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('#', 48, y + 14);
  doc.text('Field Category', 70, y + 14);
  doc.text('Printed Label', 175, y + 14);
  doc.text('Format Check', 300, y + 14);
  doc.text('Masking', 395, y + 14);
  doc.text('Attack Test', 485, y + 14);

  y += 22;
  const verifyMap = new Map(params.verifyResults.map((r) => [r.field_id, r]));

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);

  const maxRows = 22;
  const rows = params.fields.slice(0, maxRows);

  rows.forEach((field, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(40, y, pageWidth - 80, 20, 'F');
    }
    const v = verifyMap.get(field.id);
    const attackLabel = v
      ? v.status === 'PASS'
        ? 'Pass'
        : v.status === 'FAIL'
        ? 'Fail'
        : 'Unmasked'
      : field.masked
      ? 'Pending'
      : 'Unmasked';

    doc.setTextColor(15, 23, 42);
    doc.text(String(idx + 1), 48, y + 13);
    doc.text(field.category.slice(0, 20), 70, y + 13);
    doc.text((field.printed_label || '-').slice(0, 22), 175, y + 13);
    doc.text(field.format_status, 300, y + 13);
    doc.text(maskMethodLabel(field.mask_method, field.masked), 395, y + 13);
    doc.text(attackLabel, 485, y + 13);

    y += 20;
  });

  // Privacy Guarantee Footer
  const footerY = doc.internal.pageSize.getHeight() - 48;
  doc.setDrawColor(226, 232, 240);
  doc.line(40, footerY - 12, pageWidth - 40, footerY - 12);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Privacy Guarantee: This audit report intentionally omits all raw sensitive values and original document images.',
    40,
    footerY
  );

  const safeDocSlug = params.documentType.replace(/[^A-Za-z0-9]+/g, '_');
  doc.save(`SafeShare_Audit_${safeDocSlug}.pdf`);
}
