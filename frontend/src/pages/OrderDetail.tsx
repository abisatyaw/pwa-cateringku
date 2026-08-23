import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Order } from '../types';
import { EVENT_TYPE_LABELS, ORDER_STATUS_LABELS } from '../types';
import { formatDate, formatRupiah } from '../utils';

export function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    api.orders.get(Number(id)).then(setOrder);
  }, [id]);

  async function handleDelete() {
    if (!order) return;
    await api.orders.remove(order.id);
    navigate('/pesanan');
  }

  if (!order) return <p>Memuat...</p>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{order.event_name}</h1>
        <div className="section-actions">
          <Link to={`/pesanan/${order.id}/edit`} className="btn btn-secondary">
            Edit
          </Link>
          <button className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
            Hapus
          </button>
        </div>
      </div>

      <div className="summary-card">
        <div className="card-subtitle" style={{ color: '#fff', opacity: 0.85 }}>
          RINGKASAN PESANAN
        </div>
        <div className="summary-grid">
          <div>
            <div className="summary-item-label">Sales</div>
            <div className="summary-item-value">{formatRupiah(order.total_sales)}</div>
          </div>
          <div>
            <div className="summary-item-label">COGS</div>
            <div className="summary-item-value">{formatRupiah(order.total_cogs)}</div>
          </div>
          <div>
            <div className="summary-item-label">Estimasi Gross Profit</div>
            <div className="summary-item-value">{formatRupiah(order.gross_profit)}</div>
          </div>
          <div>
            <div className="summary-item-label">Margin</div>
            <div className="summary-item-value">{order.gross_margin_percent}%</div>
          </div>
          <div>
            <div className="summary-item-label">Pax</div>
            <div className="summary-item-value">{order.number_of_pax ?? '-'}</div>
          </div>
          <div>
            <div className="summary-item-label">Status</div>
            <div className="summary-item-value">{ORDER_STATUS_LABELS[order.status]}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-row">
          <span className="card-subtitle">Tanggal Event</span>
          <strong>{formatDate(order.event_date)}</strong>
        </div>
        <div className="card-row" style={{ marginTop: 8 }}>
          <span className="card-subtitle">Tanggal Order</span>
          <strong>{formatDate(order.order_date)}</strong>
        </div>
        <div className="card-row" style={{ marginTop: 8 }}>
          <span className="card-subtitle">Customer</span>
          <strong>{order.customer?.customer_name || '-'}</strong>
        </div>
        <div className="card-row" style={{ marginTop: 8 }}>
          <span className="card-subtitle">Jenis Event</span>
          <strong>{EVENT_TYPE_LABELS[order.event_type]}</strong>
        </div>
        <div className="card-row" style={{ marginTop: 8 }}>
          <span className="card-subtitle">Lokasi</span>
          <strong>{order.event_location || '-'}</strong>
        </div>
        {order.notes && (
          <div className="card-row" style={{ marginTop: 8 }}>
            <span className="card-subtitle">Catatan</span>
            <strong>{order.notes}</strong>
          </div>
        )}
      </div>

      <h2 className="page-title" style={{ fontSize: 16, marginTop: 20 }}>
        Menu Dipesan
      </h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Menu</th>
              <th className="num">Qty</th>
              <th className="num">Harga</th>
              <th className="num">Sales</th>
              <th className="num">Profit</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td>{item.menu_name_snapshot}</td>
                <td className="num">{item.quantity}</td>
                <td className="num">{formatRupiah(item.selling_price_snapshot)}</td>
                <td className="num">{formatRupiah(item.sales_total)}</td>
                <td className="num">{formatRupiah(item.profit_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        message="Apakah Anda yakin ingin menghapus pesanan ini?"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
