import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { RECOMMENDED_SERVICE_GROUPS } from '../types/smm';

export type InfoSubTab =
  | 'news'
  | 'how-to-order'
  | 'faq'
  | 'contact'
  | 'terms'
  | 'privacy'
  | 'blog';

interface InfoViewsProps {
  tab: InfoSubTab;
  onSelectServiceForOrder: (serviceId: number) => void;
  onCreateTicket: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'Mengapa follower Instagram tidak bertambah setelah status Completed?',
    a: 'Pastikan Anda telah menonaktifkan opsi "Laporkan untuk ditinjau" (Flag for review) pada pengaturan Instagram sebelum melakukan order. Jika opsi tersebut aktif, follower yang masuk akan tertahan dan memerlukan persetujuan manual.',
  },
  {
    q: 'Bagaimana perhitungan biaya order di API v2?',
    a: 'rate adalah harga per 1.000 dalam Rupiah. Biaya = rate ÷ 1.000 × quantity dibulatkan ke atas. Untuk layanan paket (min = max = 1000), kirim quantity=1000 dan biayanya sama dengan rate.',
  },
  {
    q: 'Apa yang terjadi jika status order Partial atau Canceled?',
    a: 'Jika order berstatus Partial, sisa jumlah yang belum terkirim (remains) akan dikembalikan saldonya secara otomatis. Jika Canceled, seluruh dana order dikembalikan.',
  },
  {
    q: 'Kapan saya bisa mengajukan Refill?',
    a: 'Refill hanya tersedia pada layanan yang memiliki keterangan refill: true dan masih dalam masa garansi hari (refill_days). Gunakan menu Permintaan Refill atau action=refill.',
  },
  {
    q: 'Mengapa saya harus memakai idempotency_key?',
    a: 'Jika koneksi terputus atau timeout saat memanggil action=add, mengirim ulang request dengan idempotency_key yang sama akan mengembalikan ID order yang sama dan mencegah pemotongan saldo ganda.',
  },
];

export function InfoViews({
  tab,
  onSelectServiceForOrder,
  onCreateTicket,
}: InfoViewsProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (tab === 'news') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Berita &amp; Informasi</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pemberitahuan resmi operasional, promo layanan, dan rekomendasi ID terbaru.
          </p>
        </div>

        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Penting: Nonaktifkan &ldquo;Laporkan untuk ditinjau&rdquo; untuk Instagram Follower</span>
          </div>
          <p className="text-xs text-rose-900 dark:text-rose-200/90 leading-relaxed">
            Tidak ada refill/refund apabila opsi ini belum dinonaktifkan karena follower tertahan konfirmasi manual akun Instagram.
          </p>
          <p className="text-xs text-rose-900 dark:text-rose-200/90">
            Indonesia: Pengaturan dan aktivitas &gt; Ikuti dan undang teman &gt; Laporkan untuk ditinjau (nonaktifkan)
            <br />
            English: Settings and privacy &gt; Follow and invite friends &gt; Flag for review (disable)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Emergency Instagram Follower &amp; Like
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              ID <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">47792</span> — Instagram Likes · REFILL 30D · 10k/days · INSTANT ·{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">Rp 13.163</span>
            </p>
            <button
              type="button"
              onClick={() => onSelectServiceForOrder(47792)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
            >
              Pesan ID 47792 <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Top-Up &amp; Keamanan Akun</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Gunakan metode <span className="font-semibold text-slate-800 dark:text-slate-200">QRIS</span> atau{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">Virtual Account</span> agar deposit masuk lebih cepat. Daftarkan email aktif dan aktifkan 2FA untuk keamanan akun Anda.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Channel Telegram: <span className="font-mono text-slate-800 dark:text-slate-200">@buzzerpanel</span>
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Daftar ID Layanan Rekomendasi</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {RECOMMENDED_SERVICE_GROUPS.map((g) => (
              <div key={g.title} className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">{g.title}</h3>
                <div className="flex flex-wrap gap-2">
                  {g.ids.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectServiceForOrder(id)}
                      className="px-2.5 py-1.5 text-xs font-mono font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer"
                    >
                      #{id}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'how-to-order') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Cara Pesan Layanan</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Panduan langkah demi langkah untuk member baru sebelum membuat pesanan.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {[
            {
              step: '01. Pilih Kategori & Layanan',
              body: 'Buka menu Pesan Baru atau Daftar Layanan, lalu cari layanan sesuai platform (Instagram, TikTok, YouTube, dll). Periksa batas min/max, harga per 1.000, serta garansi Refill/Cancel.',
            },
            {
              step: '02. Periksa Syarat Akun Target',
              body: 'Pastikan akun target tidak dikunci (Public). Khusus Instagram Followers, nonaktifkan opsi "Laporkan untuk ditinjau / Flag for review" di pengaturan privasi akun.',
            },
            {
              step: '03. Isi Link/Username & Jumlah',
              body: 'Masukkan tautan postingan atau username yang valid serta jumlah pesanan. Untuk layanan Custom Comments, tulis satu komentar per baris.',
            },
            {
              step: '04. Pantau Status & Ajukan Refill bila Perlu',
              body: 'Setelah order dikirim, ID order otomatis tersimpan di Riwayat Pesanan. Pantau progres tiap 5–15 menit hingga Completed.',
            },
          ].map((item) => (
            <div key={item.step} className="p-6 space-y-1.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.step}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'faq') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Pertanyaan Umum (FAQ)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Jawaban atas kendala yang paling sering ditanyakan terkait pesanan, refill, dan API v2.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="p-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (tab === 'contact') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Kontak Dukungan</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Hubungi tim dukungan untuk komplain order, deposit, atau kendala teknis.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100 text-sm">
              <Send className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Telegram CS</span>
            </div>
            <p className="font-mono text-xs text-slate-800 dark:text-slate-200">@buzzerpanel_cs_bot</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Saluran prioritas untuk komplain order &amp; top-up.</p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100 text-sm">
              <MessageCircle className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              <span>Channel Telegram</span>
            </div>
            <p className="font-mono text-xs text-slate-800 dark:text-slate-200">@buzzerpanel</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Info pembaruan layanan, promo, dan pengumuman resmi.</p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100 text-sm">
              <Mail className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              <span>Tiket Bantuan</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">WhatsApp +628174811337 sedang terkena limit balasan.</p>
            <button
              type="button"
              onClick={onCreateTicket}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Buat Tiket Sekarang
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'terms') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Syarat &amp; Ketentuan</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Ketentuan penggunaan layanan SMM Panel dan integrasi API.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <p>1. Pengguna bertanggung jawab memastikan target link atau username dalam kondisi publik dan benar sebelum mengirimkan pesanan.</p>
          <p>2. Tidak ada pengembalian dana untuk pesanan yang gagal akibat akun target berstatus privat atau fitur &ldquo;Laporkan untuk ditinjau&rdquo; masih aktif.</p>
          <p>3. Jangan melakukan order ganda ke link yang sama sebelum pesanan sebelumnya berstatus Completed, Partial, atau Canceled.</p>
          <p>4. Penggunaan API wajib mematuhi batas kecepatan maksimal 3.000 request/menit dan 600 order/menit.</p>
        </div>
      </div>
    );
  }

  if (tab === 'privacy') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Kebijakan Privasi</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Perlindungan data akun, riwayat pesanan, dan kredensial API.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <p>1. Kredensial API BuzzerPanel disimpan secara privat di sisi server melalui environment variable dan tidak pernah dikirim ke browser pengguna.</p>
          <p>2. Riwayat order, refill, deposit, tiket, dan log sesi yang disinkronkan via Google Auth disimpan pada koleksi pribadi masing-masing pengguna di Firestore.</p>
          <p>3. Kami tidak pernah membagikan data pesanan atau profil akun Anda kepada pihak ketiga di luar pemrosesan API penyedia layanan.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Blog &amp; Panduan Teknis</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Artikel praktik terbaik pengelolaan SMM panel dan otomasi reseller API v2.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            title: 'Menggunakan Idempotency Key agar Order Reseller Anti-Dobel',
            date: 'Panduan API v2',
            summary:
              'Pelajari cara mengirim X-Idempotency-Key unik pada action=add sehingga retry setelah timeout selalu aman dan tidak memotong saldo dua kali.',
          },
          {
            title: 'Optimasi Sinkronisasi Status Batch hingga 100 Order Sekaligus',
            date: 'Efisiensi Reseller',
            summary:
              'Gunakan parameter orders=id1,id2,... pada action=status setiap 5–15 menit untuk memantau ratusan pesanan tanpa membebani rate limit API.',
          },
          {
            title: 'Checklist Sebelum Order Instagram Follower agar Tidak Tertahan Review',
            date: 'Tips Operasional',
            summary:
              'Langkah menonaktifkan Flag for Review di Instagram agar follower masuk penuh tanpa tertahan konfirmasi manual.',
          },
          {
            title: 'Memilih Layanan Tercepat dari Data Average Time 7 Hari',
            date: 'Analitik Layanan',
            summary:
              'Cara membaca average_time_per_1000 dan average_samples dari action=services di halaman Monitoring Kecepatan.',
          },
        ].map((post) => (
          <article key={post.title} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">{post.date}</span>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{post.title}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{post.summary}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
