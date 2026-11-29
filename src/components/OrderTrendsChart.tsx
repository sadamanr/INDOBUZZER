import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatRupiah, type StoredOrder } from '../types/smm';
import { useTheme } from '../lib/theme';

interface OrderTrendsChartProps {
  orders: StoredOrder[];
  onCreateOrder: () => void;
}

type ChartMode = 'daily' | 'category';

interface DailyPoint {
  label: string;
  fullDate: string;
  count: number;
  totalCharge: number;
}

interface CategoryPoint {
  label: string;
  fullCategory: string;
  count: number;
  totalCharge: number;
}

function toDayKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function OrderTrendsChart({ orders, onCreateOrder }: OrderTrendsChartProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const categoryTickColor = isDark ? '#cbd5e1' : '#334155';
  const cursorFill = isDark ? '#1e293b' : '#f1f5f9';
  const [mode, setMode] = useState<ChartMode>('daily');

  const dailyData = useMemo<DailyPoint[]>(() => {
    const counts = new Map<string, { count: number; totalCharge: number }>();
    for (const ord of orders) {
      const key = toDayKey(ord.createdAtMs || Date.now());
      const prev = counts.get(key) || { count: 0, totalCharge: 0 };
      counts.set(key, {
        count: prev.count + 1,
        totalCharge: prev.totalCharge + (Number(ord.charge) || 0),
      });
    }

    const days: DailyPoint[] = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = toDayKey(d.getTime());
      const entry = counts.get(key) || { count: 0, totalCharge: 0 };
      days.push({
        label: d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        fullDate: d.toLocaleDateString('id-ID', {
          weekday: 'short',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
        count: entry.count,
        totalCharge: entry.totalCharge,
      });
    }
    return days;
  }, [orders]);

  const categoryData = useMemo<CategoryPoint[]>(() => {
    const map = new Map<string, { count: number; totalCharge: number }>();
    for (const ord of orders) {
      const cat = (ord.category || 'Lainnya').trim() || 'Lainnya';
      const prev = map.get(cat) || { count: 0, totalCharge: 0 };
      map.set(cat, {
        count: prev.count + 1,
        totalCharge: prev.totalCharge + (Number(ord.charge) || 0),
      });
    }

    return Array.from(map.entries())
      .map(([cat, val]) => ({
        label: cat.length > 22 ? `${cat.slice(0, 20)}...` : cat,
        fullCategory: cat,
        count: val.count,
        totalCharge: val.totalCharge,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [orders]);

  const totalSpend = useMemo(
    () => orders.reduce((acc, o) => acc + (Number(o.charge) || 0), 0),
    [orders]
  );

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Tren Jumlah Pesanan
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {orders.length > 0
              ? `${orders.length.toLocaleString('id-ID')} pesanan tersimpan · Total biaya ${formatRupiah(totalSpend)}`
              : 'Visualisasi jumlah pesanan berdasarkan riwayat order akun Anda'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('daily')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'daily'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Per Hari (14 Hari)
          </button>
          <button
            type="button"
            onClick={() => setMode('category')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'category'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Per Kategori Layanan
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center text-center px-4 space-y-3">
          <BarChart3 className="w-8 h-8 text-slate-300 dark:text-slate-600" />
          <div className="space-y-1 max-w-md">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Belum ada data pesanan untuk ditampilkan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Grafik tren harian dan kategori layanan akan muncul otomatis setelah Anda membuat pesanan atau mengimpor ID order di halaman Riwayat Order.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateOrder}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buat Order Pertama
          </button>
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {mode === 'daily' ? (
              <BarChart data={dailyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 12 }}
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
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const point = payload[0].payload as DailyPoint;
                    return (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{point.fullDate}</p>
                        <p className="text-slate-600 dark:text-slate-400 tabular-nums">
                          Jumlah Pesanan:{' '}
                          <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                            {point.count}
                          </span>
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 tabular-nums">
                          Total Biaya:{' '}
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                            {formatRupiah(point.totalCharge)}
                          </span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Jumlah Pesanan"
                  fill={isDark ? '#3b82f6' : '#2563eb'}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            ) : (
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 8, bottom: 0 }}
              >
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={150}
                  tick={{ fill: categoryTickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: cursorFill }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const point = payload[0].payload as CategoryPoint;
                    return (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1 max-w-xs">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{point.fullCategory}</p>
                        <p className="text-slate-600 dark:text-slate-400 tabular-nums">
                          Jumlah Pesanan:{' '}
                          <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                            {point.count}
                          </span>
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 tabular-nums">
                          Total Biaya:{' '}
                          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                            {formatRupiah(point.totalCharge)}
                          </span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Jumlah Pesanan"
                  fill={isDark ? '#3b82f6' : '#2563eb'}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
