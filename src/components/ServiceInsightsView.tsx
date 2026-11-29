import { useMemo, useState } from 'react';
import { Clock, RefreshCw, Search, ShoppingCart, Zap } from 'lucide-react';
import { formatRupiah, type SmmService } from '../types/smm';

interface ServiceInsightsViewProps {
  mode: 'speed' | 'updates';
  services: SmmService[];
  loading: boolean;
  onRefresh: () => void;
  onSelectOrder: (serviceId: number) => void;
}

export function ServiceInsightsView({
  mode,
  services,
  loading,
  onRefresh,
  onSelectOrder,
}: ServiceInsightsViewProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'fastest' | 'samples'>('fastest');

  const speedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services
      .filter((s) => s.average_time && (s.average_time_per_1000 || s.average_time_per_order))
      .filter((s) => {
        if (!q) return true;
        return (
          String(s.service).includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'samples') {
          return (b.average_samples || 0) - (a.average_samples || 0);
        }
        const aTime = a.average_time_per_1000 ?? a.average_time_per_order ?? Number.MAX_SAFE_INTEGER;
        const bTime = b.average_time_per_1000 ?? b.average_time_per_order ?? Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      })
      .slice(0, 100);
  }, [services, search, sortBy]);

  const updateRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services
      .filter((s) => Boolean(s.average_updated_at))
      .filter((s) => {
        if (!q) return true;
        return (
          String(s.service).includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        String(b.average_updated_at || '').localeCompare(String(a.average_updated_at || ''))
      )
      .slice(0, 100);
  }, [services, search]);

  const activeList = mode === 'speed' ? speedRows : updateRows;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {mode === 'speed' ? 'Monitoring Kecepatan Layanan' : 'Update Layanan Terbaru'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {mode === 'speed'
              ? 'Peringkat kecepatan rata-rata layanan berdasarkan pesanan sukses yang valid dalam 7 hari terakhir.'
              : 'Daftar layanan dengan pembaruan tarif, status, dan sampel penyelesaian terbaru dari action=services.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Sinkronkan Data Layanan
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari ID, nama layanan, atau kategori..."
            className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
          />
        </div>

        {mode === 'speed' && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setSortBy('fastest')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === 'fastest'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Tercepat
            </button>
            <button
              type="button"
              onClick={() => setSortBy('samples')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === 'samples'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Sampel Terbanyak
            </button>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {activeList.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <Zap className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {services.length === 0
                ? 'Katalog layanan belum dimuat'
                : 'Belum ada data sampel kecepatan / pembaruan yang cocok'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pastikan <code className="font-mono">BUZZERPANEL_API_KEY</code> terkonfigurasi lalu klik Sinkronkan Data Layanan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Layanan &amp; Kategori</th>
                  <th className="py-3 px-4 text-right">Harga / 1.000</th>
                  <th className="py-3 px-4">Kecepatan Rata-rata</th>
                  <th className="py-3 px-4 text-right">Sampel</th>
                  <th className="py-3 px-4">Selesai Terakhir</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {activeList.map((srv) => (
                  <tr key={srv.service} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      #{srv.service}
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug">{srv.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {srv.category} · {srv.type}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {formatRupiah(srv.rate)}
                    </td>
                    <td className="py-3 px-4 text-xs text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {srv.average_time || '—'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {srv.average_samples ?? '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {srv.average_updated_at || '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectOrder(srv.service)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Pesan
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
