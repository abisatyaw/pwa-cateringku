import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import { KpiCard } from '../components/KpiCard';
import type { Dashboard as DashboardData, Period } from '../types';
import { formatRupiah, todayIso } from '../utils';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'today', label: 'Hari Ini' },
  { value: 'week', label: 'Minggu Ini' },
  { value: 'month', label: 'Bulan Ini' },
  { value: 'year', label: 'Tahun Ini' },
  { value: 'custom', label: 'Kustom' },
];

const PIE_COLORS = ['#0f766e', '#14b8a6', '#5eead4', '#f59e0b', '#f97316', '#ef4444', '#6366f1'];

function shortRupiah(v: number): string {
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}M`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}jt`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}rb`;
  return String(v);
}

export function Dashboard() {
  const [period, setPeriod] = useState<Period>('month');
  const [from, setFrom] = useState(todayIso());
  const [to, setTo] = useState(todayIso());
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (period === 'custom' && (!from || !to)) return;
    setLoading(true);
    setError(null);
    api
      .dashboard({ period, from: period === 'custom' ? from : undefined, to: period === 'custom' ? to : undefined })
      .then(setData)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [period, from, to]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>

      <div className="filter-bar">
        <select className="form-control" value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        {period === 'custom' && (
          <>
            <input className="form-control" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <input className="form-control" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </>
        )}
      </div>

      {error && <p className="error-text">{error}</p>}
      {loading || !data ? (
        <p>Memuat...</p>
      ) : (
        <>
          <div className="kpi-grid">
            <KpiCard label="Total Sales" value={formatRupiah(data.kpis.total_sales)} accent />
            <KpiCard label="Total Estimasi COGS" value={formatRupiah(data.kpis.total_cogs)} />
            <KpiCard label="Estimasi Gross Profit" value={formatRupiah(data.kpis.gross_profit)} />
            <KpiCard label="Gross Margin" value={`${data.kpis.gross_margin_percent}%`} />
            <KpiCard label="Jumlah Pesanan" value={String(data.kpis.order_count)} />
            <KpiCard label="Total Pax" value={String(data.kpis.total_pax)} />
          </div>

          <div className="charts-grid">
            <div className="chart-section">
              <h2>Tren Penjualan</h2>
              {data.sales_trend.length === 0 ? (
                <div className="empty-state">Belum ada data.</div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={data.sales_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={shortRupiah} tick={{ fontSize: 12 }} width={50} />
                    <Tooltip formatter={(v) => formatRupiah(Number(v))} />
                    <Line
                      type="monotone"
                      dataKey="sales"
                      stroke="#0f766e"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="chart-section">
              <h2>Sales vs COGS vs Profit</h2>
              {data.sales_trend.length === 0 ? (
                <div className="empty-state">Belum ada data.</div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.sales_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tickFormatter={shortRupiah} tick={{ fontSize: 12 }} width={50} />
                    <Tooltip formatter={(v) => formatRupiah(Number(v))} />
                    <Legend />
                    <Bar dataKey="sales" name="Sales" fill="#0f766e" isAnimationActive={false} />
                    <Bar dataKey="cogs" name="COGS" fill="#f59e0b" isAnimationActive={false} />
                    <Bar dataKey="gross_profit" name="Profit" fill="#5eead4" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="chart-section">
              <h2>Penjualan per Kategori</h2>
              {data.sales_by_category.length === 0 ? (
                <div className="empty-state">Belum ada data.</div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={data.sales_by_category}
                      dataKey="sales"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={(entry) => String(entry.name ?? '')}
                      isAnimationActive={false}
                    >
                      {data.sales_by_category.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatRupiah(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="chart-section">
              <h2>Best Seller (Top 10 by Qty)</h2>
              {data.best_sellers.length === 0 ? (
                <div className="empty-state">Belum ada data.</div>
              ) : (
                <ol className="rank-list">
                  {data.best_sellers.map((row, i) => (
                    <li key={row.menu_name}>
                      <span>
                        <span className="rank-index">{i + 1}.</span>
                        {row.menu_name}
                      </span>
                      <strong>{row.quantity.toLocaleString('id-ID')}</strong>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="chart-section">
              <h2>Menu Paling Menguntungkan (Top 10)</h2>
              {data.most_profitable.length === 0 ? (
                <div className="empty-state">Belum ada data.</div>
              ) : (
                <ol className="rank-list">
                  {data.most_profitable.map((row, i) => (
                    <li key={row.menu_name}>
                      <span>
                        <span className="rank-index">{i + 1}.</span>
                        {row.menu_name}
                      </span>
                      <strong>{formatRupiah(row.profit)}</strong>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
