import { useMemo, useState, type FormEvent } from 'react';
import {
  Ban,
  Copy,
  Check,
  Download,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  formatRupiah,
  normalizeOrderStatus,
  type OrderStatus,
  type StoredOrder,
  type StoredRefill,
} from '../types/smm';
import {
  cancelSmmOrders,
  fetchBatchOrderStatus,
  fetchBatchRefillStatus,
  fetchOrderStatus,
  requestOrderRefill,
} from '../lib/smmApi';
import { downloadCsvFile, formatIsoDateForFilename } from '../lib/csvExport';
import { StatusIndicator } from './StatusIndicator';

interface OrdersViewProps {
  orders: StoredOrder[];
  refills: StoredRefill[];
  onSyncOrder: (
    orderId: number,
    updates: { status: OrderStatus; charge: number; startCount: number; remains: number }
  ) => Promise<void>;
  onImportOrder: (orderId: number, charge: number, startCount: number, remains: number, status: OrderStatus) => Promise<void>;
  onDeleteOrder: (docId: string) => Promise<void>;
  onSaveRefill: (refill: { refillId: number; orderId: number; serviceName: string; status: string }) => Promise<void>;
  onUpdateRefillStatus: (refillId: number, status: string) => Promise<void>;
  onGoToNewOrder: () => void;
}

export function OrdersView({
  orders,
  refills,
  onSyncOrder,
  onImportOrder,
  onDeleteOrder,
  onSaveRefill,
  onUpdateRefillStatus,
  onGoToNewOrder,
}: OrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [manualLookupInput, setManualLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [batchSyncing, setBatchSyncing] = useState(false);
  const [syncingRefills, setSyncingRefills] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Semua: orders.length,
      Pending: 0,
      Processing: 0,
      'In progress': 0,
      Completed: 0,
      Partial: 0,
      Canceled: 0,
    };
    for (const ord of orders) {
      const normalized = normalizeOrderStatus(ord.status);
      if (normalized in counts) {
        counts[normalized] += 1;
      }
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (
        statusFilter !== 'Semua' &&
        normalizeOrderStatus(ord.status).toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        return (
          String(ord.orderId).includes(q) ||
          ord.link.toLowerCase().includes(q) ||
          ord.serviceName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, searchQuery]);

  const handleCopyId = async (orderId: number) => {
    try {
      await navigator.clipboard.writeText(String(orderId));
      setCopiedId(orderId);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleManualLookup = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const ids = manualLookupInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s))
      .slice(0, 100);

    if (ids.length === 0) {
      setFeedback({ type: 'error', text: 'Masukkan satu atau beberapa ID order numerik dipisah koma.' });
      return;
    }

    setLookupLoading(true);
    try {
      if (ids.length === 1) {
        const idNum = Number(ids[0]);
        const res = await fetchOrderStatus(idNum);
        const status = normalizeOrderStatus(res.status);
        await onImportOrder(
          idNum,
          Number(res.charge || 0),
          Number(res.start_count || 0),
          Number(res.remains || 0),
          status
        );
        setFeedback({ type: 'success', text: `Order #${idNum} berhasil dicek (${status}) dan ditambahkan ke daftar.` });
      } else {
        const res = await fetchBatchOrderStatus(ids);
        let importedCount = 0;
        for (const [idStr, item] of Object.entries(res)) {
          if (item && !item.error) {
            const idNum = Number(idStr);
            await onImportOrder(
              idNum,
              Number(item.charge || 0),
              Number(item.start_count || 0),
              Number(item.remains || 0),
              normalizeOrderStatus(item.status)
            );
            importedCount += 1;
          }
        }
        setFeedback({
          type: 'success',
          text: `Berhasil memeriksa dan menyimpan ${importedCount} dari ${ids.length} order.`,
        });
      }
      setManualLookupInput('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memeriksa ID order.',
      });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSyncSingle = async (ord: StoredOrder) => {
    setFeedback(null);
    setActionBusyId(ord.orderId);
    try {
      const res = await fetchOrderStatus(ord.orderId);
      const nextStatus = normalizeOrderStatus(res.status);
      await onSyncOrder(ord.orderId, {
        status: nextStatus,
        charge: Number(res.charge ?? ord.charge),
        startCount: Number(res.start_count ?? ord.startCount),
        remains: Number(res.remains ?? ord.remains),
      });
      setFeedback({ type: 'success', text: `Status order #${ord.orderId} diperbarui: ${nextStatus}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal sinkronisasi status order.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSyncAllActive = async () => {
    setFeedback(null);
    const activeIds = orders
      .filter((o) => !['Completed', 'Partial', 'Canceled'].includes(o.status))
      .map((o) => o.orderId)
      .slice(0, 100);

    if (activeIds.length === 0) {
      setFeedback({ type: 'success', text: 'Semua order sudah berstatus final (Completed / Partial / Canceled).' });
      return;
    }

    setBatchSyncing(true);
    try {
      const results = await fetchBatchOrderStatus(activeIds);
      let updated = 0;
      for (const [idStr, item] of Object.entries(results)) {
        if (item && !item.error) {
          const idNum = Number(idStr);
          await onSyncOrder(idNum, {
            status: normalizeOrderStatus(item.status),
            charge: Number(item.charge || 0),
            startCount: Number(item.start_count || 0),
            remains: Number(item.remains || 0),
          });
          updated += 1;
        }
      }
      setFeedback({
        type: 'success',
        text: `Sinkronisasi batch selesai (${updated} order diperbarui via action=status).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal sinkronisasi batch.',
      });
    } finally {
      setBatchSyncing(false);
    }
  };

  const handleRefill = async (ord: StoredOrder) => {
    setFeedback(null);
    setActionBusyId(ord.orderId);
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
          text: `Permintaan refill untuk order #${ord.orderId} diterima (Refill ID #${res.refill}).`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengajukan refill.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancel = async (ord: StoredOrder) => {
    setFeedback(null);
    setActionBusyId(ord.orderId);
    try {
      const res = await cancelSmmOrders([ord.orderId]);
      const item = res[0];
      if (item && typeof item.cancel === 'object' && 'error' in item.cancel) {
        setFeedback({ type: 'error', text: item.cancel.error });
      } else {
        setFeedback({
          type: 'success',
          text: `Permintaan pembatalan order #${ord.orderId} dikirim ke provider.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membatalkan order.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSyncAllRefills = async () => {
    const ids = refills
      .filter((r) => r.status !== 'Completed')
      .map((r) => r.refillId)
      .slice(0, 100);
    if (ids.length === 0) return;

    setSyncingRefills(true);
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
      setFeedback({ type: 'success', text: `Status ${updated} permintaan refill diperbarui.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memeriksa status refill.',
      });
    } finally {
      setSyncingRefills(false);
    }
  };

  const handleExportOrdersCsv = () => {
    if (filteredOrders.length === 0) return;
    const headers = [
      'Order ID',
      'Tanggal Dibuat',
      'Service ID',
      'Nama Layanan',
      'Kategori',
      'Tipe',
      'Target Link',
      'Jumlah',
      'Rate per 1000 (IDR)',
      'Biaya (IDR)',
      'Start Count',
      'Sisa (Remains)',
      'Status',
      'Refill',
      'Cancel',
    ];
    const rows = filteredOrders.map((ord) => [
      ord.orderId,
      new Date(ord.createdAtMs).toISOString(),
      ord.serviceId,
      ord.serviceName,
      ord.category,
      ord.serviceType,
      ord.link,
      ord.quantity,
      ord.rate,
      ord.charge,
      ord.startCount,
      ord.remains,
      ord.status,
      ord.canRefill ? 'Ya' : 'Tidak',
      ord.canCancel ? 'Ya' : 'Tidak',
    ]);
    downloadCsvFile(`riwayat-pesanan-${formatIsoDateForFilename()}.csv`, headers, rows);
    setFeedback({
      type: 'success',
      text: `Berhasil mengekspor ${filteredOrders.length} data pesanan ke file CSV.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Riwayat &amp; Cek Status Order
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pantau status hingga 100 order sekaligus via <code className="font-mono text-xs">action=status</code>, ajukan refill, atau batalkan pesanan.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportOrdersCsv}
            disabled={filteredOrders.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleSyncAllActive}
            disabled={batchSyncing || orders.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${batchSyncing ? 'animate-spin' : ''}`} />
            Sinkronkan Status Aktif
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`border rounded-xl p-4 text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Manual Lookup + Search & Filter */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <form onSubmit={handleManualLookup} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={manualLookupInput}
            onChange={(e) => setManualLookupInput(e.target.value)}
            placeholder="Cek & impor ID order manual (contoh: 23501 atau 23501,23502,23503)"
            className="flex-1 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
          />
          <button
            type="submit"
            disabled={lookupLoading}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {lookupLoading ? 'Mengecek...' : 'Cek & Simpan ID'}
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari ID order, link, atau layanan..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(
              [
                { value: 'Semua', label: 'Semua', dotClass: '' },
                { value: 'Pending', label: 'Pending', dotClass: 'bg-yellow-500' },
                { value: 'Processing', label: 'Processing', dotClass: 'bg-sky-500' },
                { value: 'In progress', label: 'In Progress', dotClass: 'bg-indigo-500' },
                { value: 'Completed', label: 'Completed', dotClass: 'bg-emerald-500' },
                { value: 'Partial', label: 'Partial', dotClass: 'bg-orange-500' },
                { value: 'Canceled', label: 'Canceled', dotClass: 'bg-rose-500' },
              ] as const
            ).map((st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => setStatusFilter(st.value)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  statusFilter === st.value
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {st.dotClass && <span className={`w-2 h-2 rounded-full shrink-0 ${st.dotClass}`} />}
                <span>{st.label} ({statusCounts[st.value] ?? 0})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {orders.length === 0 ? 'Belum ada order yang tersimpan' : 'Tidak ada order yang cocok dengan filter'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {orders.length === 0
                ? 'Buat pesanan baru atau gunakan formulir Cek & Simpan ID di atas untuk mulai memantau progres pesanan.'
                : 'Ubah status filter atau kata kunci pencarian untuk melihat pesanan lain.'}
            </p>
            {orders.length === 0 ? (
              <button
                type="button"
                onClick={onGoToNewOrder}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Buat Order Pertama
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('Semua');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4 whitespace-nowrap">Order ID</th>
                  <th className="py-3 px-4">Layanan &amp; Target</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Biaya (IDR)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Start / Sisa</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredOrders.map((ord) => {
                  const isBusy = actionBusyId === ord.orderId;
                  const isTerminal = ['Completed', 'Partial', 'Canceled'].includes(ord.status);
                  return (
                    <tr key={ord.docId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            #{ord.orderId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyId(ord.orderId)}
                            aria-label="Salin ID order"
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {copiedId === ord.orderId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="text-xs text-slate-400 dark:text-slate-500 tabular-nums mt-0.5">
                          {new Date(ord.createdAtMs).toLocaleDateString('id-ID')}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-md">
                        <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug">
                          {ord.serviceName}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate max-w-sm">
                          {ord.link}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums align-top whitespace-nowrap">
                        {formatRupiah(ord.charge)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums align-top whitespace-nowrap">
                        <div>Start: {ord.startCount.toLocaleString('id-ID')}</div>
                        <div>Sisa: {ord.remains.toLocaleString('id-ID')}</div>
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <StatusIndicator status={ord.status} />
                      </td>
                      <td className="py-3 px-4 text-right align-top whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!isTerminal && (
                            <button
                              type="button"
                              onClick={() => handleSyncSingle(ord)}
                              disabled={isBusy}
                              title="Cek Status"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                              Cek
                            </button>
                          )}
                          {ord.canRefill && (
                            <button
                              type="button"
                              onClick={() => handleRefill(ord)}
                              disabled={isBusy}
                              title="Ajukan Refill"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950/80 cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Refill
                            </button>
                          )}
                          {ord.canCancel && !isTerminal && (
                            <button
                              type="button"
                              onClick={() => handleCancel(ord)}
                              disabled={isBusy}
                              title="Batalkan Order"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/80 cursor-pointer disabled:opacity-50"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteOrder(ord.docId)}
                            aria-label="Hapus dari daftar lokal"
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Refills Section */}
      {refills.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Riwayat Permintaan Refill
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Dipantau melalui <code className="font-mono">action=refill_status</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncAllRefills}
              disabled={syncingRefills}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingRefills ? 'animate-spin' : ''}`} />
              Cek Status Refill
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {refills.map((ref) => (
              <div key={ref.docId} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    Refill #{ref.refillId}
                  </span>
                  <span className="mx-2 text-slate-300 dark:text-slate-700">·</span>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    Order #{ref.orderId}
                  </span>
                  {ref.serviceName && (
                    <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">— {ref.serviceName}</span>
                  )}
                </div>
                <StatusIndicator status={ref.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
