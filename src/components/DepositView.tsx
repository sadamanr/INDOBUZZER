import { useState, type FormEvent } from 'react';
import { CheckCircle2, CreditCard, Download, QrCode } from 'lucide-react';
import { formatRupiah, type DepositStatus, type StoredDeposit } from '../types/smm';
import { downloadCsvFile, formatIsoDateForFilename } from '../lib/csvExport';
import { StatusIndicator } from './StatusIndicator';

interface DepositViewProps {
  isAdmin: boolean;
  internalBalance: number;
  tab: 'add' | 'history';
  balance: string | null;
  deposits: StoredDeposit[];
  onCreateDeposit: (dep: {
    depositId: string;
    method: string;
    amount: number;
    bonus: number;
    note: string;
  }) => Promise<void>;
  onUpdateDepositStatus: (docId: string, status: DepositStatus) => Promise<void>;
  onSwitchTab: (tab: 'add' | 'history') => void;
}

const DEPOSIT_METHODS = [
  { id: 'QRIS (Otomatis - Direkomendasikan)', fee: '0%', bonusPct: 0, min: 10000 },
  { id: 'Virtual Account BCA', fee: 'Rp 0', bonusPct: 0, min: 20000 },
  { id: 'Virtual Account BRI / Mandiri / BNI', fee: 'Rp 0', bonusPct: 0, min: 20000 },
  { id: 'Transfer Bank Manual', fee: '0%', bonusPct: 0, min: 50000 },
];

export function DepositView({
  isAdmin,
  internalBalance,
  tab,
  balance,
  deposits,
  onCreateDeposit,
  onUpdateDepositStatus,
  onSwitchTab,
}: DepositViewProps) {
  const [method, setMethod] = useState(DEPOSIT_METHODS[0].id);
  const [amount, setAmount] = useState('100000');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'Semua' | DepositStatus>('Semua');

  const selectedMethodInfo =
    DEPOSIT_METHODS.find((m) => m.id === method) || DEPOSIT_METHODS[0];
  const numericAmount = Math.max(0, Number(amount) || 0);
  const bonusAmount = Math.floor((numericAmount * selectedMethodInfo.bonusPct) / 100);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (numericAmount < 1000) return;
    setSubmitting(true);
    setCreatedId(null);
    const depositId = `DEP-${Date.now().toString().slice(-8)}`;
    try {
      await onCreateDeposit({
        depositId,
        method,
        amount: numericAmount,
        bonus: bonusAmount,
        note: note.trim(),
      });
      setCreatedId(depositId);
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDeposits = deposits.filter((d) =>
    filterStatus === 'Semua' ? true : d.status === filterStatus
  );

  const handleExportDepositsCsv = () => {
    if (filteredDeposits.length === 0) return;
    const headers = [
      'Deposit ID',
      'Tanggal Dibuat',
      'Metode Pembayaran',
      'Nominal (IDR)',
      'Bonus (IDR)',
      'Total Diterima (IDR)',
      'Status',
      'Catatan',
    ];
    const rows = filteredDeposits.map((dep) => [
      dep.depositId,
      new Date(dep.createdAtMs).toISOString(),
      dep.method,
      dep.amount,
      dep.bonus,
      dep.amount + dep.bonus,
      dep.status,
      dep.note,
    ]);
    downloadCsvFile(`riwayat-deposit-${formatIsoDateForFilename()}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {tab === 'add' ? 'Tambah Saldo (Deposit)' : 'Riwayat Deposit'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Agar proses top-up lebih cepat dan lancar, disarankan menggunakan metode{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">QRIS</span> atau{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">Virtual Account</span>.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => onSwitchTab('add')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'add'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Tambah Saldo
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('history')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'history'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Riwayat Deposit ({deposits.length})
          </button>
        </div>
      </div>

      {tab === 'add' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
          >
            {createdId && (
              <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/70 rounded-lg p-4 flex items-center justify-between gap-4 text-sm text-emerald-800 dark:text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Permintaan deposit <span className="font-mono font-semibold">{createdId}</span> dicatat. Selesaikan pembayaran pada panel BuzzerPanel Anda.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchTab('history')}
                  className="text-xs font-semibold underline shrink-0 cursor-pointer"
                >
                  Lihat Riwayat
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Metode Pembayaran
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              >
                {DEPOSIT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} (Min {formatRupiah(m.min)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nominal Deposit (IDR)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Catatan Referensi (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Top-up operasional mingguan"
                  className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[25000, 50000, 100000, 250000, 500000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="px-3 py-1.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 rounded-md transition-colors tabular-nums cursor-pointer"
                >
                  {formatRupiah(preset)}
                </button>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Saldo Diterima</p>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatRupiah(numericAmount + bonusAmount)}
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting || numericAmount < 1000}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4" />
                {submitting ? 'Menyimpan...' : 'Catat Pengajuan Deposit'}
              </button>
            </div>
          </form>

          <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
              <QrCode className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Panduan Top-Up Cepat</span>
            </div>
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <p>
                Saldo internal Anda:{' '}
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatRupiah(internalBalance)}
                </span>
              </p>
              {isAdmin && (
                <p>
                  Saldo API pusat:{' '}
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {balance !== null ? formatRupiah(balance) : '—'}
                  </span>
                </p>
              )}
              <p>
                BuzzerPanel API v2 tidak menyediakan endpoint pembuatan invoice deposit otomatis; top-up saldo dilakukan langsung melalui halaman Deposit resmi BuzzerPanel via <span className="font-medium text-slate-800 dark:text-slate-200">QRIS / Virtual Account</span>.
              </p>
              <p>
                Formulir ini mencatat riwayat rencana &amp; bukti top-up Anda di Firestore agar sinkron dengan laporan Riwayat Saldo.
              </p>
            </div>
          </aside>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['Semua', 'Pending', 'Success', 'Canceled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterStatus === st
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportDepositsCsv}
              disabled={filteredDeposits.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          {filteredDeposits.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Belum ada riwayat deposit</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Catat pengajuan deposit di tab Tambah Saldo untuk melacak histori top-up Anda.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">ID Deposit</th>
                    <th className="py-3 px-4">Metode</th>
                    <th className="py-3 px-4 text-right">Nominal</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredDeposits.map((dep) => (
                    <tr key={dep.docId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {dep.depositId}
                        <div className="text-slate-400 dark:text-slate-500 font-normal tabular-nums mt-0.5">
                          {new Date(dep.createdAtMs).toLocaleString('id-ID')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{dep.method}</div>
                        {dep.note && <div className="text-slate-500 dark:text-slate-400">{dep.note}</div>}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatRupiah(dep.amount)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusIndicator status={dep.status === 'Success' ? 'Completed' : dep.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        {dep.status === 'Pending' && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void onUpdateDepositStatus(dep.docId, 'Success')}
                              className="px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/70 rounded-md hover:bg-emerald-100 dark:hover:bg-emerald-950 cursor-pointer"
                            >
                              Tandai Lunas
                            </button>
                            <button
                              type="button"
                              onClick={() => void onUpdateDepositStatus(dep.docId, 'Canceled')}
                              className="px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/70 rounded-md hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
