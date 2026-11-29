import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { type StoredOrder, type StoredRefill } from '../types/smm';
import {
  fetchBatchRefillStatus,
  requestBatchRefill,
  requestOrderRefill,
} from '../lib/smmApi';
import { StatusIndicator } from './StatusIndicator';

interface RefillViewProps {
  tab: 'request' | 'history';
  orders: StoredOrder[];
  refills: StoredRefill[];
  onSaveRefill: (refill: {
    refillId: number;
    orderId: number;
    serviceName: string;
    status: string;
  }) => Promise<void>;
  onUpdateRefillStatus: (refillId: number, status: string) => Promise<void>;
  onSwitchTab: (tab: 'request' | 'history') => void;
}

export function RefillView({
  tab,
  orders,
  refills,
  onSaveRefill,
  onUpdateRefillStatus,
  onSwitchTab,
}: RefillViewProps) {
  const [manualIds, setManualIds] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const eligibleOrders = orders.filter((o) => o.canRefill);

  const handleManualRefill = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const ids = manualIds
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s))
      .slice(0, 100);

    if (ids.length === 0) {
      setFeedback({ type: 'error', text: 'Masukkan 1–100 ID order numerik dipisah koma.' });
      return;
    }

    setSubmitting(true);
    try {
      if (ids.length === 1) {
        const orderId = Number(ids[0]);
        const res = await requestOrderRefill(orderId);
        if (res.refill) {
          const ord = orders.find((o) => o.orderId === orderId);
          await onSaveRefill({
            refillId: res.refill,
            orderId,
            serviceName: ord?.serviceName || `Order #${orderId}`,
            status: 'Pending',
          });
          setFeedback({
            type: 'success',
            text: `Refill berhasil diajukan (Refill ID #${res.refill}).`,
          });
        }
      } else {
        const res = await requestBatchRefill(ids);
        let okCount = 0;
        for (const item of res) {
          if (typeof item.refill === 'number') {
            const ord = orders.find((o) => o.orderId === item.order);
            await onSaveRefill({
              refillId: item.refill,
              orderId: item.order,
              serviceName: ord?.serviceName || `Order #${item.order}`,
              status: 'Pending',
            });
            okCount += 1;
          }
        }
        setFeedback({
          type: 'success',
          text: `${okCount} dari ${ids.length} order berhasil diajukan refill.`,
        });
      }
      setManualIds('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim permintaan refill.';
      setFeedback({
        type: 'error',
        text: msg,
      });
      toast.error('Permintaan refill gagal', { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderRefillClick = async (ord: StoredOrder) => {
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await requestOrderRefill(ord.orderId);
      if (res.refill) {
        await onSaveRefill({
          refillId: res.refill,
          orderId: ord.orderId,
          serviceName: ord.serviceName,
          status: 'Pending',
        });
        setFeedback({
          type: 'success',
          text: `Permintaan refill order #${ord.orderId} dikirim (Refill ID #${res.refill}).`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Refill ditolak oleh provider.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncRefills = async () => {
    const ids = refills
      .filter((r) => r.status !== 'Completed')
      .map((r) => r.refillId)
      .slice(0, 100);
    if (ids.length === 0) return;

    setSyncing(true);
    setFeedback(null);
    try {
      const res = await fetchBatchRefillStatus(ids);
      let updated = 0;
      for (const item of res) {
        if (typeof item.status === 'string') {
          await onUpdateRefillStatus(item.refill, item.status);
          updated += 1;
        }
      }
      setFeedback({ type: 'success', text: `${updated} status refill diperbarui.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal sinkronisasi status refill.',
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {tab === 'request' ? 'Permintaan Refill' : 'Riwayat Refill'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Ajukan isi ulang (<code className="font-mono text-xs">action=refill</code>) dan cek progresnya (<code className="font-mono text-xs">action=refill_status</code>) untuk layanan bergaransi.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => onSwitchTab('request')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'request'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Permintaan Refill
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
            Riwayat Refill ({refills.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`border rounded-xl p-4 text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900/70 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900/70 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {tab === 'request' ? (
        <div className="space-y-6">
          <form
            onSubmit={handleManualRefill}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Ajukan Refill Berdasarkan ID Order
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Masukkan 1 ID atau banyak ID order dipisah koma (maksimal 100 ID sekali kirim).
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={manualIds}
                onChange={(e) => setManualIds(e.target.value)}
                placeholder="Contoh: 23501 atau 23501,23502"
                className="flex-1 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                {submitting ? 'Mengirim...' : 'Kirim Permintaan Refill'}
              </button>
            </div>
          </form>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pesanan Bergaransi Refill ({eligibleOrders.length})
              </h2>
            </div>
            {eligibleOrders.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada order tersimpan yang memiliki flag <code className="font-mono">refill: true</code>.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {eligibleOrders.map((ord) => (
                  <div key={ord.docId} className="px-6 py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        Order #{ord.orderId} · Garansi {ord.refillDays || 30} hari
                      </p>
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{ord.serviceName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{ord.link}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleOrderRefillClick(ord)}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/70 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Refill Sekarang
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Daftar Permintaan Refill</h2>
            <button
              type="button"
              onClick={() => void handleSyncRefills()}
              disabled={syncing || refills.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Cek Status Batch
            </button>
          </div>
          {refills.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Belum ada riwayat permintaan refill.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {refills.map((r) => (
                <div key={r.docId} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      Refill #{r.refillId} · Order #{r.orderId}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{r.serviceName}</div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 tabular-nums mt-0.5">
                      {new Date(r.createdAtMs).toLocaleString('id-ID')}
                    </div>
                  </div>
                  <StatusIndicator status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
