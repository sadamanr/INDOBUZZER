import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatRupiah, type StoredOrder } from '../types/smm';
import { OrderTrendsChart } from './OrderTrendsChart';
import { useTheme } from '../lib/theme';

interface OrderAnalyticsViewProps {
  orders: StoredOrder[];
  onCreateOrder: () => void;
}

export function OrderAnalyticsView({ orders, onCreateOrder }: OrderAnalyticsViewProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const cursorFill = isDark ? '#1e293b' : '#f1f5f9';

  const statusStats = useMemo(() => {
    const statuses = ['Pending', 'Processing', 'In progress', 'Completed', 'Partial', 'Canceled'];
    return statuses.map((st) => {
      const items = orders.filter((o) => o.status === st);
      return {
        status: st,
        count: items.length,
        totalCharge: items.reduce((s, o) => s + (Number(o.charge) || 0), 0),
      };
    });
  }, [orders]);

  const dailySpend = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      const d = new Date(o.createdAtMs || Date.now());
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      map.set(key, (map.get(key) || 0) + (Number(o.charge) || 0));
    }
    const res: Array<{ label: string; spend: number }> = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      res.push({
        label: d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        spend: map.get(key) || 0,
      });
    }
    return res;
  }, [orders]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Grafik Pesanan
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Analisis visual jumlah pesanan harian, kategori layanan terpopuler, distribusi status, dan pengeluaran saldo.
        </p>
      </div>

      <OrderTrendsChart orders={orders} onCreateOrder={onCreateOrder} />

      {orders.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status Distribution Chart */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Distribusi Status Pesanan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perbandingan status seluruh order tersimpan.
              </p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusStats} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="status"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridStroke }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: tickColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: cursorFill }}
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '8px',
                      color: isDark ? '#f1f5f9' : '#0f172a',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${Number(value ?? 0)} pesanan`, 'Jumlah']}
                  />
                  <Bar
                    dataKey="count"
                    fill={isDark ? '#60a5fa' : '#0f172a'}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Daily Spend Trend Chart */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Tren Pengeluaran Harian (IDR)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Akumulasi biaya pesanan dalam 14 hari terakhir.
              </p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySpend} margin={{ top: 8, right: 12, left: 10, bottom: 0 }}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridStroke }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '8px',
                      color: isDark ? '#f1f5f9' : '#0f172a',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Total Biaya']}
                  />
                  <Area
                    type="monotone"
                    dataKey="spend"
                    stroke={isDark ? '#60a5fa' : '#2563eb'}
                    strokeWidth={2}
                    fill={isDark ? '#1e3a8a' : '#dbeafe'}
                    fillOpacity={isDark ? 0.45 : 0.8}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
