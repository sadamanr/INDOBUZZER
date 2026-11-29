import { useEffect, useState } from 'react';
import { Download, Monitor, Smartphone, Terminal } from 'lucide-react';

interface ApiV1AndInstallViewProps {
  mode: 'api-v1' | 'install';
  onGoToApiV2: () => void;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function ApiV1AndInstallView({ mode, onGoToApiV2 }: ApiV1AndInstallViewProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installStatus, setInstallStatus] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setInstallStatus(
      choice.outcome === 'accepted'
        ? 'Aplikasi berhasil ditambahkan ke perangkat Anda.'
        : 'Instalasi dibatalkan. Anda dapat mengulang melalui menu browser.'
    );
    setDeferredPrompt(null);
  };

  if (mode === 'api-v1') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Dokumentasi API v1 (Lama)
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              API v1 lama tetap berjalan normal untuk skrip legacy, sementara API v2 direkomendasikan untuk integrasi standar reseller modern.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToApiV2}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buka Dokumentasi API v2
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-sm">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Terminal className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            <span>Perbandingan API v1 vs API v2</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Aspek</th>
                  <th className="py-3 px-4">API v1 (Lama)</th>
                  <th className="py-3 px-4">API v2 (Standar SMM Panel)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">Endpoint</td>
                  <td className="py-3 px-4 font-mono">https://buzzerpanel.id/api/json.php</td>
                  <td className="py-3 px-4 font-mono text-blue-700 dark:text-blue-400">https://buzzerpanel.id/api/v2</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">Kredensial</td>
                  <td className="py-3 px-4">api_key + secret_key</td>
                  <td className="py-3 px-4">Hanya API key (tanpa secret_key)</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">Kompatibilitas Script</td>
                  <td className="py-3 px-4">Integrasi custom lama</td>
                  <td className="py-3 px-4">Standar PerfectPanel &amp; reseller SMM umum</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">Idempotency &amp; Batch</td>
                  <td className="py-3 px-4">Terbatas</td>
                  <td className="py-3 px-4">Mendukung idempotency_key &amp; cek 100 order sekaligus</td>
                </tr>
              </tbody>
            </table>
          </div>

          <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
{`// Contoh migrasi cepat dari v1 ke v2:
// Gunakan endpoint https://buzzerpanel.id/api/v2 dengan POST parameter:
key=API_KEY_ANDA&action=services
key=API_KEY_ANDA&action=add&service=1&link=TARGET&quantity=1000
key=API_KEY_ANDA&action=status&order=23501`}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Install Aplikasi</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Pasang BuzzerPanel Console di layar utama desktop atau ponsel Anda untuk akses lebih cepat layaknya aplikasi native.
        </p>
      </div>

      {deferredPrompt && (
        <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-blue-950 dark:text-blue-200">Browser Mendukung Instalasi Langsung</p>
            <p className="text-xs text-blue-900 dark:text-blue-300">
              Klik tombol di samping untuk memasang shortcut aplikasi langsung ke sistem Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Pasang Sekarang
          </button>
        </div>
      )}

      {installStatus && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/70 rounded-xl p-4 text-sm text-emerald-800 dark:text-emerald-200">
          {installStatus}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <Smartphone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Android &amp; iOS (Mobile)</span>
          </div>
          <ol className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-decimal list-inside leading-relaxed">
            <li>Buka aplikasi ini melalui Google Chrome (Android) atau Safari (iOS).</li>
            <li>Pada Android Chrome, ketuk ikon menu (⋮) lalu pilih <span className="font-semibold text-slate-800 dark:text-slate-200">Tambahkan ke Layar Utama / Install app</span>.</li>
            <li>Pada iOS Safari, ketuk tombol Share lalu pilih <span className="font-semibold text-slate-800 dark:text-slate-200">Add to Home Screen</span>.</li>
          </ol>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <Monitor className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Windows, macOS &amp; Linux (Desktop)</span>
          </div>
          <ol className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-decimal list-inside leading-relaxed">
            <li>Buka aplikasi menggunakan Google Chrome atau Microsoft Edge.</li>
            <li>Klik ikon Install di sisi kanan address bar atau buka menu browser → <span className="font-semibold text-slate-800 dark:text-slate-200">Save and Share / Apps → Install</span>.</li>
            <li>Aplikasi akan terbuka di jendela terpisah tanpa tab browser lain.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
