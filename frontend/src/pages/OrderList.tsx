import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { OrderListItem, OrderStatus } from '../types';
import { ORDER_STATUS_LABELS } from '../types';
import { formatDate, formatRupiah } from '../utils';

export function OrderList() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrderListItem | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setOrders(await api.orders.list({ search: search || undefined, status: status || undefined }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  async function handleDelete() {
    if (!deleteTarget) return;
    await api.orders.remove(deleteTarget.id);
    setDeleteTarget(null);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pesanan</h1>
        <Link to="/pesanan/new" className="btn btn-primary">
          + Pesanan Baru
        </Link>
      </div>

      <div className="filter-bar">
        <input
          className="form-control"
          placeholder="Cari nama event..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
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
      {loading ? (
        <p>Memuat...</p>
      ) : orders.length === 0 ? (
        <div className="empty-state">Belum ada pesanan.</div>
      ) : (
        <>
          <div className="list-cards">
            {orders.map((o) => (
              <div className="card" key={o.id}>
                <Link to={`/pesanan/${o.id}`} className="link-plain">
                  <div className="card-row">
                    <div>
                      <div className="card-title">{o.event_name}</div>
                      <div className="card-subtitle">
                        {formatDate(o.event_date)} · {o.customer_name || 'Tanpa customer'} · {o.number_of_pax ?? '-'} pax
                      </div>
                    </div>
                    <span className={`badge badge-${o.status}`}>{ORDER_STATUS_LABELS[o.status as OrderStatus]}</span>
                  </div>
                  <div className="card-row" style={{ marginTop: 8 }}>
                    <span className="card-subtitle">Sales: {formatRupiah(o.total_sales)}</span>
                    <span className="card-subtitle">Profit: {formatRupiah(o.gross_profit)}</span>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal Event</th>
                  <th>Customer</th>
                  <th>Nama Event</th>
                  <th className="num">Pax</th>
                  <th className="num">Sales</th>
                  <th className="num">Profit</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>{formatDate(o.event_date)}</td>
                    <td>{o.customer_name || '-'}</td>
                    <td>{o.event_name}</td>
                    <td className="num">{o.number_of_pax ?? '-'}</td>
                    <td className="num">{formatRupiah(o.total_sales)}</td>
                    <td className="num">{formatRupiah(o.gross_profit)}</td>
                    <td>
                      <span className={`badge badge-${o.status}`}>{ORDER_STATUS_LABELS[o.status as OrderStatus]}</span>
                    </td>
                    <td>
                      <div className="card-actions">
                        <Link to={`/pesanan/${o.id}`} className="btn-icon">
                          👁️
                        </Link>
                        <Link to={`/pesanan/${o.id}/edit`} className="btn-icon">
                          ✏️
                        </Link>
                        <button className="btn-icon" onClick={() => setDeleteTarget(o)}>
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        message={`Apakah Anda yakin ingin menghapus pesanan "${deleteTarget?.event_name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
