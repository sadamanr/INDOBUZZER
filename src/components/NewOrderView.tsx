import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Star,
} from 'lucide-react';
import {
  calculateOrderCost,
  formatRupiah,
  type SmmService,
  type StoredFavorite,
} from '../types/smm';
import { createSmmOrder, type CreateOrderPayload } from '../lib/smmApi';

interface NewOrderViewProps {
  services: SmmService[];
  favorites: StoredFavorite[];
  preselectedServiceId: number | null;
  onClearPreselected: () => void;
  onOrderCreated: (record: {
    orderId: number;
    serviceId: number;
    serviceName: string;
    category: string;
    serviceType: string;
    link: string;
    quantity: number;
    rate: number;
    charge: number;
    canRefill: boolean;
    refillDays: number;
    canCancel: boolean;
    idempotencyKey: string;
  }) => Promise<void>;
  onGoToOrders: () => void;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bp_${crypto.randomUUID()}`;
  }
  return `bp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function NewOrderView({
  services,
  favorites,
  preselectedServiceId,
  onClearPreselected,
  onOrderCreated,
  onGoToOrders,
}: NewOrderViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua Kategori');
  const [serviceIdInput, setServiceIdInput] = useState<string>('');
  const [link, setLink] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1000');
  const [comments, setComments] = useState<string>('');
  const [usernames, setUsernames] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [hashtags, setHashtags] = useState<string>('');
  const [keywords, setKeywords] = useState<string>('');
  const [media, setMedia] = useState<string>('');
  const [groups, setGroups] = useState<string>('');
  const [answerNumber, setAnswerNumber] = useState<string>('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successOrderId, setSuccessOrderId] = useState<number | null>(null);

  useEffect(() => {
    if (preselectedServiceId) {
      setServiceIdInput(String(preselectedServiceId));
      const found = services.find((s) => s.service === preselectedServiceId);
      if (found) {
        setSelectedCategory(found.category);
        const minQty = Number(found.min) || 100;
        setQuantity(String(minQty));
      }
      onClearPreselected();
    }
  }, [preselectedServiceId, services, onClearPreselected]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const s of services) {
      if (s.category) {
        set.add(s.category);
      }
    }
    return ['Semua Kategori', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [services]);

  const filteredServices = useMemo(() => {
    if (selectedCategory === 'Semua Kategori') {
      return services;
    }
    return services.filter((s) => s.category === selectedCategory);
  }, [services, selectedCategory]);

  const selectedService = useMemo(() => {
    const idNum = Number(serviceIdInput);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      return null;
    }
    return services.find((s) => s.service === idNum) ?? null;
  }, [services, serviceIdInput]);

  const serviceTypeLower = (selectedService?.type || 'Default').toLowerCase();
  const isCustomComments = serviceTypeLower.includes('custom comment');
  const isCommentLikes = serviceTypeLower.includes('comment like');
  const isMentionsFollowers = serviceTypeLower.includes('mentions user followers');
  const isMentionsHashtags =
    serviceTypeLower.includes('mentions with hashtags') ||
    serviceTypeLower.includes('mentions hashtag');
  const isMentionsCustomList = serviceTypeLower.includes('mentions custom');
  const isMentionsMedia = serviceTypeLower.includes('mentions media');
  const isSeo = serviceTypeLower.includes('seo');
  const isGroups = serviceTypeLower.includes('group');
  const isPoll = serviceTypeLower.includes('poll');

  const computedCommentsLines = useMemo(() => {
    return comments
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean).length;
  }, [comments]);

  const effectiveQuantity = isCustomComments
    ? computedCommentsLines
    : Math.max(0, Number(quantity) || 0);

  const estimatedCost = useMemo(() => {
    if (!selectedService) {
      return 0;
    }
    return calculateOrderCost(
      Number(selectedService.rate) || 0,
      effectiveQuantity,
      Number(selectedService.min) || 0,
      Number(selectedService.max) || 0
    );
  }, [selectedService, effectiveQuantity]);

  const isInstagramFollower = useMemo(() => {
    if (!selectedService) return false;
    const text = `${selectedService.category} ${selectedService.name}`.toLowerCase();
    return text.includes('instagram') && text.includes('follower');
  }, [selectedService]);

  const handleSelectServiceDropdown = (val: string) => {
    setServiceIdInput(val);
    setError(null);
    setSuccessOrderId(null);
    const found = services.find((s) => String(s.service) === val);
    if (found) {
      setQuantity(String(Number(found.min) || 100));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessOrderId(null);

    const srvNum = Number(serviceIdInput);
    if (!Number.isInteger(srvNum) || srvNum <= 0) {
      setError('Pilih layanan atau masukkan ID layanan yang valid.');
      return;
    }
    if (!link.trim()) {
      setError('Link / username target wajib diisi.');
      return;
    }
    if (effectiveQuantity <= 0) {
      setError(
        isCustomComments
          ? 'Isi minimal satu baris komentar pada kolom comments.'
          : 'Masukkan jumlah pesanan (quantity) yang valid.'
      );
      return;
    }

    if (selectedService) {
      const minQ = Number(selectedService.min) || 1;
      const maxQ = Number(selectedService.max) || 1000000;
      if (effectiveQuantity < minQ || effectiveQuantity > maxQ) {
        setError(
          `Jumlah harus antara ${minQ.toLocaleString('id-ID')} dan ${maxQ.toLocaleString('id-ID')}.`
        );
        return;
      }
    }

    const payload: CreateOrderPayload = {
      service: srvNum,
      link: link.trim(),
      quantity: effectiveQuantity,
      idempotency_key: idempotencyKey.trim() || undefined,
    };

    if (isCustomComments && comments.trim()) payload.comments = comments.trim();
    if (isMentionsCustomList && usernames.trim()) payload.usernames = usernames.trim();
    if ((isCommentLikes || isMentionsFollowers) && username.trim())
      payload.username = username.trim();
    if (isMentionsHashtags && hashtags.trim()) payload.hashtags = hashtags.trim();
    if (isSeo && keywords.trim()) payload.keywords = keywords.trim();
    if (isMentionsMedia && media.trim()) payload.media = media.trim();
    if (isGroups && groups.trim()) payload.groups = groups.trim();
    if (isPoll && answerNumber.trim()) payload.answer_number = answerNumber.trim();

    setSubmitting(true);
    try {
      const result = await createSmmOrder(payload);
      setSuccessOrderId(result.order);

      await onOrderCreated({
        orderId: result.order,
        serviceId: srvNum,
        serviceName: selectedService?.name || `Layanan #${srvNum}`,
        category: selectedService?.category || 'Manual ID',
        serviceType: selectedService?.type || 'Default',
        link: link.trim(),
        quantity: effectiveQuantity,
        rate: selectedService ? Number(selectedService.rate) || 0 : 0,
        charge: estimatedCost,
        canRefill: Boolean(selectedService?.refill),
        refillDays: Number(selectedService?.refill_days || 0),
        canCancel: Boolean(selectedService?.cancel),
        idempotencyKey: idempotencyKey.trim(),
      });

      setIdempotencyKey(generateIdempotencyKey());
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membuat order. Bila timeout, periksa riwayat sebelum mengulang dengan idempotency_key yang sama.';
      setError(msg);
      toast.error('Gagal membuat order', { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Buat Order Baru
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Kirim pesanan baru melalui <code className="font-mono text-xs">action=add</code>. Saldo akun terpotong otomatis sesuai tarif layanan.
        </p>
      </div>

      {/* Favorites Quick Select */}
      {favorites.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
            <span>Akses Cepat Layanan Favorit</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {favorites.map((fav) => (
              <button
                key={fav.docId}
                type="button"
                onClick={() => handleSelectServiceDropdown(String(fav.serviceId))}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 rounded-lg transition-colors truncate max-w-xs cursor-pointer"
              >
                <span className="font-mono font-semibold">#{fav.serviceId}</span> · {fav.serviceName}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Form Area */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
        >
          {error && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-lg p-4 text-sm text-rose-800 dark:text-rose-300 space-y-1">
              <p className="font-semibold">Gagal Memproses Order</p>
              <p>{error}</p>
            </div>
          )}

          {successOrderId && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Order Berhasil Dibuat — ID #{successOrderId}</span>
                </div>
                <p className="text-xs text-emerald-800/90 dark:text-emerald-200/80">
                  ID order sudah disimpan ke riwayat Anda. Pantau statusnya secara berkala tiap 5–15 menit.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToOrders}
                className="px-3.5 py-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cek Riwayat Order
              </button>
            </div>
          )}

          {/* Category + Service ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Kategori Layanan
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                ID Layanan (Manual / Cepat)
              </label>
              <input
                type="number"
                min={1}
                value={serviceIdInput}
                onChange={(e) => setServiceIdInput(e.target.value)}
                placeholder="Contoh: 27700"
                className="w-full px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 tabular-nums"
              />
            </div>
          </div>

          {/* Service Select Dropdown */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Pilih Layanan ({filteredServices.length.toLocaleString('id-ID')} tersedia)
            </label>
            <select
              value={selectedService ? String(selectedService.service) : ''}
              onChange={(e) => handleSelectServiceDropdown(e.target.value)}
              className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
            >
              <option value="">-- Pilih Layanan dari Katalog --</option>
              {filteredServices.slice(0, 500).map((srv) => (
                <option key={srv.service} value={String(srv.service)}>
                  #{srv.service} — {srv.name} ({formatRupiah(srv.rate)}/1k)
                </option>
              ))}
            </select>
          </div>

          {isInstagramFollower && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 leading-relaxed">
                <p className="font-semibold">Pastikan Opsi &ldquo;Laporkan untuk ditinjau&rdquo; Nonaktif</p>
                <p>
                  Buka Instagram → Pengaturan &amp; aktivitas → Ikuti dan undang teman → nonaktifkan{' '}
                  <span className="font-medium">Laporkan untuk ditinjau / Flag for review</span> sebelum order.
                </p>
              </div>
            </div>
          )}

          {/* Target Link */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Link / Username Target <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={500}
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://instagram.com/username atau link postingan"
              className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
            />
          </div>

          {/* Dynamic Type-Specific Fields */}
          {isCustomComments && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Daftar Komentar (<code className="font-mono">comments</code> — 1 komentar per baris)
              </label>
              <textarea
                rows={5}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder={'Keren!\nMantap sekali\nSukses terus'}
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Terhitung {computedCommentsLines} baris komentar (quantity otomatis mengikuti jumlah baris).
              </p>
            </div>
          )}

          {isMentionsCustomList && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Daftar Username (<code className="font-mono">usernames</code> — 1 username per baris)
              </label>
              <textarea
                rows={4}
                value={usernames}
                onChange={(e) => setUsernames(e.target.value)}
                placeholder={'@akun_satu\n@akun_dua'}
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              />
            </div>
          )}

          {(isCommentLikes || isMentionsFollowers) && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Username Terkait (<code className="font-mono">username</code>)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username pemilik komentar / akun target mentions"
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              />
            </div>
          )}

          {isMentionsHashtags && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Hashtags (<code className="font-mono">hashtags</code>)
              </label>
              <input
                type="text"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                placeholder="#jakarta #promo"
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              />
            </div>
          )}

          {isSeo && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Keywords (<code className="font-mono">keywords</code>)
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="kata kunci target SEO"
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              />
            </div>
          )}

          {isMentionsMedia && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Link Media (<code className="font-mono">media</code>)
              </label>
              <input
                type="text"
                value={media}
                onChange={(e) => setMedia(e.target.value)}
                placeholder="https://instagram.com/p/..."
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              />
            </div>
          )}

          {isGroups && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Daftar Grup (<code className="font-mono">groups</code>)
              </label>
              <textarea
                rows={3}
                value={groups}
                onChange={(e) => setGroups(e.target.value)}
                placeholder="Link atau ID grup"
                className="w-full px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              />
            </div>
          )}

          {isPoll && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nomor Pilihan Poll (<code className="font-mono">answer_number</code>)
              </label>
              <input
                type="number"
                min={1}
                value={answerNumber}
                onChange={(e) => setAnswerNumber(e.target.value)}
                placeholder="Contoh: 1"
                className="w-full px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 tabular-nums"
              />
            </div>
          )}

          {/* Quantity & Idempotency Key */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Jumlah (<code className="font-mono">quantity</code>)
              </label>
              <input
                type="number"
                min={1}
                readOnly={isCustomComments}
                value={isCustomComments ? computedCommentsLines : quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={`w-full px-3 py-2.5 text-sm font-mono border border-slate-200 dark:border-slate-700 rounded-lg tabular-nums ${
                  isCustomComments
                    ? 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Idempotency Key (Anti-Dobel)
                </label>
                <button
                  type="button"
                  onClick={() => setIdempotencyKey(generateIdempotencyKey())}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Buat Baru
                </button>
              </div>
              <input
                type="text"
                maxLength={200}
                value={idempotencyKey}
                onChange={(e) => setIdempotencyKey(e.target.value)}
                className="w-full px-3 py-2.5 text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
              />
            </div>
          </div>

          {/* Submit Footer */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Estimasi Biaya (Dibulatkan ke Atas)</p>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {selectedService ? formatRupiah(estimatedCost) : '—'}
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <ShoppingCart className="w-4 h-4" />
              {submitting ? 'Mengirim Order...' : 'Kirim Pesanan Sekarang'}
            </button>
          </div>
        </form>

        {/* Service Details Sidebar */}
        <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Spesifikasi Layanan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Detail parameter dan garansi dari layanan terpilih.
            </p>
          </div>

          {selectedService ? (
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  ID #{selectedService.service} · {selectedService.type}
                </p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {selectedService.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{selectedService.category}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Harga / 1.000</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatRupiah(selectedService.rate)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Min / Max</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {Number(selectedService.min).toLocaleString('id-ID')} -{' '}
                    {Number(selectedService.max).toLocaleString('id-ID')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Kecepatan Rata-rata</span>
                  <span className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
                    <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    {selectedService.average_time || 'Belum ada data'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Garansi & Batal</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {selectedService.refill
                      ? `Refill ${selectedService.refill_days || ''}h`
                      : 'No Refill'}{' '}
                    · {selectedService.cancel ? 'Bisa Cancel' : 'No Cancel'}
                  </span>
                </div>
              </div>

              {selectedService.description && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Catatan Layanan
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed">
                    {selectedService.description}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="py-6 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <Info className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
              <p>
                Pilih layanan dari dropdown atau masukkan ID layanan untuk melihat tarif, min/max, dan garansi refill.
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <span>
              Bila koneksi terputus saat submit, gunakan <code className="font-mono text-slate-700 dark:text-slate-300">idempotency_key</code> yang sama agar tidak terbuat dua order.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
