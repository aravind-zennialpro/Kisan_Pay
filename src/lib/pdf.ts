import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CalculationRecord } from '../types';
import { formatWeight } from './utils';
import { toast } from 'sonner';

// Helper to format currency specifically for PDF to avoid symbol rendering issues
const formatPDFCurrency = (amount: number) => {
  return `Rs. ${Math.round(amount).toLocaleString('en-IN')}`;
};

export const generateCalculationPDF = (result: CalculationRecord) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  
  // Modern Header Design
  // Background bar for header
  doc.setFillColor(16, 185, 129); // Primary Green
  doc.rect(0, 0, pageWidth, 45, 'F');
  
  doc.setFontSize(26);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('KISAN PAY', margin, 28);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Digital Payment Receipt', margin, 36);
  
  // Receipt Info (Right aligned in header)
  doc.setFontSize(9);
  const dateStr = new Date(result.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = new Date(result.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  
  doc.text(`Date: ${dateStr}`, pageWidth - margin, 22, { align: 'right' });
  doc.text(`Time: ${timeStr}`, pageWidth - margin, 28, { align: 'right' });
  doc.text(`ID: ${result.id?.substring(0, 10).toUpperCase() || 'KP-' + Date.now().toString().slice(-6)}`, pageWidth - margin, 34, { align: 'right' });

  // Crop Title Section
  doc.setTextColor(31, 41, 55); // Slate 800
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`CROP: ${result.cropName.toUpperCase()}`, margin, 60);
  
  // Summary Table
  const tableData = [
    ['Total Weight', formatWeight(result.totalWeight)],
    ['Rate (per 100kg)', formatPDFCurrency(result.rate)],
    ['Total Bags (70kg)', `${result.bags} Bags`],
    ['Deduction Applied', `-${result.deductionApplied} kg`],
    ['Final Weight', formatWeight(result.finalWeight)],
    ['Gross Amount', formatPDFCurrency(result.totalAmount)],
    ['Labour Charges', `-${formatPDFCurrency(result.labourCharges)}`],
    ['Tractor Charges', `-${formatPDFCurrency(result.tractorCharges)}`],
    ['Cash Cutting Fee', `-${formatPDFCurrency(result.cashCut)}`],
  ];

  autoTable(doc, {
    startY: 70,
    margin: { left: margin, right: margin },
    head: [['PARTICULARS', 'AMOUNT / VALUE']],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 10,
      cellPadding: 6,
      font: 'helvetica',
      lineColor: [229, 231, 235], // Slate 200
      lineWidth: 0.1,
      textColor: [55, 65, 81], // Slate 700
    },
    headStyles: {
      fillColor: [243, 244, 246], // Slate 100
      textColor: [75, 85, 99], // Slate 600
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 100 },
      1: { halign: 'right', fontStyle: 'bold', textColor: [17, 24, 39] } // Slate 900
    },
    alternateRowStyles: {
      fillColor: [255, 255, 255]
    }
  });

  // Final Payable Section (Modern Box)
  const finalY = (doc as any).lastAutoTable.finalY + 15;
  
  // Box shadow effect (light grey rect)
  doc.setFillColor(243, 244, 246);
  doc.roundedRect(margin + 1, finalY + 1, pageWidth - (margin * 2), 28, 4, 4, 'F');
  
  // Main box
  doc.setFillColor(240, 253, 244); // Light Green bg
  doc.setDrawColor(16, 185, 129); // Green border
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, finalY, pageWidth - (margin * 2), 28, 4, 4, 'FD');
  
  doc.setFontSize(12);
  doc.setTextColor(21, 128, 61); // Dark Green
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL PAYABLE AMOUNT', margin + 12, finalY + 17);
  
  doc.setFontSize(20);
  doc.text(formatPDFCurrency(result.finalPayable), pageWidth - margin - 12, finalY + 17, { align: 'right' });

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175); // Slate 400
  doc.setFont('helvetica', 'normal');
  const footerY = 280;
  doc.text('This is a computer-generated receipt and does not require a physical signature.', pageWidth / 2, footerY, { align: 'center' });
  doc.text('Thank you for choosing KISAN PAY - Empowering Farmers Digitally', pageWidth / 2, footerY + 5, { align: 'center' });

  doc.save(`KISAN_PAY_${result.cropName}_${new Date().getTime()}.pdf`);
  toast.success("Professional Receipt Downloaded!");
};
