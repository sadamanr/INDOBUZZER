import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  ShoppingCart,
  Star,
  Wallet,
} from 'lucide-react';
import {
  formatRupiah,
  RECOMMENDED_SERVICE_GROUPS,
  type ApiHealthStatus,
  type AppTab,
  type SmmService,
  type StoredFavorite,
  type StoredOrder,
} from '../types/smm';
import { StatusIndicator } from './StatusIndicator';
import { OrderTrendsChart } from './OrderTrendsChart';

interface DashboardViewProps {
  isAdmin: boolean;
  internalBalance: number;
  apiHealth: ApiHealthStatus | null;
  balance: string | null;
  balanceError: string | null;
  loadingBalance: boolean;
  onRefreshBalance: () => void;
  services: SmmService[];
  orders: StoredOrder[];
  favorites: StoredFavorite[];
  onNavigate: (tab: AppTab) => void;
  onSelectServiceForOrder: (serviceId: number) => void;
}

export function DashboardView({
  isAdmin,
  internalBalance,
  apiHealth,
  balance,
  balanceError,
  loadingBalance,
  onRefreshBalance,
  services,
  orders,
  favorites,
  onNavigate,
  onSelectServiceForOrder,
}: DashboardViewProps) {
  const activeOrdersCount = orders.filter((o) =>
    ['Pending', 'Processing', 'In progress'].includes(o.status)
  ).length;
  const completedOrdersCount = orders.filter((o) => o.status === 'Completed').length;

  return (
    <div className="space-y-8">
      {/* Header & Quick CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Ringkasan Panel SMM
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pantau saldo akun, status pesanan aktif, dan layanan rekomendasi BuzzerPanel API v2.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('api-docs')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            Dokumentasi API v2
          </button>
          <button
            type="button"
            onClick={() => onNavigate('new-order')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            Buat Order Baru
          </button>
        </div>
      </div>

      {/* API Key Server Configuration Callout if unset (Admin Only) */}
      {isAdmin && apiHealth && !apiHealth.configured && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>API Key BuzzerPanel Server Belum Dikonfigurasi</span>
            </div>
            <p className="text-sm text-amber-800/90 dark:text-amber-200/80 leading-relaxed">
              Tambahkan variabel <code className="font-mono text-xs bg-amber-100 dark:bg-amber-900/60 px-1.5 py-0.5 rounded">BUZZERPANEL_API_KEY</code> pada panel{' '}
              <span className="font-semibold">Settings → Secrets</span> agar server proxy dapat terhubung langsung ke{' '}
              <code className="font-mono text-xs">https://buzzerpanel.id/api/v2</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('api-docs')}
            className="px-4 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-950/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pelajari Integrasi
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isAdmin ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Saldo API Pusat (IDR)</span>
              <button
                type="button"
                onClick={onRefreshBalance}
                disabled={loadingBalance}
                aria-label="Muat ulang saldo API pusat"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingBalance ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <div>
              {balance !== null ? (
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatRupiah(balance)}
                </p>
              ) : (
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {balanceError ? 'Belum terhubung' : 'Memuat saldo...'}
                </p>
              )}
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {balanceError || `Saldo internal Anda: ${formatRupiah(internalBalance)}`}
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Saldo Internal (IDR)</span>
              <Wallet className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatRupiah(internalBalance)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Saldo internal akun Anda
              </p>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Order Aktif</span>
            <ClipboardList className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {activeOrdersCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Total tersimpan: {orders.length} order
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Order Selesai</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {completedOrdersCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Status Completed terverifikasi
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Katalog Layanan</span>
            <Star className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {services.length > 0 ? services.length.toLocaleString('id-ID') : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {favorites.length} layanan favorit tersimpan
            </p>
          </div>
        </div>
      </div>

      {/* Recharts Order Trends Visualization */}
      <OrderTrendsChart orders={orders} onCreateOrder={() => onNavigate('new-order')} />

      {/* Main 2-Column Operations Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Panduan & Pemberitahuan Penting */}
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Panduan & Pemberitahuan Penting
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">Informasi Resmi Operator</span>
            </div>

            <div className="space-y-4">
              <div className="bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-semibold text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Wajib Nonaktifkan &ldquo;Laporkan untuk ditinjau&rdquo; Sebelum Order Instagram Follower</span>
                </div>
                <p className="text-xs text-rose-900/90 dark:text-rose-200/80 leading-relaxed">
                  Tidak ada refill atau refund apabila opsi ini masih aktif karena follower terkirim namun tertahan konfirmasi manual Instagram.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-rose-900 dark:text-rose-200/90">
                  <div>
                    <span className="font-semibold">Indonesia:</span> Pengaturan dan aktivitas &gt; Ikuti dan undang teman &gt; Laporkan untuk ditinjau (nonaktifkan)
                  </div>
                  <div>
                    <span className="font-semibold">English:</span> Settings and privacy &gt; Follow and invite friends &gt; Flag for review (disable)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Promo / Emergency Highlight</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    ID <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">47792</span> — Instagram Likes · Refill 30D · 10k/days · Instant ·{' '}
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">Rp 13.163</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectServiceForOrder(47792)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 pt-1 cursor-pointer"
                  >
                    Gunakan ID 47792
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Deposit & Dukungan CS</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Disarankan top-up via <span className="font-medium text-slate-800 dark:text-slate-200">QRIS</span> atau <span className="font-medium text-slate-800 dark:text-slate-200">Virtual Account</span>.
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Telegram CS: <span className="font-mono text-slate-800 dark:text-slate-200">@buzzerpanel_cs_bot</span> · Channel: <span className="font-mono text-slate-800 dark:text-slate-200">@buzzerpanel</span>
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Recommended Service IDs */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Rekomendasi ID Layanan Tercepat
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Klik salah satu ID untuk langsung membuka form Order Baru dengan layanan terkait.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lihat Semua Layanan
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {RECOMMENDED_SERVICE_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">{group.title}</h3>
                  <div className="flex flex-wrap gap-2">
                    {group.ids.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectServiceForOrder(id)}
                        className="px-2.5 py-1.5 text-xs font-mono font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 rounded-md transition-colors tabular-nums cursor-pointer"
                      >
                        #{id}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Col: Recent Orders Snapshot */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Order Terbaru</h2>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
              >
                Kelola Semua
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <Wallet className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Belum ada order tersimpan</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ID order hasil <code className="font-mono">action=add</code> akan tersimpan otomatis di sini untuk dicek statusnya.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('new-order')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  Buat Order Pertama
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.slice(0, 6).map((ord) => (
                  <div key={ord.docId} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        #{ord.orderId}
                      </span>
                      <StatusIndicator status={ord.status} />
                    </div>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                      {ord.serviceName}
                    </p>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="truncate max-w-[160px]">{ord.link}</span>
                      <span>{formatRupiah(ord.charge)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Batas API v2: <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">3.000 req/menit</span> ·{' '}
            <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">600 order/menit</span>. Gunakan{' '}
            <code className="font-mono text-slate-700 dark:text-slate-300">idempotency_key</code> saat membuat pesanan.
          </div>
        </section>
      </div>
    </div>
  );
}
