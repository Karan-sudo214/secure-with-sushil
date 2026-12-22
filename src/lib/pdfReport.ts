import { jsPDF } from 'jspdf';
import {
  CALCULATOR_DISCLAIMER,
  CALCULATOR_LABELS,
  type CalculatorTabId,
} from '../shared/calculators.ts';
import type { PracticeSettings } from '../shared/types.ts';

export interface PdfReportRow {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface PdfReportPayload {
  calculatorType: CalculatorTabId;
  headlineLabel: string;
  headlineValue: string;
  summaryRows: PdfReportRow[];
  detailRows?: PdfReportRow[];
  notes: string[];
  settings: PracticeSettings;
}

function pdfSafeText(str: string): string {
  // jsPDF standard Helvetica handles ASCII reliably; replace ₹ with "Rs. " for crisp PDF output
  return str.replace(/₹/g, 'Rs. ').replace(/–/g, '-').replace(/—/g, '-').replace(/’/g, "'");
}

export function downloadCalculationPdf(payload: PdfReportPayload): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;

  // Midnight navy header band
  doc.setFillColor(8, 16, 32);
  doc.rect(0, 0, pageWidth, 108, 'F');

  // Gold hairline accent
  doc.setFillColor(201, 169, 110);
  doc.rect(0, 108, pageWidth, 3, 'F');

  doc.setTextColor(223, 196, 140);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SECURE WITH SUSHIL  |  ILLUSTRATIVE REPORT', margin, 38);

  doc.setTextColor(250, 248, 244);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(20);
  doc.text(pdfSafeText(CALCULATOR_LABELS[payload.calculatorType]), margin, 68);

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(9.5);
  const dateLabel = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc.text(pdfSafeText(`Generated on ${dateLabel}  |  Educational Estimate Only`), margin, 89);

  // Highlight metric card
  let y = 136;
  doc.setFillColor(241, 239, 234);
  doc.roundedRect(margin, y, contentWidth, 64, 6, 6, 'F');
  doc.setDrawColor(201, 169, 110);
  doc.setLineWidth(1);
  doc.roundedRect(margin, y, contentWidth, 64, 6, 6, 'S');

  doc.setTextColor(120, 95, 50);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(pdfSafeText(payload.headlineLabel.toUpperCase()), margin + 18, y + 24);

  doc.setTextColor(8, 16, 32);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.text(pdfSafeText(payload.headlineValue), margin + 18, y + 48);

  y += 88;

  // Breakdown section
  const renderRows = (title: string, rows: PdfReportRow[]) => {
    if (!rows.length) return;
    if (y > pageHeight - 160) {
      doc.addPage();
      y = 50;
    }
    doc.setTextColor(8, 16, 32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(pdfSafeText(title), margin, y);
    y += 10;

    doc.setDrawColor(201, 169, 110);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;

    for (const row of rows) {
      if (y > pageHeight - 90) {
        doc.addPage();
        y = 50;
      }
      if (row.highlight) {
        doc.setFillColor(250, 248, 244);
        doc.rect(margin - 4, y - 12, contentWidth + 8, 20, 'F');
      }
      doc.setFont('helvetica', row.highlight ? 'bold' : 'normal');
      doc.setFontSize(10);
      doc.setTextColor(55, 68, 88);
      const labelLines = doc.splitTextToSize(pdfSafeText(row.label), contentWidth * 0.56);
      doc.text(labelLines, margin, y);

      doc.setTextColor(8, 16, 32);
      const valLines = doc.splitTextToSize(pdfSafeText(row.value), contentWidth * 0.4);
      doc.text(valLines, pageWidth - margin, y, { align: 'right' });

      const lineCount = Math.max(labelLines.length, valLines.length);
      y += lineCount * 14 + 8;
    }
    y += 10;
  };

  renderRows('Estimate Breakdown', payload.summaryRows);
  if (payload.detailRows && payload.detailRows.length > 0) {
    renderRows('Inputs & Additional Details', payload.detailRows);
  }

  // Notes & assumptions
  if (payload.notes.length > 0) {
    if (y > pageHeight - 150) {
      doc.addPage();
      y = 50;
    }
    doc.setTextColor(8, 16, 32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Key Notes & Assumptions', margin, y);
    y += 10;
    doc.setDrawColor(201, 169, 110);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(70, 84, 105);
    for (const note of payload.notes) {
      const wrapped = doc.splitTextToSize(pdfSafeText(`- ${note}`), contentWidth);
      if (y + wrapped.length * 13 > pageHeight - 110) {
        doc.addPage();
        y = 50;
      }
      doc.text(wrapped, margin, y);
      y += wrapped.length * 13 + 5;
    }
  }

  // Advisor Contact & Verbatim Disclaimer footer
  const footerY = Math.max(y + 18, pageHeight - 115);
  if (footerY > pageHeight - 95) {
    doc.addPage();
  }
  const fy = Math.min(Math.max(y + 18, pageHeight - 115), pageHeight - 115);
  doc.setDrawColor(220, 224, 232);
  doc.line(margin, fy, pageWidth - margin, fy);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(8, 16, 32);
  const ig = payload.settings.instagramHandle
    ? `  |  Instagram: @${payload.settings.instagramHandle.replace(/^@+/, '')}`
    : '';
  doc.text(
    pdfSafeText(
      `Guidance Contact: ${payload.settings.advisorName}  |  Call/WhatsApp: ${payload.settings.phoneDisplay}${ig}`,
    ),
    margin,
    fy + 16,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(100, 116, 139);
  const discLines = doc.splitTextToSize(pdfSafeText(CALCULATOR_DISCLAIMER), contentWidth);
  doc.text(discLines, margin, fy + 32);

  const fileSlug = `secure-with-sushil-${payload.calculatorType}-report.pdf`;
  doc.save(fileSlug);
}
