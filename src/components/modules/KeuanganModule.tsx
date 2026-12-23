import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Printer, Download, Wallet, AlertTriangle, TrendingUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { createDocument, listCollection, listScopedForRole, logActivity, updateDocument } from '../../lib/db.ts';
import { exportKuitansiPDF, exportToExcel } from '../../lib/exportUtils.ts';
import { formatRupiah, formatTanggal, todayISO } from '../../lib/constants.ts';
import type { Pembayaran, Santri, TransaksiKeuangan } from '../../types/index.ts';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  EmptyState,
  Field,
  inputCls,
  LoadingRows,
  Modal,
  PageHeader,
  StatCard,
  StatusText,
} from '../ui/DataPrimitives.tsx';

export const KeuanganModule: React.FC = () => {
  const { profile, effectiveRole, settings, notify } = useAuth();
  const [tab, setTab] = useState<'tagihan' | 'tunggakan' | 'kas'>('tagihan');
  const [loading, setLoading] = useState(true);

  const [pembayaran, setPembayaran] = useState<Pembayaran[]>([]);
  const [transaksi, setTransaksi] = useState<TransaksiKeuangan[]>([]);
  const [santri, setSantri] = useState<Santri[]>([]);

  const [payModal, setPayModal] = useState(false);
  const [payForm, setPayForm] = useState({
    santriId: '',
    jenis: 'SPP Asrama' as Pembayaran['jenis'],
    periode: 'Desember 2026',
    nominal: settings.nominalSppDefault || 750000,
    dibayar: settings.nominalSppDefault || 750000,
    metode: 'Transfer Bank',
    keterangan: '',
  });

  const [trxModal, setTrxModal] = useState(false);
  const [trxForm, setTrxForm] = useState({
    tanggal: todayISO(),
    tipe: 'Pemasukan' as TransaksiKeuangan['tipe'],
    kategori: 'SPP Asrama',
    uraian: '',
    nominal: 0,
    metode: 'Transfer Bank',
  });

  const canManage = ['superadmin', 'bendahara'].includes(effectiveRole);
  const canViewKas = ['superadmin', 'pimpinan', 'bendahara'].includes(effectiveRole);

  const loadData = useCallback(async () => {
    if (!profile?.uid) return;
    setLoading(true);
    try {
      const [pData, tData, sData] = await Promise.all([
        listScopedForRole<Pembayaran>('pembayaran', effectiveRole, profile.uid, 250),
        canViewKas ? listCollection<TransaksiKeuangan>('transaksi_keuangan', [], 200) : Promise.resolve([]),
        listScopedForRole<Santri>('santri', effectiveRole, profile.uid, 200),
      ]);
      setPembayaran(pData);
      setTransaksi(tData);
      setSantri(sData);
    } catch {
      notify('Gagal memuat data keuangan.', 'error');
    } finally {
      setLoading(false);
    }
  }, [canViewKas, effectiveRole, notify, profile?.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = santri.find((x) => x.id === payForm.santriId);
    if (!s) { notify('Pilih santri.', 'error'); return; }
    const nominal = Number(payForm.nominal) || 0;
    const dibayar = Number(payForm.dibayar) || 0;
    const status: Pembayaran['status'] = dibayar >= nominal ? 'Lunas' : dibayar > 0 ? 'Sebagian' : 'Belum Lunas';
    const kodeKuitansi = `KWT-${todayISO().replace(/-/g, '')}-${String(Math.floor(Math.random() * 900) + 100)}`;

    try {
      await createDocument('pembayaran', {
        kodeKuitansi,
        santriId: s.id!,
        nis: s.nis,
        namaSantri: s.namaLengkap,
        kelas: s.kelas,
        jenis: payForm.jenis,
        periode: payForm.periode,
        nominal,
        dibayar,
        status,
        metode: dibayar > 0 ? payForm.metode : '-',
        tanggalBayar: dibayar > 0 ? todayISO() : '',
        bendaharaNama: profile?.displayName || '',
        keterangan: payForm.keterangan || `${payForm.jenis} ${payForm.periode}`,
        waliUid: s.waliUid || '',
        santriUid: s.santriUid || '',
      });
      if (dibayar > 0) {
        await createDocument('transaksi_keuangan', {
          kode: `TRX-${Date.now().toString().slice(-5)}`,
          tanggal: todayISO(),
          tipe: 'Pemasukan',
          kategori: payForm.jenis,
          uraian: `Pembayaran ${payForm.jenis} — ${s.namaLengkap} (${payForm.periode})`,
          nominal: dibayar,
          metode: payForm.metode,
          pencatat: profile?.displayName || '',
        });
      }
      await logActivity(profile?.displayName || '', effectiveRole, 'PEMBAYARAN', 'Keuangan', `${s.namaLengkap} — ${formatRupiah(dibayar)}`);
      notify('Data pembayaran tersimpan.', 'success');
      setPayModal(false);
      await loadData();
    } catch {
      notify('Gagal menyimpan pembayaran.', 'error');
    }
  };

  const handleLunasi = async (p: Pembayaran) => {
    if (!p.id) return;
    try {
      const sisa = Math.max(0, p.nominal - p.dibayar);
      await updateDocument('pembayaran', p.id, {
        dibayar: p.nominal,
        status: 'Lunas',
        tanggalBayar: todayISO(),
        metode: 'Transfer Bank',
        bendaharaNama: profile?.displayName || '',
      });
      if (sisa > 0) {
        await createDocument('transaksi_keuangan', {
          kode: `TRX-${Date.now().toString().slice(-5)}`,
          tanggal: todayISO(),
          tipe: 'Pemasukan',
          kategori: p.jenis,
          uraian: `Pelunasan ${p.jenis} — ${p.namaSantri} (${p.periode})`,
          nominal: sisa,
          metode: 'Transfer Bank',
          pencatat: profile?.displayName || '',
        });
      }
      notify(`Tagihan ${p.namaSantri} dilunasi.`, 'success');
      await loadData();
    } catch {
      notify('Gagal melunasi tagihan.', 'error');
    }
  };

  const handleSaveTrx = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDocument('transaksi_keuangan', {
        kode: `TRX-${Date.now().toString().slice(-5)}`,
        tanggal: trxForm.tanggal,
        tipe: trxForm.tipe,
        kategori: trxForm.kategori,
        uraian: trxForm.uraian,
        nominal: Number(trxForm.nominal) || 0,
        metode: trxForm.metode,
        pencatat: profile?.displayName || '',
      });
      notify('Transaksi kas berhasil dicatat.', 'success');
      setTrxModal(false);
      await loadData();
    } catch {
      notify('Gagal mencatat transaksi kas.', 'error');
    }
  };

  const totalMasuk = transaksi.filter((t) => t.tipe === 'Pemasukan').reduce((a, b) => a + b.nominal, 0);
  const totalKeluar = transaksi.filter((t) => t.tipe === 'Pengeluaran').reduce((a, b) => a + b.nominal, 0);
  const totalTunggakan = pembayaran.reduce((a, b) => a + Math.max(0, b.nominal - b.dibayar), 0);
  const displayPayments = tab === 'tunggakan' ? pembayaran.filter((p) => p.status !== 'Lunas') : pembayaran;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Keuangan Asrama"
        subtitle="Tagihan SPP asrama, uang makan, kegiatan, tunggakan, buku kas, dan cetak kuitansi PDF."
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                exportToExcel(
                  'Laporan_Keuangan_LQBS.xlsx',
                  'Pembayaran',
                  pembayaran.map((p) => ({
                    Kuitansi: p.kodeKuitansi || '',
                    Santri: p.namaSantri,
                    Jenis: p.jenis,
                    Periode: p.periode,
                    Tagihan: p.nominal,
                    Dibayar: p.dibayar,
                    Status: p.status,
                  })),
                )
              }
              className={btnSecondaryCls}
            >
              <Download className="w-4 h-4" /> Excel
            </button>
            {canManage && (
              <>
                <button type="button" onClick={() => setTrxModal(true)} className={btnSecondaryCls}>
                  <Plus className="w-4 h-4" /> Catat Kas
                </button>
                <button type="button" onClick={() => { setPayForm({ ...payForm, santriId: santri[0]?.id || '' }); setPayModal(true); }} className={btnPrimaryCls}>
                  <Plus className="w-4 h-4" /> Input Pembayaran
                </button>
              </>
            )}
          </>
        }
      />

      {canViewKas && (
        <div className="grid sm:grid-cols-3 gap-4">
          <StatCard label="Total Pemasukan Kas" value={formatRupiah(totalMasuk)} accent="emerald" icon={<TrendingUp className="w-4 h-4" />} />
          <StatCard label="Saldo Kas Saat Ini" value={formatRupiah(totalMasuk - totalKeluar)} subtext={`Pengeluaran ${formatRupiah(totalKeluar)}`} accent="navy" icon={<Wallet className="w-4 h-4" />} />
          <StatCard label="Total Tunggakan Santri" value={formatRupiah(totalTunggakan)} subtext={`${pembayaran.filter((p) => p.status !== 'Lunas').length} tagihan`} accent="red" icon={<AlertTriangle className="w-4 h-4" />} />
        </div>
      )}

      <div className="flex gap-1 p-1 bg-[#EBF0EE] rounded-lg w-fit">
        <button type="button" onClick={() => setTab('tagihan')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'tagihan' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>Pembayaran & Tagihan</button>
        <button type="button" onClick={() => setTab('tunggakan')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'tunggakan' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>Daftar Tunggakan</button>
        {canViewKas && <button type="button" onClick={() => setTab('kas')} className={`px-3.5 py-1.5 text-xs font-medium rounded-md ${tab === 'kas' ? 'bg-white text-[#0B2A4A] shadow-xs' : 'text-[#52655F]'}`}>Buku Kas Umum</button>}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl"><LoadingRows /></div>
      ) : tab === 'kas' && canViewKas ? (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          {transaksi.length === 0 ? (
            <EmptyState title="Belum Ada Transaksi Kas" description="Catat pemasukan atau pengeluaran kas operasional asrama." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">Kategori & Uraian</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3">Pencatat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {transaksi.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 text-xs font-mono tabular-nums">{formatTanggal(t.tanggal)}</td>
                    <td className="px-4 py-3 text-xs font-mono">{t.kode || '-'}</td>
                    <td className="px-4 py-3"><StatusText label={t.tipe} tone={t.tipe === 'Pemasukan' ? 'success' : 'danger'} /></td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-[#0B2A4A]">{t.kategori}</div>
                      <div className="text-xs text-[#52655F]">{t.uraian}</div>
                    </td>
                    <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${t.tipe === 'Pemasukan' ? 'text-[#046C4E]' : 'text-red-700'}`}>
                      {t.tipe === 'Pemasukan' ? '+' : '-'}{formatRupiah(t.nominal)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#52655F]">{t.pencatat || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E0E7E4] rounded-xl overflow-x-auto">
          {displayPayments.length === 0 ? (
            <EmptyState title="Tidak Ada Data Tagihan" description="Data pembayaran santri akan muncul di sini." />
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8F7] border-b border-[#E0E7E4] text-xs font-semibold text-[#334640]">
                <tr>
                  <th className="px-4 py-3">Kuitansi</th>
                  <th className="px-4 py-3">Santri</th>
                  <th className="px-4 py-3">Jenis & Periode</th>
                  <th className="px-4 py-3 text-right">Tagihan</th>
                  <th className="px-4 py-3 text-right">Dibayar</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F0]">
                {displayPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono text-xs">{p.kodeKuitansi || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0B2A4A]">{p.namaSantri}</div>
                      <div className="text-xs text-[#647872]">{p.kelas || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-[#11221D]">{p.jenis}</div>
                      <div className="text-[#647872]">{p.periode}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{formatRupiah(p.nominal)}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#046C4E] font-medium">{formatRupiah(p.dibayar)}</td>
                    <td className="px-4 py-3">
                      <StatusText label={p.status} tone={p.status === 'Lunas' ? 'success' : p.status === 'Sebagian' ? 'warning' : 'danger'} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {canManage && p.status !== 'Lunas' && (
                          <button type="button" onClick={() => handleLunasi(p)} className="px-2 py-1 text-xs rounded-md bg-emerald-50 text-[#046C4E] border border-emerald-200 hover:bg-emerald-100">
                            Lunasi
                          </button>
                        )}
                        <button type="button" onClick={() => exportKuitansiPDF(p, settings)} className="p-1.5 rounded-lg text-[#0B2A4A] hover:bg-[#EEF2F0]" title="Cetak Kuitansi PDF">
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modal Input Pembayaran */}
      <Modal open={payModal} onClose={() => setPayModal(false)} title="Input Tagihan / Pembayaran" maxWidth="max-w-lg">
        <form onSubmit={handleSavePayment} className="space-y-3.5">
          <Field label="Santri" required>
            <select className={inputCls} value={payForm.santriId} onChange={(e) => setPayForm({ ...payForm, santriId: e.target.value })} required>
              <option value="">-- Pilih Santri --</option>
              {santri.map((s) => <option key={s.id} value={s.id}>{s.namaLengkap} ({s.kelas})</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Jenis Pembayaran">
              <select className={inputCls} value={payForm.jenis} onChange={(e) => {
                const j = e.target.value as Pembayaran['jenis'];
                const def = j === 'SPP Asrama' ? settings.nominalSppDefault || 750000 : j === 'Uang Makan' ? settings.nominalMakanDefault || 550000 : settings.nominalKegiatanDefault || 150000;
                setPayForm({ ...payForm, jenis: j, nominal: def, dibayar: def });
              }}>
                <option value="SPP Asrama">SPP Asrama</option>
                <option value="Uang Makan">Uang Makan</option>
                <option value="Uang Kegiatan">Uang Kegiatan</option>
                <option value="Pembayaran Lainnya">Pembayaran Lainnya</option>
              </select>
            </Field>
            <Field label="Periode" required><input className={inputCls} value={payForm.periode} onChange={(e) => setPayForm({ ...payForm, periode: e.target.value })} required /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nominal Tagihan (Rp)"><input type="number" min={0} className={inputCls} value={payForm.nominal} onChange={(e) => setPayForm({ ...payForm, nominal: Number(e.target.value) })} /></Field>
            <Field label="Jumlah Dibayar (Rp)"><input type="number" min={0} className={inputCls} value={payForm.dibayar} onChange={(e) => setPayForm({ ...payForm, dibayar: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Metode Pembayaran">
            <select className={inputCls} value={payForm.metode} onChange={(e) => setPayForm({ ...payForm, metode: e.target.value })}>
              <option value="Transfer Bank">Transfer Bank</option>
              <option value="Tunai">Tunai</option>
              <option value="Virtual Account">Virtual Account</option>
            </select>
          </Field>
          <Field label="Keterangan"><input className={inputCls} value={payForm.keterangan} onChange={(e) => setPayForm({ ...payForm, keterangan: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setPayModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan</button></div>
        </form>
      </Modal>

      {/* Modal Kas */}
      <Modal open={trxModal} onClose={() => setTrxModal(false)} title="Catat Transaksi Buku Kas" maxWidth="max-w-md">
        <form onSubmit={handleSaveTrx} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal"><input type="date" className={inputCls} value={trxForm.tanggal} onChange={(e) => setTrxForm({ ...trxForm, tanggal: e.target.value })} /></Field>
            <Field label="Tipe">
              <select className={inputCls} value={trxForm.tipe} onChange={(e) => setTrxForm({ ...trxForm, tipe: e.target.value as TransaksiKeuangan['tipe'] })}>
                <option value="Pemasukan">Pemasukan</option>
                <option value="Pengeluaran">Pengeluaran</option>
              </select>
            </Field>
          </div>
          <Field label="Kategori" required><input className={inputCls} value={trxForm.kategori} onChange={(e) => setTrxForm({ ...trxForm, kategori: e.target.value })} required /></Field>
          <Field label="Uraian" required><textarea rows={2} className={inputCls} value={trxForm.uraian} onChange={(e) => setTrxForm({ ...trxForm, uraian: e.target.value })} required /></Field>
          <Field label="Nominal (Rp)" required><input type="number" min={0} className={inputCls} value={trxForm.nominal} onChange={(e) => setTrxForm({ ...trxForm, nominal: Number(e.target.value) })} required /></Field>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setTrxModal(false)} className={btnSecondaryCls}>Batal</button><button type="submit" className={btnPrimaryCls}>Simpan Transaksi</button></div>
        </form>
      </Modal>
    </div>
  );
};
