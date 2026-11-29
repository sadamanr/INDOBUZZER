import {
  type ApiHealthStatus,
  type OrderStatusResult,
  type SmmService,
} from '../types/smm';

export class SmmApiError extends Error {
  code?: string;
  httpStatus: number;

  constructor(message: string, httpStatus = 400, code?: string) {
    super(message);
    this.name = 'SmmApiError';
    this.httpStatus = httpStatus;
    this.code = code;
  }
}

async function postProxy<T>(endpoint: string, body: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({ error: 'Respon server tidak valid.' }));
  if (!response.ok || (data && typeof data === 'object' && 'error' in data)) {
    throw new SmmApiError(
      data?.error || `HTTP ${response.status}`,
      response.status,
      data?.code
    );
  }
  return data as T;
}

export async function fetchApiHealth(): Promise<ApiHealthStatus> {
  const response = await fetch('/api/smm/health');
  if (!response.ok) {
    throw new SmmApiError('Gagal memeriksa status server API.', response.status);
  }
  return (await response.json()) as ApiHealthStatus;
}

export async function fetchBalance(): Promise<{ balance: string; currency: string }> {
  return postProxy<{ balance: string; currency: string }>('/api/smm/balance');
}

export async function fetchServices(
  forceRefresh = false
): Promise<{ services: SmmService[]; cached: boolean; fetchedAt: string }> {
  return postProxy<{ services: SmmService[]; cached: boolean; fetchedAt: string }>(
    '/api/smm/services',
    { forceRefresh }
  );
}

export interface CreateOrderPayload {
  service: number;
  link: string;
  quantity?: number;
  idempotency_key?: string;
  comments?: string;
  usernames?: string;
  username?: string;
  hashtags?: string;
  keywords?: string;
  media?: string;
  groups?: string;
  answer_number?: string;
}

export async function createSmmOrder(
  payload: CreateOrderPayload
): Promise<{ order: number }> {
  return postProxy<{ order: number }>('/api/smm/order', { ...payload });
}

export async function fetchOrderStatus(orderId: number | string): Promise<OrderStatusResult> {
  return postProxy<OrderStatusResult>('/api/smm/status', { order: orderId });
}

export async function fetchBatchOrderStatus(
  orderIds: Array<number | string>
): Promise<Record<string, OrderStatusResult>> {
  return postProxy<Record<string, OrderStatusResult>>('/api/smm/status', {
    orders: orderIds.join(','),
  });
}

export async function requestOrderRefill(
  orderId: number | string
): Promise<{ refill?: number; error?: string }> {
  return postProxy<{ refill?: number; error?: string }>('/api/smm/refill', {
    order: orderId,
  });
}

export async function requestBatchRefill(
  orderIds: Array<number | string>
): Promise<Array<{ order: number; refill: number | { error: string } }>> {
  return postProxy<Array<{ order: number; refill: number | { error: string } }>>(
    '/api/smm/refill',
    { orders: orderIds.join(',') }
  );
}

export async function fetchRefillStatus(
  refillId: number | string
): Promise<{ status?: string; error?: string }> {
  return postProxy<{ status?: string; error?: string }>('/api/smm/refill-status', {
    refill: refillId,
  });
}

export async function fetchBatchRefillStatus(
  refillIds: Array<number | string>
): Promise<Array<{ refill: number; status: string | { error: string } }>> {
  return postProxy<Array<{ refill: number; status: string | { error: string } }>>(
    '/api/smm/refill-status',
    { refills: refillIds.join(',') }
  );
}

export async function cancelSmmOrders(
  orderIds: Array<number | string>
): Promise<Array<{ order: number; cancel: number | { error: string } }>> {
  return postProxy<Array<{ order: number; cancel: number | { error: string } }>>(
    '/api/smm/cancel',
    { orders: orderIds.join(',') }
  );
}
