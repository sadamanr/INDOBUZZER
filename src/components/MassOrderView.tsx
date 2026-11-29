import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  ShoppingCart,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  calculateOrderCost,
  formatRupiah,
  type SmmService,
} from '../types/smm';
import { createSmmOrder } from '../lib/smmApi';

interface MassOrderViewProps {
  mode: 'v1' | 'v2';
  services: SmmService[];
  onOrderCreated: (record: {
    orderId: number;
    serviceId: number;
    serviceName: string;
    category: string;
    serviceType: string;
    link: string;
    quantity: number;
    rate: number;
    charge: number;
    canRefill: boolean;
    refillDays: number;
    canCancel: boolean;
    idempotencyKey: string;
  }) => Promise<void>;
  onGoToOrders: () => void;
}

interface ParsedMassLine {
  lineNumber: number;
  serviceId: number;
  link: string;
  quantity: number;
  service: SmmService | null;
  cost: number;
  valid: boolean;
  reason?: string;
}

interface MassV2Row {
  id: string;
  serviceId: string;
  link: string;
  quantity: string;
}

interface LineExecutionResult {
  lineNumber: number;
  serviceId: number;
  link: string;
  orderId?: number;
  error?: string;
}

export function MassOrderView({
  mode,
  services,
  onOrderCreated,
  onGoToOrders,
}: MassOrderViewProps) {
  const [rawText, setRawText] = useState(
    '27700|https://instagram.com/username_anda|1000\n5325|https://instagram.com/p/post_anda|5000'
  );
  const [v2Rows, setV2Rows] = useState<MassV2Row[]>([
    { id: 'row_1', serviceId: '', link: '', quantity: '1000' },
    { id: 'row_2', serviceId: '', link: '', quantity: '1000' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<LineExecutionResult[]>([]);

  const serviceMap = useMemo(() => {
    const map = new Map<number, SmmService>();
    for (const s of services) {
      map.set(s.service, s);
    }
    return map;
  }, [services]);

  const parsedV1 = useMemo<ParsedMassLine[]>(() => {
    return rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const parts = line.split('|').map((p) => p.trim());
        const serviceId = Number(parts[0]);
        const link = parts[1] || '';
        const quantity = Number(parts[2]);
        const srv = Number.isInteger(serviceId) ? serviceMap.get(serviceId) ?? null : null;

        if (parts.length < 3 || !Number.isInteger(serviceId) || serviceId <= 0) {
          return {
            lineNumber: idx + 1,
            serviceId: serviceId || 0,
            link,
            quantity: quantity || 0,
            service: srv,
            cost: 0,
            valid: false,
            reason: 'Format harus: service_id|link|quantity',
          };
        }
        if (!link) {
          return {
            lineNumber: idx + 1,
            serviceId,
            link,
            quantity,
            service: srv,
            cost: 0,
            valid: false,
            reason: 'Link/target kosong',
          };
        }
        if (!Number.isInteger(quantity) || quantity <= 0) {
          return {
            lineNumber: idx + 1,
            serviceId,
            link,
            quantity: 0,
            service: srv,
            cost: 0,
            valid: false,
            reason: 'Quantity harus angka bulat positif',
          };
        }

        const cost = srv
          ? calculateOrderCost(Number(srv.rate), quantity, Number(srv.min), Number(srv.max))
          : 0;
        return {
          lineNumber: idx + 1,
          serviceId,
          link,
          quantity,
          service: srv,
          cost,
          valid: true,
        };
      });
  }, [rawText, serviceMap]);

  const parsedV2 = useMemo<ParsedMassLine[]>(() => {
    return v2Rows.map((row, idx) => {
      const serviceId = Number(row.serviceId);
      const link = row.link.trim();
      const quantity = Number(row.quantity);
      const srv = Number.isInteger(serviceId) ? serviceMap.get(serviceId) ?? null : null;
      const valid =
        Number.isInteger(serviceId) &&
        serviceId > 0 &&
        link.length > 0 &&
        Number.isInteger(quantity) &&
        quantity > 0;
      const cost =
        valid && srv
          ? calculateOrderCost(Number(srv.rate), quantity, Number(srv.min), Number(srv.max))
          : 0;
      return {
        lineNumber: idx + 1,
        serviceId: serviceId || 0,
        link,
        quantity: quantity || 0,
        service: srv,
        cost,
        valid,
        reason: valid ? undefined : 'Lengkapi ID layanan, link, dan quantity',
      };
    });
  }, [v2Rows, serviceMap]);

  const activeItems = mode === 'v1' ? parsedV1 : parsedV2;
  const validItems = activeItems.filter((item) => item.valid);
  const totalEstimatedCost = validItems.reduce((acc, item) => acc + item.cost, 0);

  const handleRunBatch = async () => {
    if (validItems.length === 0) return;
    setSubmitting(true);
    setResults([]);
    const execResults: LineExecutionResult[] = [];

    for (const item of validItems) {
      const idemKey = `mass_${mode}_${Date.now()}_${item.lineNumber}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      try {
        const res = await createSmmOrder({
          service: item.serviceId,
          link: item.link,
          quantity: item.quantity,
          idempotency_key: idemKey,
        });
        execResults.push({
          lineNumber: item.lineNumber,
          serviceId: item.serviceId,
          link: item.link,
          orderId: res.order,
        });
        await onOrderCreated({
          orderId: res.order,
          serviceId: item.serviceId,
          serviceName: item.service?.name || `Layanan #${item.serviceId}`,
          category: item.service?.category || 'Mass Order',
          serviceType: item.service?.type || 'Default',
          link: item.link,
          quantity: item.quantity,
          rate: item.service ? Number(item.service.rate) : 0,
          charge: item.cost,
          canRefill: Boolean(item.service?.refill),
          refillDays: Number(item.service?.refill_days || 0),
          canCancel: Boolean(item.service?.cancel),
          idempotencyKey: idemKey,
        });
      } catch (err) {
        execResults.push({
          lineNumber: item.lineNumber,
          serviceId: item.serviceId,
          link: item.link,
          error: err instanceof Error ? err.message : 'Gagal membuat order',
        });
      }
      setResults([...execResults]);
    }

    setSubmitting(false);
  };

  const addV2Row = () => {
    setV2Rows((prev) => [
      ...prev,
      { id: `row_${Date.now()}_${prev.length}`, serviceId: '', link: '', quantity: '1000' },
    ]);
  };

  const updateV2Row = (id: string, patch: Partial<MassV2Row>) => {
    setV2Rows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeV2Row = (id: string) => {
    setV2Rows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {mode === 'v1' ? 'Mass Order V1 (Format Baris)' : 'Mass Order V2 (Tabel Terstruktur)'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {mode === 'v1'
              ? 'Masukkan beberapa pesanan sekaligus dengan format service_id|link|quantity (satu pesanan per baris).'
              : 'Susun banyak pesanan secara terstruktur dengan pemilih layanan dan kalkulasi biaya otomatis per baris.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToOrders}
          className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Lihat Riwayat Pesanan
        </button>
      </div>

      {mode === 'v1' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Daftar Pesanan (<code className="font-mono">service_id|link|quantity</code>)
            </label>
            <textarea
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={'27700|https://instagram.com/username|1000\n5325|https://instagram.com/p/xxx|5000'}
              className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
            />
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  <th className="py-2.5 px-3">Baris</th>
                  <th className="py-2.5 px-3">Layanan</th>
                  <th className="py-2.5 px-3">Target</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Estimasi</th>
                  <th className="py-2.5 px-3">Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {parsedV1.map((item) => (
                  <tr key={item.lineNumber}>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      #{item.lineNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        #{item.serviceId || '-'}
                      </span>{' '}
                      <span className="text-slate-600 dark:text-slate-400">
                        {item.service ? item.service.name : '(ID manual)'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 truncate max-w-[200px] text-slate-700 dark:text-slate-300">
                      {item.link || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {item.quantity.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {item.service ? formatRupiah(item.cost) : '—'}
                    </td>
                    <td className="py-2.5 px-3">
                      {item.valid ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">Siap</span>
                      ) : (
                        <span className="text-rose-700 dark:text-rose-400">{item.reason}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="space-y-3">
            {v2Rows.map((row, idx) => {
              const srv = serviceMap.get(Number(row.serviceId));
              const qty = Number(row.quantity) || 0;
              const rowCost = srv
                ? calculateOrderCost(Number(srv.rate), qty, Number(srv.min), Number(srv.max))
                : 0;
              return (
                <div
                  key={row.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pb-3 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0"
                >
                  <div className="md:col-span-4 space-y-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                      #{idx + 1} Layanan / ID
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={1}
                        value={row.serviceId}
                        onChange={(e) => updateV2Row(row.id, { serviceId: e.target.value })}
                        placeholder="ID"
                        className="w-24 px-2.5 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <select
                        value={srv ? String(srv.service) : ''}
                        onChange={(e) => {
                          const found = serviceMap.get(Number(e.target.value));
                          updateV2Row(row.id, {
                            serviceId: e.target.value,
                            quantity: found ? String(Number(found.min) || 100) : row.quantity,
                          });
                        }}
                        className="flex-1 min-w-0 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="">-- Pilih --</option>
                        {services.slice(0, 300).map((s) => (
                          <option key={s.service} value={String(s.service)}>
                            #{s.service} — {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="md:col-span-4 space-y-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Link / Target</label>
                    <input
                      type="text"
                      value={row.link}
                      onChange={(e) => updateV2Row(row.id, { link: e.target.value })}
                      placeholder="https://instagram.com/..."
                      className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={(e) => updateV2Row(row.id, { quantity: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 tabular-nums"
                    />
                  </div>

                  <div className="md:col-span-2 flex items-center justify-between gap-2 pb-1">
                    <span className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {srv ? formatRupiah(rowCost) : '—'}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeV2Row(row.id)}
                      aria-label="Hapus baris"
                      className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addV2Row}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Baris Pesanan
          </button>
        </div>
      )}

      {/* Summary & Execute */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {validItems.length} baris valid siap diproses · Batas API 600 order/menit
          </p>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            Estimasi Total: {formatRupiah(totalEstimatedCost)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRunBatch()}
          disabled={submitting || validItems.length === 0}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <ShoppingCart className="w-4 h-4" />
          {submitting ? 'Memproses Batch...' : `Kirim ${validItems.length} Pesanan`}
        </button>
      </div>

      {/* Results Log */}
      {results.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Hasil Pengiriman Batch</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {results.map((r) => (
              <div key={r.lineNumber} className="py-2.5 flex items-center justify-between gap-4">
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  Baris #{r.lineNumber} · Layanan #{r.serviceId} · {r.link}
                </span>
                {r.orderId ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Order #{r.orderId}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400">
                    <XCircle className="w-3.5 h-3.5" />
                    {r.error}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
