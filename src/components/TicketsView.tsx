import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, MessageSquare, Send } from 'lucide-react';
import { type StoredTicket, type TicketStatus } from '../types/smm';
import { StatusIndicator } from './StatusIndicator';

interface TicketsViewProps {
  tab: 'list' | 'new';
  tickets: StoredTicket[];
  onCreateTicket: (ticket: {
    ticketId: string;
    subject: string;
    category: string;
    orderIdRef: string;
    message: string;
  }) => Promise<void>;
  onUpdateTicketStatus: (docId: string, status: TicketStatus) => Promise<void>;
  onSwitchTab: (tab: 'list' | 'new') => void;
}

const TICKET_CATEGORIES = [
  'Order Bermasalah / Lambat',
  'Permintaan Refill Manual',
  'Deposit & Saldo',
  'Pertanyaan API & Umum',
];

export function TicketsView({
  tab,
  tickets,
  onCreateTicket,
  onUpdateTicketStatus,
  onSwitchTab,
}: TicketsViewProps) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState(TICKET_CATEGORIES[0]);
  const [orderIdRef, setOrderIdRef] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    setCreatedTicketId(null);
    const ticketId = `TKT-${Date.now().toString().slice(-7)}`;
    try {
      await onCreateTicket({
        ticketId,
        subject: subject.trim(),
        category,
        orderIdRef: orderIdRef.trim(),
        message: message.trim(),
      });
      setCreatedTicketId(ticketId);
      setSubject('');
      setOrderIdRef('');
      setMessage('');
    } catch (err) {
      toast.error('Gagal membuat tiket', {
        description: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan tiket.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {tab === 'new' ? 'Buat Tiket Bantuan' : 'Daftar Tiket'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Laporkan order bermasalah, lambat, belum masuk, atau permintaan refill manual.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => onSwitchTab('list')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'list'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Daftar Tiket ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('new')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'new'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Buat Tiket
          </button>
        </div>
      </div>

      {tab === 'new' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
          >
            {createdTicketId && (
              <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/70 rounded-lg p-4 flex items-center justify-between gap-4 text-sm text-emerald-800 dark:text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Tiket <span className="font-mono font-semibold">{createdTicketId}</span> berhasil dibuat.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchTab('list')}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Lihat Daftar Tiket
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
                >
                  {TICKET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  ID Order Terkait (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={orderIdRef}
                  onChange={(e) => setOrderIdRef(e.target.value)}
                  placeholder="Contoh: 23501, 23502"
                  className="w-full px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Subjek Tiket <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ringkasan kendala Anda"
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pesan / Detail Kendala <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <textarea
                rows={5}
                required
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Sertakan ID order, target link, serta kendala (lambat/belum masuk/refill)."
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 dark:placeholder:text-slate-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Mengirim Tiket...' : 'Kirim Tiket'}
              </button>
            </div>
          </form>

          <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
              <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Kontak Resmi CS BuzzerPanel</span>
            </div>
            <p>
              Untuk respon cepat komplain order atau deposit, hubungi CS resmi via Telegram:{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">@buzzerpanel_cs_bot</span>.
            </p>
            <p>
              Catatan: WhatsApp <span className="font-mono">+628174811337</span> sedang terkena limit (dapat menerima pesan tetapi belum dapat membalas).
            </p>
          </aside>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {tickets.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Belum ada tiket tersimpan</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Buat tiket baru apabila ada kendala order lambat, refill, atau deposit.
              </p>
              <button
                type="button"
                onClick={() => onSwitchTab('new')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                Buat Tiket Pertama
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tickets.map((t) => (
                <div key={t.docId} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{t.ticketId}</span>
                      <span className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-slate-600 dark:text-slate-300">{t.category}</span>
                      {t.orderIdRef && (
                        <>
                          <span className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="font-mono text-slate-600 dark:text-slate-400">Order: {t.orderIdRef}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusIndicator
                        status={t.status === 'Closed' ? 'Completed' : t.status}
                      />
                      {t.status !== 'Closed' && (
                        <button
                          type="button"
                          onClick={() => void onUpdateTicketStatus(t.docId, 'Closed')}
                          className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 underline cursor-pointer"
                        >
                          Tutup Tiket
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.subject}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed">
                    {t.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
