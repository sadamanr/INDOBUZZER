import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Moon, ShieldCheck, Sun, User } from 'lucide-react';
import { formatRupiah, RECOMMENDED_SERVICE_GROUPS, type SmmService } from '../types/smm';
import { useTheme } from '../lib/theme';
import { isValidUsername, normalizeUsername } from '../lib/firebase';

interface LandingAuthPageProps {
  services: SmmService[];
  authBusy: boolean;
  authError: string | null;
  onClearAuthError: () => void;
  onGoogleAuth: (preferredDisplayName?: string) => Promise<void>;
  onUsernameLogin: (username: string, password: string) => Promise<void>;
  onUsernameRegister: (params: {
    username: string;
    password: string;
    displayName?: string;
  }) => Promise<void>;
}

type AuthMode = 'login' | 'register';

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function LandingAuthPage({
  services,
  authBusy,
  authError,
  onClearAuthError,
  onGoogleAuth,
  onUsernameLogin,
  onUsernameRegister,
}: LandingAuthPageProps) {
  const { theme, toggleTheme } = useTheme();
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [regUsername, setRegUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);

  const openAuthMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setLocalError(null);
    onClearAuthError();
    const el = document.getElementById('auth-panel');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleUsernameLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearAuthError();

    const cleanUsername = normalizeUsername(loginUsername);
    if (!isValidUsername(cleanUsername)) {
      setLocalError(
        'Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).'
      );
      return;
    }
    if (loginPassword.length < 6) {
      setLocalError('Password minimal 6 karakter.');
      return;
    }
    void onUsernameLogin(cleanUsername, loginPassword);
  };

  const handleGoogleLoginClick = () => {
    setLocalError(null);
    onClearAuthError();
    void onGoogleAuth();
  };

  const handleUsernameRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearAuthError();

    if (!acceptedTerms) {
      setLocalError('Centang persetujuan syarat & ketentuan terlebih dahulu untuk membuat akun.');
      return;
    }
    const cleanUsername = normalizeUsername(regUsername);
    if (!isValidUsername(cleanUsername)) {
      setLocalError(
        'Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).'
      );
      return;
    }
    const cleanName = fullName.trim();
    if (cleanName.length > 0 && cleanName.length < 2) {
      setLocalError('Nama tampilan minimal 2 karakter atau kosongkan untuk memakai username.');
      return;
    }
    if (regPassword.length < 6) {
      setLocalError('Password minimal 6 karakter.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setLocalError('Konfirmasi password tidak cocok.');
      return;
    }

    void onUsernameRegister({
      username: cleanUsername,
      password: regPassword,
      displayName: cleanName || undefined,
    });
  };

  const handleGoogleRegisterClick = () => {
    setLocalError(null);
    onClearAuthError();

    if (!acceptedTerms) {
      setLocalError('Centang persetujuan syarat & ketentuan terlebih dahulu untuk membuat akun.');
      return;
    }
    const cleanName = fullName.trim();
    if (cleanName.length > 0 && cleanName.length < 2) {
      setLocalError('Nama tampilan minimal 2 karakter atau kosongkan untuk memakai nama Google.');
      return;
    }
    void onGoogleAuth(cleanName || undefined);
  };

  const previewServices = services.slice(0, 5);
  const displayedError = localError || authError;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-150">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 transition-colors duration-150">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-8 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            BuzzerPanel
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#keunggulan"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Keunggulan
            </a>
            <a
              href="#layanan"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Layanan
            </a>
            <a
              href="#api"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              API v2
            </a>
            <button
              type="button"
              onClick={() => openAuthMode('register')}
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Buat Akun
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              className="inline-flex items-center justify-center p-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => openAuthMode('login')}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk Panel
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Proposition */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Konsol Pemasaran Media Sosial · Terintegrasi API v2
                </p>
                <h1 className="text-[clamp(2.15rem,3.6vw,3.35rem)] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.1] text-balance max-w-2xl">
                  Kelola Order Sosial Media &amp; Saldo Akun dalam Satu Panel.
                </h1>
                <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                  Buat pesanan Instagram, TikTok, dan platform sosial lainnya secara tunggal atau
                  massal, pantau progres pengiriman secara berkala, serta kelola deposit dan tiket
                  bantuan dengan login Username &amp; Password maupun akun Google.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openAuthMode('register')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Buat Akun Baru
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#layanan"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Lihat Katalog Layanan
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-6 border-t border-slate-200 dark:border-slate-800 pt-6 max-w-xl">
                <div>
                  <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {services.length > 0 ? services.length.toLocaleString('id-ID') : '4.000+'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Layanan Aktif</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">30 Hari</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Sesi Login Tersimpan</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-slate-900 dark:text-slate-100">QRIS &amp; VA</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Deposit Cepat</p>
                </div>
              </div>
            </div>

            {/* Right Auth Card (Login & Buat Akun via Username/Password atau Google) */}
            <div id="auth-panel" className="lg:col-span-5 flex flex-col justify-center">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => openAuthMode('login')}
                    className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Masuk Akun
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthMode('register')}
                    className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Buat Akun Baru
                  </button>
                </div>

                {displayedError && (
                  <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg p-3.5 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
                    {displayedError}
                  </div>
                )}

                {authMode === 'login' ? (
                  <form onSubmit={handleUsernameLoginSubmit} className="space-y-4">
                    <div className="space-y-1">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        Masuk ke Panel SMM
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Masuk dengan Username &amp; Password atau akun Google Anda. Sesi login
                        disimpan otomatis selama 30 hari sebelum keluar otomatis.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="login-username"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Username
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="login-username"
                            type="text"
                            autoComplete="username"
                            required
                            maxLength={32}
                            value={loginUsername}
                            onChange={(e) => setLoginUsername(e.target.value)}
                            placeholder="contoh: budi_smm"
                            className="w-full pl-9 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="login-password"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="login-password"
                            type={showLoginPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            required
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="Masukkan password"
                            className="w-full pl-9 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((p) => !p)}
                            aria-label={showLoginPassword ? 'Sembunyikan password' : 'Lihat password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {showLoginPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <span>{authBusy ? 'Memverifikasi...' : 'Masuk dengan Username'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="relative flex items-center py-0.5">
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                      <span className="mx-3 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        atau
                      </span>
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleLoginClick}
                      disabled={authBusy}
                      className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <GoogleMark />
                      <span>{authBusy ? 'Menghubungkan Google...' : 'Masuk dengan Google'}</span>
                    </button>

                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          Sesi login tetap aktif selama <span className="font-semibold text-slate-700 dark:text-slate-300">30 hari</span> dan keluar otomatis setelah masa berlaku habis.
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-center text-slate-600 dark:text-slate-400">
                      Belum memiliki akun?{' '}
                      <button
                        type="button"
                        onClick={() => openAuthMode('register')}
                        className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Buat akun baru sekarang
                      </button>
                    </p>
                  </form>
                ) : (
                  <form onSubmit={handleUsernameRegisterSubmit} className="space-y-3.5">
                    <div className="space-y-1">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        Buat Akun Baru
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Daftar menggunakan Username &amp; Password atau langsung dengan Google (role otomatis{' '}
                        <span className="font-semibold text-slate-900 dark:text-slate-100">User</span>).
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="register-username"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Username
                      </label>
                      <input
                        id="register-username"
                        type="text"
                        autoComplete="username"
                        required
                        maxLength={32}
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="Minimal 3 karakter (contoh: budi_smm)"
                        className="w-full px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="register-display-name"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Nama Tampilan / Usaha (Opsional)
                      </label>
                      <input
                        id="register-display-name"
                        type="text"
                        maxLength={120}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Misal: Media Digital Nusantara"
                        className="w-full px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="register-password"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <input
                            id="register-password"
                            type={showRegPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Min. 6 karakter"
                            className="w-full px-3.5 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((p) => !p)}
                            aria-label={showRegPassword ? 'Sembunyikan password' : 'Lihat password'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {showRegPassword ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="register-confirm-password"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Ulangi Password
                        </label>
                        <input
                          id="register-confirm-password"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="Ketik ulang"
                          className="w-full px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
                        />
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600"
                      />
                      <span className="leading-relaxed">
                        Saya menyetujui ketentuan layanan SMM Panel termasuk menonaktifkan opsi
                        &ldquo;Laporkan untuk ditinjau&rdquo; sebelum memesan follower Instagram.
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <span>{authBusy ? 'Mendaftarkan Akun...' : 'Buat Akun dengan Username'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="relative flex items-center py-0.5">
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                      <span className="mx-3 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        atau
                      </span>
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleRegisterClick}
                      disabled={authBusy}
                      className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <GoogleMark />
                      <span>
                        {authBusy ? 'Mendaftarkan Akun...' : 'Buat Akun dengan Google'}
                      </span>
                    </button>

                    <p className="text-xs text-center text-slate-600 dark:text-slate-400 pt-1">
                      Sudah punya akun?{' '}
                      <button
                        type="button"
                        onClick={() => openAuthMode('login')}
                        className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Masuk di sini
                      </button>
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Bento */}
        <section id="keunggulan" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors duration-150">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Alur Operasional Order &amp; Kontrol Akun
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Dirancang untuk pemesan individu maupun reseller dengan pemisahan hak akses admin
                dan user.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  01. Order Tunggal, Mass Order V1/V2 &amp; Idempotency
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Kirim pesanan satuan maupun massal sekaligus dengan kalkulasi biaya otomatis per
                  1.000 unit, dukungan tipe layanan khusus (komentar kustom, poll, mention), dan
                  proteksi <code className="font-mono text-xs">idempotency_key</code>.
                </p>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  02. Saldo Internal per Akun
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Setiap akun memiliki catatan saldo internal pribadi dan riwayat top-up QRIS atau
                  Virtual Account yang terpisah dari saldo pusat operator.
                </p>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  03. Refill &amp; Tiket Bantuan
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Ajukan refill untuk layanan bergaransi, pantau status pengiriman, dan buat tiket
                  komplain langsung dari riwayat pesanan.
                </p>
              </div>

              <div id="api" className="md:col-span-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  04. Integrasi Standar BuzzerPanel API v2
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Tersedia dokumentasi lengkap endpoint API v2 (standar PerfectPanel) dan API v1,
                  contoh kode siap pakai, serta pengujian endpoint langsung setelah masuk panel.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Recommended Services Preview */}
        <section id="layanan" className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 transition-colors duration-150">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Layanan Rekomendasi &amp; Cuplikan Katalog
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Masuk atau buat akun untuk mengakses katalog lengkap serta fitur pemesanan cepat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAuthMode('register')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Daftar &amp; Mulai Order
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  ID Rekomendasi Populer
                </h3>
                <div className="space-y-3 text-xs">
                  {RECOMMENDED_SERVICE_GROUPS.map((group) => (
                    <div key={group.title} className="space-y-1">
                      <p className="font-medium text-slate-700 dark:text-slate-300">{group.title}</p>
                      <p className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {group.ids.map((id) => `#${id}`).join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {previewServices.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <th className="py-3 px-4">ID</th>
                          <th className="py-3 px-4">Nama Layanan</th>
                          <th className="py-3 px-4 text-right">Harga / 1.000</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {previewServices.map((srv) => (
                          <tr key={srv.service}>
                            <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                              #{srv.service}
                            </td>
                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                              <p className="font-medium text-slate-900 dark:text-slate-100">{srv.name}</p>
                              <p className="text-slate-500 dark:text-slate-400">{srv.category}</p>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                              {formatRupiah(srv.rate)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-6 space-y-3 text-xs text-slate-600 dark:text-slate-400">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Highlight Layanan Promo &amp; Cepat
                    </p>
                    <p>
                      ID <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">#47792</span> —
                      Instagram Likes · Refill 30D · 10k/days · Instant ·{' '}
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        Rp 13.163
                      </span>
                    </p>
                    <p>
                      Masuk dengan akun Google Anda untuk melihat seluruh tarif real-time, kecepatan
                      rata-rata layanan, dan membuat pesanan.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 transition-colors duration-150">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-900 dark:text-slate-100">BuzzerPanel</span>
            <span aria-hidden="true">·</span>
            <span>Telegram CS: @buzzerpanel_cs_bot</span>
            <span aria-hidden="true">·</span>
            <span>Channel: @buzzerpanel</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => openAuthMode('login')}
              className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => openAuthMode('register')}
              className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              Buat Akun
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
