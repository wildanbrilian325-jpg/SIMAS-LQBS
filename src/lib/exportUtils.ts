import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Pembayaran, Pengaturan } from '../types/index.ts';
import { formatRupiah, formatTanggal } from './constants.ts';

export function exportToExcel(filename: string, sheetName: string, rows: Record<string, unknown>[]) {
  const safeSheet = sheetName.slice(0, 31) || 'Data';
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, safeSheet);
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function parseExcelFile(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return [];
  const ws = wb.Sheets[firstSheet];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
}

export function exportTableToPDF(options: {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
  settings?: Pengaturan;
  orientation?: 'portrait' | 'landscape';
}) {
  const docPdf = new jsPDF({ orientation: options.orientation ?? 'landscape', unit: 'mm', format: 'a4' });
  const schoolName = options.settings?.namaLembaga ?? "SMK IT LAMPUNG QUR'ANIC BILINGUAL SCHOOL";
  const address = options.settings?.alamat ?? 'Bandar Lampung, Lampung';
  const pageWidth = docPdf.internal.pageSize.getWidth();

  docPdf.setFillColor(4, 108, 78);
  docPdf.rect(0, 0, pageWidth, 24, 'F');
  docPdf.setFillColor(184, 134, 11);
  docPdf.rect(0, 24, pageWidth, 1.5, 'F');

  docPdf.setTextColor(255, 255, 255);
  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(13);
  docPdf.text(schoolName, 14, 10);
  docPdf.setFont('helvetica', 'normal');
  docPdf.setFontSize(9);
  docPdf.text('SISTEM INFORMASI MANAJEMEN ASRAMA PESANTREN', 14, 15.5);
  docPdf.text(address, 14, 20.5);

  docPdf.setTextColor(17, 34, 29);
  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(12);
  docPdf.text(options.title, 14, 34);
  docPdf.setFont('helvetica', 'normal');
  docPdf.setFontSize(9);
  docPdf.text(
    `${options.subtitle ? options.subtitle + ' • ' : ''}Dicetak: ${formatTanggal(new Date().toISOString())}`,
    14,
    39.5,
  );

  autoTable(docPdf, {
    head: [options.headers],
    body: options.rows,
    startY: 44,
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [25, 38, 34] },
    headStyles: { fillColor: [4, 108, 78], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [244, 248, 246] },
    margin: { left: 14, right: 14 },
  });

  const finalName = options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`;
  docPdf.save(finalName);
}

export function exportKuitansiPDF(payment: Pembayaran, settings?: Pengaturan) {
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
  const w = docPdf.internal.pageSize.getWidth();
  const schoolName = settings?.namaLembaga ?? "SMK IT LAMPUNG QUR'ANIC BILINGUAL SCHOOL";

  docPdf.setFillColor(4, 108, 78);
  docPdf.rect(0, 0, w, 26, 'F');
  docPdf.setFillColor(184, 134, 11);
  docPdf.rect(0, 26, w, 1.5, 'F');

  docPdf.setTextColor(255, 255, 255);
  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(11);
  docPdf.text('KUITANSI PEMBAYARAN ASRAMA', 12, 10);
  docPdf.setFontSize(9);
  docPdf.setFont('helvetica', 'normal');
  docPdf.text(schoolName, 12, 16);
  docPdf.text(settings?.alamat ?? 'Bandar Lampung, Lampung', 12, 21.5);

  docPdf.setTextColor(17, 34, 29);
  docPdf.setFontSize(9.5);
  const startY = 38;
  const rows = [
    ['No. Kuitansi', payment.kodeKuitansi || payment.id || '-'],
    ['Nama Santri', `${payment.namaSantri}${payment.nis ? ` (${payment.nis})` : ''}`],
    ['Kelas', payment.kelas || '-'],
    ['Jenis Tagihan', payment.jenis],
    ['Periode', payment.periode],
    ['Total Tagihan', formatRupiah(payment.nominal)],
    ['Jumlah Dibayar', formatRupiah(payment.dibayar)],
    ['Sisa Tunggakan', formatRupiah(Math.max(0, payment.nominal - payment.dibayar))],
    ['Status', payment.status],
    ['Metode Pembayaran', payment.metode || 'Tunai / Transfer'],
    ['Tanggal Bayar', formatTanggal(payment.tanggalBayar)],
    ['Keterangan', payment.keterangan || '-'],
  ];

  autoTable(docPdf, {
    body: rows,
    startY,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 2.2 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42, textColor: [75, 92, 86] },
      1: { textColor: [17, 34, 29] },
    },
    margin: { left: 12, right: 12 },
  });

  const sigY = 128;
  docPdf.setFontSize(9);
  docPdf.text(`Bandar Lampung, ${formatTanggal(new Date().toISOString())}`, w - 65, sigY);
  docPdf.text('Bendahara Asrama', w - 65, sigY + 6);
  docPdf.setFont('helvetica', 'bold');
  docPdf.text(payment.bendaharaNama || 'Bendahara Pesantren', w - 65, sigY + 26);

  docPdf.setDrawColor(210, 220, 216);
  docPdf.line(12, sigY + 34, w - 12, sigY + 34);
  docPdf.setFont('helvetica', 'italic');
  docPdf.setFontSize(7.5);
  docPdf.setTextColor(100, 115, 110);
  docPdf.text('Bukti pembayaran sah diterbitkan oleh SIM Asrama SMK IT LQBS.', 12, sigY + 39);

  docPdf.save(`Kuitansi_${(payment.kodeKuitansi || payment.namaSantri).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
}
