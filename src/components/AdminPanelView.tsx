import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  formatRupiah,
  type ApiHealthStatus,
  type AppTab,
  type StoredUserProfile,
  type UserAccountStatus,
  type UserRole,
} from '../types/smm';
import { UserManagementView } from './UserManagementView';

interface AdminPanelViewProps {
  currentUserId: string | null;
  currentUserProfile: StoredUserProfile | null;
  users: StoredUserProfile[];
  apiHealth: ApiHealthStatus | null;
  balance: string | null;
  balanceError: string | null;
  loadingBalance: boolean;
  loadingServices: boolean;
  servicesCount: number;
  servicesFetchedAt: string | null;
  onRefreshBalance: () => void;
  onRefreshServices: () => void;
  onUpdateUser: (
    targetUser: StoredUserProfile,
    updates: { role: UserRole; status: UserAccountStatus; balance: number }
  ) => Promise<void>;
  onNavigate: (tab: AppTab) => void;
  initialSubTab?: 'overview' | 'users';
}

export function AdminPanelView({
  currentUserId,
  currentUserProfile,
  users,
  apiHealth,
  balance,
  balanceError,
  loadingBalance,
  loadingServices,
  servicesCount,
  servicesFetchedAt,
  onRefreshBalance,
  onRefreshServices,
  onUpdateUser,
  onNavigate,
  initialSubTab = 'overview',
}: AdminPanelViewProps) {
  const [subTab, setSubTab] = useState<'overview' | 'users'>(initialSubTab);

  const isAdmin = currentUserProfile?.role === 'admin';

  const summary = useMemo(() => {
    let adminCount = 0;
    let userCount = 0;
    let suspendedCount = 0;
    let totalInternalBalance = 0;
    for (const u of users) {
      if (u.role === 'admin') adminCount += 1;
      else userCount += 1;
      if (u.status === 'suspended') suspendedCount += 1;
      totalInternalBalance += u.balance;
    }
    return { adminCount, userCount, suspendedCount, totalInternalBalance };
  }, [users]);

  if (!currentUserId || !isAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Menu Admin</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pusat kendali operasional BuzzerPanel dan manajemen akun pengguna.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 max-w-xl">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Akses Khusus Role Admin</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Menu Admin hanya dapat dibuka oleh akun dengan role{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">Admin</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Menu Admin</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Kelola saldo API pusat, status integrasi server BuzzerPanel, serta database pengguna.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('overview')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'overview'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Ringkasan &amp; API Pusat
          </button>
          <button
            type="button"
            onClick={() => setSubTab('users')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'users'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Manajemen User ({users.length})
          </button>
        </div>
      </div>

      {subTab === 'overview' ? (
        <div className="space-y-6">
          {apiHealth && !apiHealth.configured && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>BUZZERPANEL_API_KEY Belum Dikonfigurasi di Server</span>
                </div>
                <p className="text-xs text-amber-800/90 dark:text-amber-200/90 leading-relaxed">
                  Tambahkan <code className="font-mono bg-amber-100 dark:bg-amber-900/60 px-1 py-0.5 rounded">BUZZERPANEL_API_KEY</code> pada Secrets agar proxy server dapat menjalankan endpoint API v2.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('api-docs')}
                className="px-4 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buka Dokumentasi API
              </button>
            </div>
          )}

          {/* 4-Column Admin KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Saldo API Pusat</span>
                <button
                  type="button"
                  onClick={onRefreshBalance}
                  disabled={loadingBalance}
                  aria-label="Muat ulang saldo API pusat"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingBalance ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {balance !== null ? formatRupiah(balance) : '—'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {balanceError || 'BuzzerPanel action=balance'}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Total Saldo Internal User</span>
                <Wallet className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatRupiah(summary.totalInternalBalance)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Akumulasi saldo seluruh akun user
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Database Pengguna</span>
                <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">{users.length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {summary.adminCount} Admin · {summary.userCount} User · {summary.suspendedCount}{' '}
                Suspended
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Cache Layanan API</span>
                <button
                  type="button"
                  onClick={onRefreshServices}
                  disabled={loadingServices}
                  aria-label="Segarkan cache layanan"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingServices ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {servicesCount.toLocaleString('id-ID')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {servicesFetchedAt
                  ? `Sync: ${new Date(servicesFetchedAt).toLocaleTimeString('id-ID')}`
                  : 'Belum tersinkron'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Recent Users */}
            <section className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Pengguna Terdaftar Terbaru
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ringkasan akun yang tersimpan di koleksi Firestore users.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('users')}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Kelola Semua User
                </button>
              </div>

              {users.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada data pengguna yang tercatat.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {users.slice(0, 6).map((u) => (
                    <div
                      key={u.uid}
                      className="px-6 py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{u.displayName}</p>
                        <p className="text-slate-500 dark:text-slate-400 font-mono truncate">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 tabular-nums">
                        <span
                          className={`font-semibold ${
                            u.role === 'admin' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {u.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                        <span
                          className={
                            u.status === 'active' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400 font-medium'
                          }
                        >
                          {u.status === 'active' ? 'Aktif' : 'Suspended'}
                        </span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 w-28 text-right">
                          {formatRupiah(u.balance)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Server & Shortcut Panel */}
            <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Server className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Status Proxy &amp; Pintasan Admin</span>
              </div>

              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center justify-between">
                  <span>Konfigurasi API Server</span>
                  <span
                    className={`font-semibold ${
                      apiHealth?.configured ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {apiHealth?.configured ? 'Terhubung' : 'Belum Diatur'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Endpoint Provider</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100 truncate">
                    {apiHealth?.endpoint || 'https://buzzerpanel.id/api/v2'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Akses Role Anda</span>
                  <span className="font-semibold text-blue-700 dark:text-blue-400 inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Admin
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <button
                  type="button"
                  onClick={() => setSubTab('users')}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  Buka Manajemen User
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('api-docs')}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Uji API &amp; Dokumentasi v2
                </button>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        <UserManagementView
          currentUserId={currentUserId}
          currentUserProfile={currentUserProfile}
          users={users}
          onUpdateUser={onUpdateUser}
        />
      )}
    </div>
  );
}
