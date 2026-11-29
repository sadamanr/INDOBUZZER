import { useState } from 'react';
import { Check, Copy, Play, Terminal } from 'lucide-react';
import { API_V2_ERRORS } from '../types/smm';
import {
  fetchBalance,
  fetchOrderStatus,
  fetchRefillStatus,
  fetchServices,
} from '../lib/smmApi';

type EndpointDocId =
  | 'services'
  | 'add'
  | 'status'
  | 'refill'
  | 'refill_status'
  | 'cancel'
  | 'balance';

type CodeLang = 'php' | 'curl-body' | 'curl-header' | 'json';

const CODE_SNIPPETS: Record<CodeLang, { label: string; code: string }> = {
  php: {
    label: 'PHP (cURL)',
    code: `<?php
$post = [
    'key'      => 'API_KEY_ANDA',
    'action'   => 'add',
    'service'  => 1,
    'link'     => 'https://instagram.com/username',
    'quantity' => 1000,
];
$ch = curl_init('https://buzzerpanel.id/api/v2');
curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => http_build_query($post),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 60,
]);
$res = json_decode(curl_exec($ch), true);
if (isset($res['error'])) {
    echo 'Gagal: ' . $res['error'];
} else {
    echo 'Order ID: ' . $res['order'];
}`,
  },
  'curl-body': {
    label: 'cURL (Key di Body)',
    code: `curl -X POST 'https://buzzerpanel.id/api/v2' \\
  -d 'key=API_KEY_ANDA' \\
  -d 'action=status' \\
  -d 'order=23501'`,
  },
  'curl-header': {
    label: 'cURL (Header X-API-Key)',
    code: `curl -X POST 'https://buzzerpanel.id/api/v2' \\
  -H 'X-API-Key: API_KEY_ANDA' \\
  -d 'action=balance'`,
  },
  json: {
    label: 'JSON Request',
    code: `curl -X POST 'https://buzzerpanel.id/api/v2' \\
  -H 'Content-Type: application/json' \\
  -d '{"key":"API_KEY_ANDA","action":"add","service":1,"link":"https://instagram.com/username","quantity":1000}'`,
  },
};

interface ApiDocsViewProps {
  isAdmin: boolean;
}

export function ApiDocsView({ isAdmin }: ApiDocsViewProps) {
  const [activeEndpoint, setActiveEndpoint] = useState<EndpointDocId>('services');
  const [activeCode, setActiveCode] = useState<CodeLang>('php');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Live Safe API Playground (server proxy only)
  const [playgroundAction, setPlaygroundAction] = useState<
    'balance' | 'services' | 'status' | 'refill_status'
  >(isAdmin ? 'balance' : 'services');
  const [playgroundId, setPlaygroundId] = useState('23501');
  const [playgroundLoading, setPlaygroundLoading] = useState(false);
  const [playgroundOutput, setPlaygroundOutput] = useState<string | null>(null);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleRunPlayground = async () => {
    setPlaygroundLoading(true);
    setPlaygroundOutput(null);
    try {
      let result: unknown;
      if (playgroundAction === 'balance') {
        if (!isAdmin) {
          throw new Error('Endpoint cek saldo API pusat hanya tersedia untuk role Admin.');
        }
        result = await fetchBalance();
      } else if (playgroundAction === 'services') {
        const res = await fetchServices(false);
        result = {
          cached: res.cached,
          fetchedAt: res.fetchedAt,
          totalServices: res.services.length,
          sample: res.services.slice(0, 2),
        };
      } else if (playgroundAction === 'status') {
        result = await fetchOrderStatus(playgroundId.trim());
      } else {
        result = await fetchRefillStatus(playgroundId.trim());
      }
      setPlaygroundOutput(JSON.stringify(result, null, 2));
    } catch (err) {
      setPlaygroundOutput(
        JSON.stringify(
          { error: err instanceof Error ? err.message : 'Request gagal' },
          null,
          2
        )
      );
    } finally {
      setPlaygroundLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Dokumentasi API v2 (Standar SMM Panel)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Kompatibel dengan format standar reseller (PerfectPanel &amp; sejenisnya). Semua permintaan menggunakan HTTP POST dengan respon JSON.
        </p>
      </div>

      {/* Specification Summary Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">API URL</span>
          <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 break-all">
            https://buzzerpanel.id/api/v2
          </p>
        </div>
        <div className="p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">HTTP Method &amp; Format</span>
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            POST · form-urlencoded, multipart, JSON
          </p>
        </div>
        <div className="p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Autentikasi</span>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            Body <code className="font-mono">key</code>, header <code className="font-mono">X-API-Key</code>, atau{' '}
            <code className="font-mono">Authorization: Bearer</code>
          </p>
        </div>
        <div className="p-5 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Batas Request (HTTP 429)</span>
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            3.000 req/menit · 600 order/menit
          </p>
        </div>
      </div>

      {/* Alur & Biaya Order */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Alur Order yang Disarankan</h2>
          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside leading-relaxed">
            <li>
              <code className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">services</code> — Ambil daftar layanan dan perbarui berkala (misal tiap 1 jam).
            </li>
            <li>
              <code className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">add</code> — Buat order dan simpan nilai <code className="font-mono text-xs">order</code>. Gunakan <code className="font-mono text-xs">idempotency_key</code>.
            </li>
            <li>
              <code className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">status</code> — Cek progres tiap 5–15 menit (maks 100 ID via <code className="font-mono text-xs">orders</code>) hingga Completed, Partial, atau Canceled.
            </li>
            <li>
              <code className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">refill / cancel</code> — Gunakan untuk layanan bergaransi atau yang mendukung pembatalan.
            </li>
          </ol>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Perhitungan Biaya Order (IDR)</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Kolom <code className="font-mono text-xs text-slate-900 dark:text-slate-100">rate</code> adalah harga per 1.000 dalam Rupiah (sudah termasuk diskon akun bila ada).
          </p>
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 font-mono text-xs text-slate-800 dark:text-slate-200 space-y-1">
            <p>Biaya = ceil(rate / 1.000 * quantity)</p>
            <p className="text-slate-500 dark:text-slate-400">Contoh: rate 19.000, quantity 500 → Rp 9.500</p>
            <p className="text-slate-500 dark:text-slate-400">Layanan paket (min = max = 1000): kirim quantity=1000, biaya = rate</p>
          </div>
        </section>
      </div>

      {/* Endpoint Explorer */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Referensi Action Endpoint</h2>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(
              ['services', 'add', 'status', 'refill', 'refill_status', 'cancel', 'balance'] as const
            ).map((act) => (
              <button
                key={act}
                type="button"
                onClick={() => setActiveEndpoint(act)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeEndpoint === act
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {act}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-4 text-sm">
          {activeEndpoint === 'services' && (
            <div className="space-y-4">
              <p className="text-slate-700 dark:text-slate-300">
                Mengambil semua layanan aktif beserta tarif per 1.000 (Rupiah) dan kecepatan rata-rata 7 hari terakhir.
              </p>
              <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
{`// Request POST body
key=API_KEY_ANDA&action=services

// Contoh Respon JSON
[
  {
    "service": 1,
    "name": "Instagram Followers Indonesia",
    "type": "Default",
    "category": "Instagram Followers",
    "rate": "19000.00",
    "min": "100",
    "max": "100000",
    "refill": true,
    "refill_days": 30,
    "cancel": false,
    "dripfeed": false,
    "description": "Catatan layanan",
    "average_time_per_1000": 8100,
    "average_time": "2 jam 15 menit",
    "average_samples": 10
  }
]`}
              </pre>
            </div>
          )}

          {activeEndpoint === 'add' && (
            <div className="space-y-4">
              <p className="text-slate-700 dark:text-slate-300">
                Membuat pesanan baru. Saldo langsung terpotong sesuai biaya. Parameter tambahan menyesuaikan nilai <code className="font-mono text-xs">type</code> dari <code className="font-mono text-xs">services</code> (<code className="font-mono text-xs">comments</code>, <code className="font-mono text-xs">usernames</code>, <code className="font-mono text-xs">username</code>, <code className="font-mono text-xs">hashtags</code>, <code className="font-mono text-xs">keywords</code>, <code className="font-mono text-xs">media</code>, <code className="font-mono text-xs">groups</code>, <code className="font-mono text-xs">answer_number</code>).
              </p>
              <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
{`// Request Default
key=API_KEY_ANDA&action=add&service=1&link=https://instagram.com/username&quantity=1000&idempotency_key=order-123

// Request Custom Comments
key=API_KEY_ANDA&action=add&service=2&link=https://instagram.com/p/xxx&comments=Keren!%0AMantap

// Respon Sukses / Error
{"order": 23501}
{"error": "Saldo tidak cukup"}`}
              </pre>
            </div>
          )}

          {activeEndpoint === 'status' && (
            <div className="space-y-4">
              <p className="text-slate-700 dark:text-slate-300">
                Mengecek status 1 order via <code className="font-mono text-xs">order</code> atau hingga 100 order sekaligus via <code className="font-mono text-xs">orders</code> dipisah koma. Status: Pending, Processing, In progress, Completed, Partial, Canceled.
              </p>
              <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
{`// Tunggal
key=API_KEY_ANDA&action=status&order=23501
-> {"charge": "1900.00", "start_count": "3572", "status": "Partial", "remains": "157", "currency": "IDR"}

// Batch (maks 100 ID)
key=API_KEY_ANDA&action=status&orders=23501,23502,23503`}
              </pre>
            </div>
          )}

          {activeEndpoint === 'refill' && (
            <div className="space-y-4">
              <p className="text-slate-700 dark:text-slate-300">
                Meminta refill untuk pesanan bergaransi (<code className="font-mono text-xs">refill: true</code>). Mendukung <code className="font-mono text-xs">order</code> tunggal atau <code className="font-mono text-xs">orders</code> hingga 100 ID.
              </p>
              <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
{`key=API_KEY_ANDA&action=refill&order=23501
-> {"refill": 1}`}
              </pre>
            </div>
          )}

          {activeEndpoint === 'refill_status' && (
            <div className="space-y-4">
              <p className="text-slate-700 dark:text-slate-300">
                Mengecek status permintaan refill menggunakan <code className="font-mono text-xs">refill</code> atau <code className="font-mono text-xs">refills</code>.
              </p>
              <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
{`key=API_KEY_ANDA&action=refill_status&refill=1
-> {"status": "Completed"}`}
              </pre>
            </div>
          )}

          {activeEndpoint === 'cancel' && (
            <div className="space-y-4">
              <p className="text-slate-700 dark:text-slate-300">
                Membatalkan order untuk layanan dengan <code className="font-mono text-xs">cancel: true</code>. Saldo dikembalikan setelah provider membatalkan pesanan.
              </p>
              <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
{`key=API_KEY_ANDA&action=cancel&orders=9,2
-> [{"order": 9, "cancel": 1}, {"order": 2, "cancel": {"error": "Order sudah tidak berjalan."}}]`}
              </pre>
            </div>
          )}

          {activeEndpoint === 'balance' && (
            <div className="space-y-4">
              <p className="text-slate-700 dark:text-slate-300">
                Mengecek sisa saldo akun saat ini dalam mata uang IDR.
              </p>
              <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
{`key=API_KEY_ANDA&action=balance
-> {"balance": "100000.00", "currency": "IDR"}`}
              </pre>
            </div>
          )}
        </div>
      </section>

      {/* Live Safe API Proxy Playground */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Uji Coba API Langsung (Melalui Proxy Server)
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            API key tetap aman di server (<code className="font-mono">BUZZERPANEL_API_KEY</code>)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={!isAdmin && playgroundAction === 'balance' ? 'services' : playgroundAction}
            onChange={(e) =>
              setPlaygroundAction(e.target.value as 'balance' | 'services' | 'status' | 'refill_status')
            }
            className="px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
          >
            {isAdmin && <option value="balance">action=balance</option>}
            <option value="services">action=services (2 sampel)</option>
            <option value="status">action=status</option>
            <option value="refill_status">action=refill_status</option>
          </select>

          {(playgroundAction === 'status' || playgroundAction === 'refill_status') && (
            <input
              type="text"
              value={playgroundId}
              onChange={(e) => setPlaygroundId(e.target.value)}
              placeholder={playgroundAction === 'status' ? 'ID Order (mis. 23501)' : 'ID Refill (mis. 1)'}
              className="flex-1 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
            />
          )}

          <button
            type="button"
            onClick={handleRunPlayground}
            disabled={playgroundLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            {playgroundLoading ? 'Menjalankan...' : 'Kirim Request'}
          </button>
        </div>

        {playgroundOutput && (
          <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-emerald-300 p-4 rounded-lg text-xs font-mono overflow-x-auto max-h-72">
            {playgroundOutput}
          </pre>
        )}
      </section>

      {/* Code Examples */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Contoh Implementasi Kode</h2>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(Object.keys(CODE_SNIPPETS) as CodeLang[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setActiveCode(lang)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCode === lang
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {CODE_SNIPPETS[lang].label}
              </button>
            ))}
          </div>
        </div>
        <div className="relative p-6">
          <button
            type="button"
            onClick={() => handleCopy(activeCode, CODE_SNIPPETS[activeCode].code)}
            className="absolute top-9 right-9 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md cursor-pointer"
          >
            {copiedKey === activeCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Salin
              </>
            )}
          </button>
          <pre className="bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 p-4 rounded-lg text-xs font-mono overflow-x-auto">
            {CODE_SNIPPETS[activeCode].code}
          </pre>
        </div>
      </section>

      {/* Error Dictionary Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Daftar Error API v2</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Semua error dikembalikan dalam format JSON <code className="font-mono">{`{"error": "pesan"}`}</code>.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-6">Pesan Error</th>
                <th className="py-3 px-6">Arti &amp; Tindakan yang Perlu Dilakukan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {API_V2_ERRORS.map((err) => (
                <tr key={err.message}>
                  <td className="py-3 px-6 font-mono text-xs font-semibold text-rose-700 dark:text-rose-400 align-top whitespace-nowrap">
                    {err.message}
                  </td>
                  <td className="py-3 px-6 text-xs text-slate-600 dark:text-slate-400 leading-relaxed align-top">
                    {err.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
