import jsPDF from "jspdf";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface QuoteLineItem {
  name: string;
  quantity: number;
  unitPrice: number | null;
}

interface Props {
  items: QuoteLineItem[];
  recipient?: string;
  filenamePrefix?: string;
}

const formatKes = (value: number) => `KES ${value.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;

export default function DownloadQuoteButton({ items, recipient, filenamePrefix = "Triple-A-Quote" }: Props) {
  const downloadQuote = () => {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const quoteId = `TA-${Date.now().toString(36).toUpperCase()}`;
    const left = 16;
    const right = 194;
    let y = 20;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(25, 82, 138);
    doc.text("TRIPLE A TECH SOLUTIONS", left, y);
    y += 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(70, 80, 90);
    doc.text("Security & Technology Solutions", left, y);
    y += 5;
    doc.text("info@tripleatechsolutions.co.ke  |  +254 112 860 205", left, y);
    y += 11;

    doc.setDrawColor(25, 82, 138);
    doc.setLineWidth(0.5);
    doc.line(left, y, right, y);
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(28, 35, 44);
    doc.text("PRODUCT QUOTATION", left, y);
    y += 8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(70, 80, 90);
    doc.text(`Reference: ${quoteId}`, left, y);
    doc.text(`Date: ${new Date().toLocaleDateString("en-KE")}`, right, y, { align: "right" });
    y += 6;
    if (recipient) {
      doc.text(`Prepared for: ${recipient}`, left, y);
      y += 7;
    }

    const drawTableHeader = () => {
      doc.setFillColor(25, 82, 138);
      doc.rect(left, y, right - left, 9, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text("Item", left + 3, y + 6);
      doc.text("Qty", 137, y + 6, { align: "right" });
      doc.text("Unit price", 164, y + 6, { align: "right" });
      doc.text("Line total", right - 3, y + 6, { align: "right" });
      y += 9;
    };

    drawTableHeader();
    doc.setFont("helvetica", "normal");
    doc.setTextColor(35, 42, 50);
    doc.setFontSize(9);
    let knownTotal = 0;
    let hasUnknownPrice = false;

    for (const item of items) {
      const nameLines = doc.splitTextToSize(item.name || "Requested item", 87) as string[];
      const rowHeight = Math.max(10, nameLines.length * 4.5 + 4);
      if (y + rowHeight > 265) {
        doc.addPage();
        y = 18;
        drawTableHeader();
      }
      doc.setDrawColor(220, 225, 230);
      doc.line(left, y + rowHeight, right, y + rowHeight);
      doc.text(nameLines, left + 3, y + 6);
      doc.text(String(item.quantity), 137, y + 6, { align: "right" });
      if (item.unitPrice == null || item.unitPrice <= 0) {
        hasUnknownPrice = true;
        doc.text("To be confirmed", 164, y + 6, { align: "right" });
        doc.text("—", right - 3, y + 6, { align: "right" });
      } else {
        const lineTotal = item.unitPrice * item.quantity;
        knownTotal += lineTotal;
        doc.text(formatKes(item.unitPrice), 164, y + 6, { align: "right" });
        doc.text(formatKes(lineTotal), right - 3, y + 6, { align: "right" });
      }
      y += rowHeight;
    }

    y += 7;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(25, 82, 138);
    doc.text("Total", 150, y, { align: "right" });
    doc.text(hasUnknownPrice ? "To be confirmed" : formatKes(knownTotal), right, y, { align: "right" });
    y += 12;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(70, 80, 90);
    const noteLines = doc.splitTextToSize(
      "Prices reflect current website listings. Delivery and payment arrangements will be confirmed by our team.",
      right - left,
    );
    doc.text(noteLines, left, y);
    y += noteLines.length * 4.5 + 6;
    doc.setFontSize(8);
    doc.text("This quotation does not include tax or payment account details.", left, y);
    doc.save(`${filenamePrefix}-${quoteId}.pdf`);
  };

  return (
    <Button type="button" variant="outline" onClick={downloadQuote} disabled={items.length === 0}>
      <FileDown className="w-4 h-4 mr-2" /> Download Quote PDF
    </Button>
  );
}