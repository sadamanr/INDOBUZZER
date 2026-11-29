import { useMemo, useState } from 'react';
import { type User } from 'firebase/auth';
import { CheckCircle2, Clock, LogOut, Moon, ShieldCheck, Smartphone, Sun } from 'lucide-react';
import { useTheme } from '../lib/theme';
import {
  formatRemainingSessionDuration,
  type AuthSessionRecord,
} from '../lib/authSession';
import {
  formatRupiah,
  type StoredDeposit,
  type StoredLoginLog,
  type StoredOrder,
  type StoredUserProfile,
} from '../types/smm';

export type AccountSubTab =
  | 'balance-history'
  | 'settings'
  | 'security'
  | 'sessions'
  | 'login-history';

interface AccountViewsProps {
  tab: AccountSubTab;
  user: User | null;
  userProfile: StoredUserProfile | null;
  authSession: AuthSessionRecord | null;
  balance: string | null;
  orders: StoredOrder[];
  deposits: StoredDeposit[];
  loginLogs: StoredLoginLog[];
  onSignIn: () => void;
  onSignOut: () => void;
}

export function AccountViews({
  tab,
  user,
  userProfile,
  authSession,
  balance,
  orders,
  deposits,
  loginLogs,
  onSignIn,
  onSignOut,
}: AccountViewsProps) {
  const { theme, setTheme } = useTheme();
  const [defaultCategory, setDefaultCategory] = useState(
    () => localStorage.getItem('bp_pref_default_cat') || 'Semua Kategori'
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const ledgerEntries = useMemo(() => {
    const orderItems = orders.map((o) => ({
      id: `order_${o.orderId}`,
      time: o.createdAtMs,
      title: `Order #${o.orderId} — ${o.serviceName}`,
      type: o.status === 'Canceled' ? 'Refund Cancel' : 'Pemakaian Order',
      amount: o.status === 'Canceled' ? o.charge : -o.charge,
    }));
    const depositItems = deposits
      .filter((d) => d.status === 'Success')
      .map((d) => ({
        id: `dep_${d.depositId}`,
        time: d.createdAtMs,
        title: `Deposit ${d.depositId} (${d.method})`,
        type: 'Top-Up Saldo',
        amount: d.amount + d.bonus,
      }));
    return [...orderItems, ...depositItems].sort((a, b) => b.time - a.time);
  }, [orders, deposits]);

  if (tab === 'balance-history') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Riwayat Saldo</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Mutasi saldo dari pemesanan, pembatalan order, dan deposit sukses.
            </p>
          </div>
          <div className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {userProfile?.role === 'admin' ? (
              <span>
                Saldo API Pusat: {balance !== null ? formatRupiah(balance) : '—'} · Saldo Internal:{' '}
                {formatRupiah(userProfile.balance)}
              </span>
            ) : (
              <span>Saldo Internal: {formatRupiah(userProfile?.balance ?? 0)}</span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {ledgerEntries.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
              Belum ada mutasi saldo yang tercatat.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Waktu</th>
                    <th className="py-3 px-4">Aktivitas</th>
                    <th className="py-3 px-4">Tipe</th>
                    <th className="py-3 px-4 text-right">Nominal (IDR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {ledgerEntries.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {new Date(item.time).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4 text-slate-900 dark:text-slate-100 font-medium">{item.title}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{item.type}</td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          item.amount >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {item.amount >= 0 ? `+${formatRupiah(item.amount)}` : formatRupiah(item.amount)}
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

  if (tab === 'settings') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Pengaturan Akun</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Informasi profil pengguna dan preferensi tampilan panel.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 max-w-2xl">
          {savedNotice && (
            <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/70 rounded-lg p-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Preferensi berhasil disimpan di browser.</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Nama Akun</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {user?.displayName || userProfile?.displayName || 'Mode Lokal'}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">
                {userProfile?.username ? 'Username' : 'Email Terverifikasi'}
              </span>
              <span className="font-mono text-xs text-slate-900 dark:text-slate-100">
                {userProfile?.username ? `@${userProfile.username}` : user?.email || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Role Akses</span>
              <span
                className={`text-xs font-semibold ${
                  userProfile?.role === 'admin' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {user ? (userProfile?.role === 'admin' ? 'Admin' : 'User') : 'Tamu Lokal'}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Status &amp; Saldo Internal</span>
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {user
                  ? `${userProfile?.status === 'suspended' ? 'Suspended' : 'Aktif'} · ${formatRupiah(
                      userProfile?.balance ?? 0
                    )}`
                  : '—'}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tema Tampilan Panel
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Mode Terang
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Mode Gelap
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preferensi Kategori Default
            </label>
            <select
              value={defaultCategory}
              onChange={(e) => setDefaultCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
            >
              <option value="Semua Kategori">Semua Kategori</option>
              <option value="Instagram Followers">Instagram Followers</option>
              <option value="Instagram Likes">Instagram Likes</option>
              <option value="TikTok Followers">TikTok Followers</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kunci API server dikelola aman melalui Secrets server.
            </p>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('bp_pref_default_cat', defaultCategory);
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 2000);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              Simpan Preferensi
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'security') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Keamanan &amp; 2FA</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Perlindungan autentikasi akun panel dan verifikasi dua langkah.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 max-w-2xl">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {user
                  ? userProfile?.username
                    ? 'Autentikasi Username & Password Aktif'
                    : 'Autentikasi Google Terverifikasi Aktif'
                  : 'Belum Masuk Akun'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {user
                  ? `Akun ${userProfile?.username ? `@${userProfile.username}` : user.email} (Role: ${
                      userProfile?.role === 'admin' ? 'Admin' : 'User'
                    }) dilindungi oleh aturan akses Firestore berbasis pemilik & RBAC dengan masa aktif sesi otomatis 30 hari.`
                  : 'Masuk dengan Username & Password atau Google Auth untuk mengaktifkan sinkronisasi cloud yang terenkripsi.'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5 leading-relaxed">
            <p className="font-semibold text-slate-900 dark:text-slate-100">Rekomendasi Keamanan BuzzerPanel:</p>
            <p>1. Aktifkan 2FA pada akun BuzzerPanel utama Anda untuk mencegah login tanpa izin.</p>
            <p>2. Ganti password akun secara berkala dan jaga kerahasiaan API key Anda.</p>
          </div>

          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              Masuk Google Sekarang
            </button>
          )}
        </div>
      </div>
    );
  }

  if (tab === 'sessions') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Sesi Login Aktif</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Informasi perangkat dan sesi yang sedang berjalan saat ini.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-2xl space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Smartphone className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Sesi Browser Saat Ini (
                  {user
                    ? userProfile?.username
                      ? `@${userProfile.username}`
                      : user.email
                    : 'Tamu Lokal'}
                  )
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 break-all">
                  {typeof navigator !== 'undefined' ? navigator.userAgent : 'Browser Session'}
                </p>
              </div>
            </div>
            {user && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/70 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Akhiri Sesi
              </button>
            )}
          </div>

          {user && authSession && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/70 rounded-lg p-3 space-y-0.5">
                <span className="text-slate-500 dark:text-slate-400 block">Metode Masuk</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {authSession.provider === 'password' ? 'Username & Password' : 'Google Auth'}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/70 rounded-lg p-3 space-y-0.5">
                <span className="text-slate-500 dark:text-slate-400 block">Masuk Sejak</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {new Date(authSession.loginAtMs).toLocaleDateString('id-ID')}
                </span>
              </div>
              <div className="bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 rounded-lg p-3 space-y-0.5">
                <span className="text-blue-700 dark:text-blue-400 flex items-center gap-1 font-medium">
                  <Clock className="w-3 h-3" />
                  Keluar Otomatis (30 Hari)
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums block">
                  {new Date(authSession.expiresAtMs).toLocaleDateString('id-ID')} ({formatRemainingSessionDuration(authSession.expiresAtMs)})
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Riwayat Login</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Audit waktu dan perangkat setiap kali akun masuk menggunakan Username atau Google Auth.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {loginLogs.length === 0 ? (
          <div className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
            {user
              ? 'Riwayat login tercatat mulai sesi login berikutnya.'
              : 'Masuk untuk mencatat dan melihat riwayat login akun Anda.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {loginLogs.map((log) => {
              const displayIdentity = log.email.endsWith('@users.buzzerpanel.app')
                ? `@${log.email.split('@')[0]}`
                : log.email;
              const providerLabel = log.provider === 'password' ? 'Username & Password' : log.provider;
              return (
                <div key={log.docId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {displayIdentity} · {providerLabel}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 truncate max-w-xl">{log.userAgent}</p>
                  </div>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {new Date(log.createdAtMs).toLocaleString('id-ID')}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
