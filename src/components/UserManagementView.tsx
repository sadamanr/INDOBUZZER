import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Search,
  Shield,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  formatRupiah,
  type StoredUserProfile,
  type UserAccountStatus,
  type UserRole,
} from '../types/smm';

interface UserManagementViewProps {
  currentUserId: string | null;
  currentUserProfile: StoredUserProfile | null;
  users: StoredUserProfile[];
  onUpdateUser: (
    targetUser: StoredUserProfile,
    updates: { role: UserRole; status: UserAccountStatus; balance: number }
  ) => Promise<void>;
}

type UserFilterTab = 'all' | 'admin' | 'user' | 'suspended';

export function UserManagementView({
  currentUserId,
  currentUserProfile,
  users,
  onUpdateUser,
}: UserManagementViewProps) {
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<UserFilterTab>('all');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [editingBalanceUid, setEditingBalanceUid] = useState<string | null>(null);
  const [balanceInput, setBalanceInput] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const isAdmin = currentUserProfile?.role === 'admin';

  const stats = useMemo(() => {
    let adminCount = 0;
    let userCount = 0;
    let suspendedCount = 0;
    let totalBalance = 0;
    for (const u of users) {
      if (u.role === 'admin') adminCount += 1;
      else userCount += 1;
      if (u.status === 'suspended') suspendedCount += 1;
      totalBalance += u.balance;
    }
    return {
      total: users.length,
      adminCount,
      userCount,
      suspendedCount,
      totalBalance,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filterTab === 'admin' && u.role !== 'admin') return false;
      if (filterTab === 'user' && u.role !== 'user') return false;
      if (filterTab === 'suspended' && u.status !== 'suspended') return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, search, filterTab]);

  if (!currentUserId || !isAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Manajemen User</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Basis data pengguna dan pengaturan hak akses role (Admin &amp; User).
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 max-w-xl space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Akses Khusus Role Admin</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Halaman ini hanya dapat diakses oleh pengguna dengan role{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">Admin</span>. Role akun Anda saat
                ini adalah{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {currentUserProfile?.role === 'admin' ? 'Admin' : 'User'}
                </span>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleRoleChange = async (target: StoredUserProfile, nextRole: UserRole) => {
    if (target.role === nextRole) return;
    if (target.uid === currentUserId && nextRole !== 'admin') {
      setFeedback({
        type: 'error',
        text: 'Anda tidak dapat menurunkan role akun admin Anda sendiri.',
      });
      return;
    }
    setBusyUid(target.uid);
    setFeedback(null);
    try {
      await onUpdateUser(target, {
        role: nextRole,
        status: target.status,
        balance: target.balance,
      });
      setFeedback({
        type: 'success',
        text: `Role ${target.email} diperbarui menjadi ${nextRole.toUpperCase()}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memperbarui role pengguna.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleStatusToggle = async (target: StoredUserProfile) => {
    const nextStatus: UserAccountStatus = target.status === 'active' ? 'suspended' : 'active';
    if (target.uid === currentUserId && nextStatus === 'suspended') {
      setFeedback({
        type: 'error',
        text: 'Anda tidak dapat menangguhkan akun Anda sendiri.',
      });
      return;
    }
    setBusyUid(target.uid);
    setFeedback(null);
    try {
      await onUpdateUser(target, {
        role: target.role,
        status: nextStatus,
        balance: target.balance,
      });
      setFeedback({
        type: 'success',
        text: `Status akun ${target.email} diubah menjadi ${
          nextStatus === 'active' ? 'Aktif' : 'Suspended'
        }.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memperbarui status akun.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleSaveBalance = async (target: StoredUserProfile) => {
    const parsed = Number(balanceInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setFeedback({
        type: 'error',
        text: 'Nominal saldo internal harus berupa angka >= 0.',
      });
      return;
    }
    setBusyUid(target.uid);
    setFeedback(null);
    try {
      await onUpdateUser(target, {
        role: target.role,
        status: target.status,
        balance: Math.round(parsed),
      });
      setEditingBalanceUid(null);
      setBalanceInput('');
      setFeedback({
        type: 'success',
        text: `Saldo internal ${target.email} diperbarui menjadi ${formatRupiah(Math.round(parsed))}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memperbarui saldo pengguna.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Database &amp; Manajemen User
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Kelola akun terdaftar di Firestore dengan dua tipe role: Admin dan User.
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          Total Saldo Internal User:{' '}
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {formatRupiah(stats.totalBalance)}
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`border rounded-xl p-3.5 text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900/70 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900/70 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-semibold hover:underline shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total User</span>
            <Users className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">{stats.total}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Role Admin</span>
            <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">{stats.adminCount}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Role User</span>
            <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">{stats.userCount}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Suspended</span>
            <ShieldAlert className="w-4 h-4 text-rose-500 dark:text-rose-400" />
          </div>
          <p className="text-2xl font-bold text-rose-700 dark:text-rose-400 tabular-nums">{stats.suspendedCount}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg overflow-x-auto">
          {(
            [
              { key: 'all', label: `Semua (${stats.total})` },
              { key: 'admin', label: `Admin (${stats.adminCount})` },
              { key: 'user', label: `User (${stats.userCount})` },
              { key: 'suspended', label: `Suspended (${stats.suspendedCount})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilterTab(item.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterTab === item.key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau UID..."
            className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* User Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
            Tidak ada pengguna yang cocok dengan filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Pengguna</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Saldo Internal</th>
                  <th className="py-3 px-4">Terdaftar</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filteredUsers.map((u) => {
                  const isSelf = u.uid === currentUserId;
                  const isBusy = busyUid === u.uid;
                  const isEditingBalance = editingBalanceUid === u.uid;
                  return (
                    <tr key={u.uid} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {u.displayName}
                            {isSelf && (
                              <span className="ml-1.5 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                                · Anda
                              </span>
                            )}
                          </p>
                          <p className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                            {u.username ? `@${u.username}` : u.email}
                          </p>
                          <p className="text-slate-400 dark:text-slate-500 font-mono text-[11px] truncate max-w-[220px]">
                            UID: {u.uid}
                          </p>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={u.role}
                          disabled={isSelf || isBusy}
                          onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                          aria-label={`Role untuk ${u.email}`}
                          className={`px-2.5 py-1.5 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60 ${
                            u.role === 'admin'
                              ? 'border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <option value="admin">Admin</option>
                          <option value="user">User</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            u.status === 'active' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {u.status === 'active' ? 'Aktif' : 'Suspended'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isEditingBalance ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              step={1000}
                              value={balanceInput}
                              onChange={(e) => setBalanceInput(e.target.value)}
                              className="w-28 px-2 py-1 text-xs font-mono text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSaveBalance(u)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBalanceUid(null);
                                setBalanceInput('');
                              }}
                              className="px-2 py-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                              {formatRupiah(u.balance)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBalanceUid(u.uid);
                                setBalanceInput(String(u.balance));
                              }}
                              title="Edit saldo internal"
                              className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {new Date(u.createdAtMs).toLocaleDateString('id-ID')}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => void handleStatusToggle(u)}
                          className={`px-3 py-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            u.status === 'active'
                              ? 'text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-950'
                              : 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-950'
                          }`}
                        >
                          {u.status === 'active' ? 'Tangguhkan' : 'Aktifkan'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
