export type AppTab =
  | 'new-order'
  | 'dashboard'
  | 'orders'
  | 'mass-order-v1'
  | 'mass-order-v2'
  | 'order-chart'
  | 'deposit-add'
  | 'deposit-history'
  | 'services'
  | 'service-speed'
  | 'service-updates'
  | 'refill-request'
  | 'refill-history'
  | 'tickets-list'
  | 'tickets-new'
  | 'api-docs'
  | 'api-docs-v1'
  | 'install-app'
  | 'info-news'
  | 'info-how-to-order'
  | 'info-faq'
  | 'info-contact'
  | 'info-terms'
  | 'info-privacy'
  | 'info-blog'
  | 'account-balance-history'
  | 'account-settings'
  | 'account-security'
  | 'account-sessions'
  | 'account-login-history'
  | 'account-users'
  | 'admin-panel';

export type UserRole = 'admin' | 'user';
export type UserAccountStatus = 'active' | 'suspended';

export interface StoredUserProfile {
  docId: string;
  uid: string;
  displayName: string;
  username?: string;
  email: string;
  photoURL: string;
  role: UserRole;
  status: UserAccountStatus;
  balance: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Processing'
  | 'In progress'
  | 'Completed'
  | 'Partial'
  | 'Canceled'
  | 'Unknown';

export interface SmmService {
  service: number;
  name: string;
  type: string;
  category: string;
  rate: string;
  min: string;
  max: string;
  refill: boolean;
  refill_days?: number | null;
  cancel: boolean;
  dripfeed?: boolean;
  description?: string | null;
  average_time_per_1000?: number | null;
  average_time_per_order?: number | null;
  average_time?: string | null;
  average_samples?: number | null;
  average_updated_at?: string | null;
}

export interface StoredOrder {
  docId: string;
  userId: string;
  orderId: number;
  serviceId: number;
  serviceName: string;
  category: string;
  serviceType: string;
  link: string;
  quantity: number;
  rate: number;
  charge: number;
  startCount: number;
  remains: number;
  status: OrderStatus;
  canRefill: boolean;
  refillDays: number;
  canCancel: boolean;
  idempotencyKey: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StoredRefill {
  docId: string;
  userId: string;
  refillId: number;
  orderId: number;
  serviceName: string;
  status: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StoredFavorite {
  docId: string;
  userId: string;
  serviceId: number;
  serviceName: string;
  category: string;
  rate: number;
  createdAtMs: number;
}

export type DepositStatus = 'Pending' | 'Success' | 'Canceled';

export interface StoredDeposit {
  docId: string;
  userId: string;
  depositId: string;
  method: string;
  amount: number;
  bonus: number;
  status: DepositStatus;
  note: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type TicketStatus = 'Open' | 'Answered' | 'Closed';

export interface StoredTicket {
  docId: string;
  userId: string;
  ticketId: string;
  subject: string;
  category: string;
  orderIdRef: string;
  message: string;
  status: TicketStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StoredLoginLog {
  docId: string;
  userId: string;
  email: string;
  userAgent: string;
  provider: string;
  createdAtMs: number;
}

export interface ApiHealthStatus {
  configured: boolean;
  endpoint: string;
  cachedServicesCount: number;
  cachedServicesAt: string | null;
}

export interface OrderStatusResult {
  charge?: string;
  start_count?: string;
  status?: OrderStatus;
  remains?: string;
  currency?: string;
  error?: string;
}

export const RECOMMENDED_SERVICE_GROUPS = [
  {
    title: 'Instagram Follower',
    ids: [27700, 25193, 17878, 25186],
  },
  {
    title: 'Instagram Views',
    ids: [5325, 6460, 21884, 74, 5624],
  },
  {
    title: 'TikTok Follower',
    ids: [7331, 22678, 6949, 21136, 25476, 25475],
  },
  {
    title: 'TikTok Like',
    ids: [19069, 23603, 25241, 6112, 26014, 9989, 25239],
  },
];

export const API_V2_ERRORS = [
  {
    message: 'Invalid API key',
    description: 'Key kosong/salah, akun nonaktif, atau key di body & header berbeda. Salin ulang key dari menu API.',
  },
  {
    message: 'Gunakan metode POST',
    description: 'Request dikirim dengan GET. Gunakan metode POST.',
  },
  {
    message: 'Incorrect request',
    description: 'Parameter action kosong atau salah tulis.',
  },
  {
    message: 'Too many requests / Too many orders per minute',
    description: 'Melewati batas request (3.000/menit atau 600 order/menit, HTTP 429). Tunggu sebentar lalu coba lagi.',
  },
  {
    message: 'Saldo tidak cukup',
    description: 'Saldo akun BuzzerPanel tidak mencukupi untuk order ini.',
  },
  {
    message: 'Layanan tidak ditemukan / Layanan sedang tidak tersedia',
    description: 'ID layanan salah atau layanan sedang nonaktif. Perbarui daftar layanan via action=services.',
  },
  {
    message: 'Jumlah minimal … / Jumlah maksimal …',
    description: 'quantity berada di luar batas min/max layanan.',
  },
  {
    message: 'Parameter service dan link/data wajib diisi',
    description: 'Parameter wajib untuk action=add belum dikirim.',
  },
  {
    message: 'Incorrect order ID',
    description: 'ID order salah atau bukan milik akun API key ini.',
  },
  {
    message: 'Drip-feed (runs) is not supported',
    description: 'Parameter runs/interval tidak didukung oleh API v2.',
  },
  {
    message: 'Maintenance',
    description: 'Sistem sedang perawatan (HTTP 503). Coba lagi nanti.',
  },
  {
    message: 'Internal error, check your order list before retrying',
    description: 'Gangguan server. Cek riwayat order dulu sebelum mengulang add atau gunakan idempotency_key.',
  },
];

export function formatRupiah(amount: number | string): string {
  const num = typeof amount === 'string' ? Number(amount) : amount;
  if (!Number.isFinite(num)) {
    return 'Rp 0';
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Rumus biaya BuzzerPanel API v2:
 * Biaya = rate / 1.000 * quantity, dibulatkan ke atas.
 * Layanan paket (min = max = 1000): kirim quantity=1000, biaya = rate.
 */
export function calculateOrderCost(rate: number, quantity: number, min: number, max: number): number {
  if (!Number.isFinite(rate) || !Number.isFinite(quantity) || quantity <= 0) {
    return 0;
  }
  if (min === 1000 && max === 1000) {
    return Math.ceil(rate);
  }
  return Math.ceil((rate / 1000) * quantity);
}

export function normalizeOrderStatus(status?: string): OrderStatus {
  const valid: OrderStatus[] = [
    'Pending',
    'Processing',
    'In progress',
    'Completed',
    'Partial',
    'Canceled',
  ];
  if (status && valid.includes(status as OrderStatus)) {
    return status as OrderStatus;
  }
  return 'Unknown';
}
