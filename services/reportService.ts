import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Sample, HoldCase, SampleStatus } from '../types';

const sanitizeForPDF = (text: string | undefined | null): string => {
  if (!text) return 'N/A';
  // Simple check to reverse Arabic text for basic PDF rendering
  const arabicPattern = /[\u0600-\u06FF]/;
  if (arabicPattern.test(text)) {
    return text.split(' ').reverse().join(' '); 
  }
  return text;
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('en-GB'); // DD/MM/YYYY
};

export const reportService = {
  
  // ==========================================
  // INVENTORY REPORTS
  // ==========================================
  exportInventoryToExcel(samples: Sample[], fileName: string = 'Inventory_Report') {
    try {
      if (!samples || samples.length === 0) {
        alert("No inventory data available.");
        return;
      }
      
      const data = samples.map(s => ({
        'Patient Name': s.patient_name,
        'Patient Code': s.patient_id,
        'Tube Type': s.tube_type,
        'Count': s.count,
        'Entry Date': formatDate(s.created_at),
        'Finished Date': s.status === SampleStatus.FINISHED ? formatDate(s.finished_at || s.created_at) : 'Not Finished',
        'Data Entry User': s.created_by,
        'Status': s.status,
        'Notes': s.notes
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
      XLSX.writeFile(wb, `${fileName}_${new Date().getTime()}.xlsx`);
    } catch (error) {
      console.error(error);
      alert("Export failed");
    }
  },

  exportInventoryToPDF(samples: Sample[], title: string = 'Inventory Report') {
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      
      doc.setFontSize(18);
      doc.text('Generations Genetics Labs - Inventory', 14, 20);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

      const headers = [['Name', 'Code', 'Tube', 'Count', 'Entry', 'Finished', 'User']];
      const data = samples.map(s => [
        sanitizeForPDF(s.patient_name),
        s.patient_id,
        s.tube_type,
        s.count.toString(),
        formatDate(s.created_at),
        s.status === SampleStatus.FINISHED ? formatDate(s.finished_at || s.created_at) : '-',
        sanitizeForPDF(s.created_by)
      ]);

      autoTable(doc, {
        head: headers,
        body: data,
        startY: 35,
        theme: 'grid',
        styles: { fontSize: 8, halign: 'center' },
        headStyles: { fillColor: [0, 86, 179] }
      });

      doc.save(`${title}.pdf`);
    } catch (error) {
      console.error(error);
      alert("PDF Gen failed");
    }
  },

  // ==========================================
  // HOLD REPORTS (Updated Columns)
  // Request: Patient Name + Code + Test + Center + Reason + File Status + Entry Date + Exit Date
  // ==========================================

  exportHoldToExcel(cases: HoldCase[], fileName: string = 'Hold_Report') {
    try {
      if (!cases || cases.length === 0) {
        alert("No hold cases available.");
        return;
      }

      const data = cases.map(c => ({
        'Patient Name': c.patient_name,
        'Code': c.patient_id,
        'Test Name': c.test_type,
        'Center Name': c.center_name,
        'Reason': c.status,
        'File Status': c.is_finished ? 'Finished' : 'Pending', // Added File Status
        'Entry Date': formatDate(c.created_at),
        'Exit Date': c.is_finished ? formatDate(c.finished_at) : 'Pending' // Added Exit Date
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Hold Cases');
      XLSX.writeFile(wb, `${fileName}_${new Date().getTime()}.xlsx`);
    } catch (error) {
      console.error(error);
      alert("Export failed");
    }
  },

  exportHoldToPDF(cases: HoldCase[], title: string = 'Hold Cases Report') {
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      
      doc.setFontSize(18);
      doc.text('Generations Genetics Labs - Hold Registry', 14, 20);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
      
      // Updated Headers to match request
      const headers = [['Name', 'Code', 'Test', 'Center', 'Reason', 'Status', 'Entry Date', 'Exit Date']];
      
      const data = cases.map(c => [
        sanitizeForPDF(c.patient_name),
        c.patient_id,
        sanitizeForPDF(c.test_type),
        sanitizeForPDF(c.center_name),
        c.status,
        c.is_finished ? 'Finished' : 'Pending',
        formatDate(c.created_at),
        c.is_finished ? formatDate(c.finished_at) : '-'
      ]);

      autoTable(doc, {
        head: headers,
        body: data,
        startY: 35,
        theme: 'striped',
        styles: { fontSize: 8, halign: 'center' },
        headStyles: { fillColor: [220, 38, 38] } // Red header for Hold
      });

      doc.save(`${title}.pdf`);
    } catch (error) {
      console.error(error);
      alert("PDF Gen failed");
    }
  }
};