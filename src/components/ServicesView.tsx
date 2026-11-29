import { useMemo, useState } from 'react';
import {
  RefreshCw,
  Search,
  ShoppingCart,
  Star,
  Check,
  X,
  Clock,
} from 'lucide-react';
import { formatRupiah, type SmmService } from '../types/smm';

interface ServicesViewProps {
  services: SmmService[];
  loading: boolean;
  error: string | null;
  fetchedAt: string | null;
  favoriteIds: Set<number>;
  onRefresh: () => void;
  onToggleFavorite: (service: SmmService) => void;
  onSelectOrder: (serviceId: number) => void;
}

export function ServicesView({
  services,
  loading,
  error,
  fetchedAt,
  favoriteIds,
  onRefresh,
  onToggleFavorite,
  onSelectOrder,
}: ServicesViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua Kategori');
  const [filterMode, setFilterMode] = useState<'all' | 'refill' | 'cancel' | 'favorites'>('all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const s of services) {
      if (s.category) {
        set.add(s.category);
      }
    }
    return ['Semua Kategori', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [services]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (selectedCategory !== 'Semua Kategori' && s.category !== selectedCategory) {
        return false;
      }
      if (filterMode === 'refill' && !s.refill) {
        return false;
      }
      if (filterMode === 'cancel' && !s.cancel) {
        return false;
      }
      if (filterMode === 'favorites' && !favoriteIds.has(s.service)) {
        return false;
      }
      if (q) {
        const matchId = String(s.service).includes(q);
        const matchName = s.name.toLowerCase().includes(q);
        const matchCat = s.category.toLowerCase().includes(q);
        return matchId || matchName || matchCat;
      }
      return true;
    });
  }, [services, search, selectedCategory, filterMode, favoriteIds]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Daftar Layanan
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Katalog layanan aktif dari <code className="font-mono text-xs">action=services</code> beserta tarif per 1.000 (IDR) dan kecepatan rata-rata 7 hari terakhir.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {fetchedAt && (
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums hidden md:inline">
              Diperbarui: {new Date(fetchedAt).toLocaleTimeString('id-ID')}
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Perbarui Layanan
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ID layanan, nama, atau kategori..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter kategori"
            className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'refill', label: 'Refill' },
                { id: 'cancel', label: 'Cancel' },
                { id: 'favorites', label: 'Favorit' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>
            Menampilkan {filtered.length.toLocaleString('id-ID')} dari{' '}
            {services.length.toLocaleString('id-ID')} layanan
          </span>
          <span>Harga dalam IDR per 1.000 (kecuali paket min=max=1000)</span>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-xl p-4 text-sm text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {loading && services.length === 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="h-4 w-14 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-4 flex-1 bg-slate-100 dark:bg-slate-800/60 rounded" />
                <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-8 w-20 bg-slate-100 dark:bg-slate-800/60 rounded" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {services.length === 0
                ? 'Belum ada data layanan termuat'
                : 'Tidak ada layanan yang cocok dengan filter'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {services.length === 0
                ? 'Pastikan BUZZERPANEL_API_KEY sudah diatur di Secrets server, lalu klik Perbarui Layanan.'
                : 'Coba ubah kata kunci pencarian atau pilih Semua Kategori.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4 whitespace-nowrap">ID</th>
                  <th className="py-3 px-4">Layanan & Kategori</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Harga / 1.000</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Min / Max</th>
                  <th className="py-3 px-4 whitespace-nowrap">Rata-rata</th>
                  <th className="py-3 px-4 whitespace-nowrap">Garansi & Batal</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.slice(0, 150).map((srv) => {
                  const isFav = favoriteIds.has(srv.service);
                  return (
                    <tr key={srv.service} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums align-top">
                        #{srv.service}
                      </td>
                      <td className="py-3 px-4 align-top max-w-md">
                        <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug">
                          {srv.name}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{srv.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{srv.type}</span>
                        </div>
                        {srv.description && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {srv.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums align-top whitespace-nowrap">
                        {formatRupiah(srv.rate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums align-top whitespace-nowrap">
                        {Number(srv.min).toLocaleString('id-ID')} /{' '}
                        {Number(srv.max).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 align-top whitespace-nowrap">
                        {srv.average_time ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                            <span>{srv.average_time}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Belum ada sampel</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs align-top whitespace-nowrap">
                        <div className="space-y-1">
                          <div
                            className={`inline-flex items-center gap-1 ${
                              srv.refill ? 'text-emerald-700 dark:text-emerald-400 font-medium' : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {srv.refill ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {srv.refill
                                ? `Refill${srv.refill_days ? ` ${srv.refill_days}h` : ''}`
                                : 'Tanpa Refill'}
                            </span>
                          </div>
                          <div
                            className={`flex items-center gap-1 ${
                              srv.cancel ? 'text-blue-700 dark:text-blue-400 font-medium' : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {srv.cancel ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                            <span>{srv.cancel ? 'Bisa Cancel' : 'Tidak Cancel'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right align-top whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(srv)}
                            aria-label={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                              isFav
                                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-900/70 text-amber-600 dark:text-amber-400'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectOrder(srv.service)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            Pesan
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length > 150 && (
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-center">
                Menampilkan 150 hasil teratas. Gunakan kolom pencarian atau filter kategori untuk mempersempit hasil.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
