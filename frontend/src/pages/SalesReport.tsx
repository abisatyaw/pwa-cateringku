import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type { Customer, SalesReportRow } from '../types';
import { EVENT_TYPE_LABELS, ORDER_STATUS_LABELS } from '../types';
import { formatDate, formatRupiah } from '../utils';

type SortKey = keyof SalesReportRow;

export function SalesReport() {
  const [rows, setRows] = useState<SalesReportRow[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [eventType, setEventType] = useState('');
  const [status, setStatus] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('event_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    api.customers.list().then(setCustomers);
  }, []);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.reports.sales({
        search: search || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        customer_id: customerId ? Number(customerId) : undefined,
        event_type: eventType || undefined,
        status: status || undefined,
      });
      setRows(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, dateFrom, dateTo, customerId, eventType, status]);

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === bv) return 0;
      const cmp = av! > bv! ? 1 : -1;
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  const totals = useMemo(() => {
    const counted = rows.filter((r) => r.status !== 'cancelled');
    return {
      sales: counted.reduce((s, r) => s + r.sales, 0),
      cogs: counted.reduce((s, r) => s + r.cogs, 0),
      profit: counted.reduce((s, r) => s + r.gross_profit, 0),
    };
  }, [rows]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Laporan Penjualan</h1>
      </div>

      <div className="filter-bar">
        <input
          className="form-control"
          placeholder="Cari nama event..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="filter-group">
          <label className="filter-label">Dari Tanggal</label>
          <input className="form-control" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Sampai Tanggal</label>
          <input className="form-control" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </div>
      <div className="filter-bar">
        <select className="form-control" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Semua Customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.customer_name}
            </option>
          ))}
        </select>
        <select className="form-control" value={eventType} onChange={(e) => setEventType(e.target.value)}>
          <option value="">Semua Jenis Event</option>
          {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Semua Status</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="error-text">{error}</p>}

      {!loading && rows.length > 0 && (
        <div className="kpi-grid kpi-grid-3">
          <div className="kpi-card">
            <div className="kpi-label">Total Sales</div>
            <div className="kpi-value">{formatRupiah(totals.sales)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total COGS</div>
            <div className="kpi-value">{formatRupiah(totals.cogs)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Gross Profit</div>
            <div className="kpi-value">{formatRupiah(totals.profit)}</div>
          </div>
        </div>
      )}
      {!loading && rows.length > 0 && (
        <p className="hint-text" style={{ marginTop: -10, marginBottom: 14 }}>
          Total tidak termasuk pesanan yang dibatalkan.
        </p>
      )}

      {loading ? (
        <p>Memuat...</p>
      ) : rows.length === 0 ? (
        <div className="empty-state">Tidak ada data untuk filter ini.</div>
      ) : (
        <div className="table-wrap" style={{ display: 'block' }}>
          <table>
            <thead>
              <tr>
                <th onClick={() => toggleSort('order_date')} style={{ cursor: 'pointer' }}>Order Date</th>
                <th onClick={() => toggleSort('event_date')} style={{ cursor: 'pointer' }}>Event Date</th>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Nama Event</th>
                <th>Jenis</th>
                <th className="num">Pax</th>
                <th className="num" onClick={() => toggleSort('sales')} style={{ cursor: 'pointer' }}>Sales</th>
                <th className="num">COGS</th>
                <th className="num" onClick={() => toggleSort('gross_profit')} style={{ cursor: 'pointer' }}>Profit</th>
                <th className="num">Margin</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.order_id}>
                  <td>{formatDate(r.order_date)}</td>
                  <td>{formatDate(r.event_date)}</td>
                  <td>#{r.order_id}</td>
                  <td>{r.customer_name || '-'}</td>
                  <td>{r.event_name}</td>
                  <td>{EVENT_TYPE_LABELS[r.event_type]}</td>
                  <td className="num">{r.number_of_pax ?? '-'}</td>
                  <td className="num">{formatRupiah(r.sales)}</td>
                  <td className="num">{formatRupiah(r.cogs)}</td>
                  <td className="num">{formatRupiah(r.gross_profit)}</td>
                  <td className="num">{r.margin_percent}%</td>
                  <td>
                    <span className={`badge badge-${r.status}`}>{ORDER_STATUS_LABELS[r.status]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
