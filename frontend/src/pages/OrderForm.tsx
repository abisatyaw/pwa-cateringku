import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { SearchableSelect } from '../components/SearchableSelect';
import type { Customer, Menu, OrderInput, OrderStatus } from '../types';
import { ORDER_STATUS_LABELS } from '../types';
import { formatRupiah, todayIso } from '../utils';

interface LineItem {
  menu_id: number;
  quantity: number;
}

const EMPTY_EVENT = {
  event_date: todayIso(),
  customer_id: null as number | null,
  event_name: '',
  event_type: '',
  event_location: '',
  number_of_pax: null as number | null,
  notes: '',
  status: 'draft' as OrderStatus,
};

export function OrderForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [eventTypeOptions, setEventTypeOptions] = useState<string[]>([]);
  const [event, setEvent] = useState(EMPTY_EVENT);
  const [items, setItems] = useState<LineItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pickMenuId, setPickMenuId] = useState<number | ''>('');

  useEffect(() => {
    api.menus.list({ status: 'active' }).then(setMenus);
    api.customers.list().then(setCustomers);
    api.settings.listOptions('event_type').then((opts) => setEventTypeOptions(opts.map((o) => o.value)));
  }, []);

  useEffect(() => {
    if (isEdit) {
      api.orders.get(Number(id)).then((o) => {
        setEvent({
          event_date: o.event_date,
          customer_id: o.customer_id,
          event_name: o.event_name,
          event_type: o.event_type,
          event_location: o.event_location ?? '',
          number_of_pax: o.number_of_pax,
          notes: o.notes ?? '',
          status: o.status,
        });
        setItems(o.items.map((i) => ({ menu_id: i.menu_id, quantity: i.quantity })));
      });
    }
  }, [id, isEdit]);

  function menuById(mid: number): Menu | undefined {
    return menus.find((m) => m.id === mid);
  }

  const totals = useMemo(() => {
    let sales = 0;
    let cogs = 0;
    let qty = 0;
    for (const item of items) {
      const menu = menuById(item.menu_id);
      if (!menu) continue;
      sales += menu.selling_price * item.quantity;
      cogs += menu.cogs * item.quantity;
      qty += item.quantity;
    }
    const profit = sales - cogs;
    const margin = sales ? (profit / sales) * 100 : 0;
    return { sales, cogs, profit, margin, qty };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, menus]);

  function addItem() {
    if (!pickMenuId) return;
    const existing = items.find((i) => i.menu_id === pickMenuId);
    if (existing) {
      setItems(items.map((i) => (i.menu_id === pickMenuId ? { ...i, quantity: i.quantity + 1 } : i)));
    } else {
      setItems([...items, { menu_id: Number(pickMenuId), quantity: 1 }]);
    }
    setPickMenuId('');
  }

  function updateQty(menu_id: number, quantity: number) {
    setItems(items.map((i) => (i.menu_id === menu_id ? { ...i, quantity } : i)));
  }

  function removeItem(menu_id: number) {
    setItems(items.filter((i) => i.menu_id !== menu_id));
  }

  function validateStep1(): boolean {
    if (!event.event_date) {
      setError('Tanggal event wajib diisi.');
      return false;
    }
    if (!event.event_name.trim()) {
      setError('Nama event wajib diisi.');
      return false;
    }
    if (!event.event_type) {
      setError('Jenis event wajib dipilih.');
      return false;
    }
    setError(null);
    return true;
  }

  function goToStep2() {
    if (validateStep1()) setStep(2);
  }

  function goToStep3() {
    if (items.length === 0) {
      setError('Tambahkan minimal satu menu.');
      return;
    }
    if (items.some((i) => i.quantity <= 0)) {
      setError('Jumlah harus lebih dari 0.');
      return;
    }
    setError(null);
    setStep(3);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const payload: OrderInput = {
      event_date: event.event_date,
      customer_id: event.customer_id,
      event_name: event.event_name,
      event_type: event.event_type,
      event_location: event.event_location || null,
      number_of_pax: event.number_of_pax,
      notes: event.notes || null,
      status: event.status,
      items: items.map((i) => ({ menu_id: i.menu_id, quantity: i.quantity })),
    };
    try {
      const saved = isEdit
        ? await api.orders.update(Number(id), payload)
        : await api.orders.create(payload);
      navigate(`/pesanan/${saved.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Edit Pesanan' : 'Pesanan Baru'}</h1>
      </div>

      <div className="step-indicator">
        {[1, 2, 3].map((s) => (
          <div key={s} className={`step-dot${step >= s ? ' step-dot-active' : ''}`} />
        ))}
      </div>

      {step === 1 && (
        <div>
          <div className="form-group">
            <label className="form-label">Tanggal Event *</label>
            <input
              className="form-control"
              type="date"
              value={event.event_date}
              onChange={(e) => setEvent({ ...event, event_date: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Customer</label>
            <SearchableSelect
              value={event.customer_id !== null ? String(event.customer_id) : ''}
              onChange={(v) => setEvent({ ...event, customer_id: v ? Number(v) : null })}
              options={[
                { value: '', label: '- Tanpa customer -' },
                ...customers.map((c) => ({ value: String(c.id), label: c.customer_name })),
              ]}
              placeholder="Pilih customer"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Nama Event *</label>
            <input
              className="form-control"
              value={event.event_name}
              onChange={(e) => setEvent({ ...event, event_name: e.target.value })}
              placeholder="Masukan Nama Event"
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Jenis Event *</label>
              <SearchableSelect
                value={event.event_type}
                onChange={(v) => setEvent({ ...event, event_type: v })}
                options={eventTypeOptions}
                placeholder="Pilih jenis event"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Jumlah Pax</label>
              <input
                className="form-control"
                type="number"
                inputMode="numeric"
                min={0}
                value={event.number_of_pax ?? ''}
                onChange={(e) =>
                  setEvent({ ...event, number_of_pax: e.target.value ? Number(e.target.value) : null })
                }
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Lokasi</label>
            <input
              className="form-control"
              value={event.event_location}
              onChange={(e) => setEvent({ ...event, event_location: e.target.value })}
              placeholder="Masukan Lokasi Event"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-control"
              value={event.status}
              onChange={(e) => setEvent({ ...event, status: e.target.value as OrderStatus })}
            >
              {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Catatan</label>
            <textarea
              className="form-control"
              value={event.notes}
              onChange={(e) => setEvent({ ...event, notes: e.target.value })}
            />
          </div>

          {error && <p className="error-text">{error}</p>}

          <button className="btn btn-primary btn-block" onClick={goToStep2}>
            Lanjut: Pilih Menu
          </button>
        </div>
      )}

      {step === 2 && (
        <div>
          <div className="form-row" style={{ marginBottom: 14 }}>
            <SearchableSelect
              value={pickMenuId === '' ? '' : String(pickMenuId)}
              onChange={(v) => setPickMenuId(v ? Number(v) : '')}
              options={menus.map((m) => ({ value: String(m.id), label: `${m.menu_name} (${formatRupiah(m.selling_price)})` }))}
              placeholder="- Pilih menu -"
            />
            <button type="button" className="btn btn-secondary" onClick={addItem}>
              + Tambah
            </button>
          </div>

          {items.length === 0 ? (
            <div className="empty-state">Belum ada menu dipilih.</div>
          ) : (
            <div className="card">
              {items.map((item) => {
                const menu = menuById(item.menu_id);
                if (!menu) return null;
                return (
                  <div className="order-item-row" key={item.menu_id}>
                    <div style={{ flex: 1 }}>
                      <div className="card-title">{menu.menu_name}</div>
                      <div className="card-subtitle">{formatRupiah(menu.selling_price)} / {menu.unit || 'unit'}</div>
                    </div>
                    <input
                      className="form-control qty-input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => updateQty(item.menu_id, Number(e.target.value))}
                    />
                    <button type="button" className="btn-icon" onClick={() => removeItem(item.menu_id)}>
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="card" style={{ background: '#f0fdfa' }}>
            <div className="card-row">
              <span className="card-subtitle">Total Sales</span>
              <strong>{formatRupiah(totals.sales)}</strong>
            </div>
            <div className="card-row" style={{ marginTop: 4 }}>
              <span className="card-subtitle">Estimasi Profit</span>
              <strong>{formatRupiah(totals.profit)}</strong>
            </div>
          </div>

          {error && <p className="error-text">{error}</p>}

          <div className="form-row">
            <button type="button" className="btn btn-secondary btn-block" onClick={() => setStep(1)}>
              Kembali
            </button>
            <button type="button" className="btn btn-primary btn-block" onClick={goToStep3}>
              Lanjut: Ringkasan
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <div className="summary-card">
            <div className="card-subtitle" style={{ color: '#fff', opacity: 0.85 }}>
              RINGKASAN PESANAN
            </div>
            <div className="summary-grid">
              <div>
                <div className="summary-item-label">Sales</div>
                <div className="summary-item-value">{formatRupiah(totals.sales)}</div>
              </div>
              <div>
                <div className="summary-item-label">COGS</div>
                <div className="summary-item-value">{formatRupiah(totals.cogs)}</div>
              </div>
              <div>
                <div className="summary-item-label">Estimasi Gross Profit</div>
                <div className="summary-item-value">{formatRupiah(totals.profit)}</div>
              </div>
              <div>
                <div className="summary-item-label">Margin</div>
                <div className="summary-item-value">{totals.margin.toFixed(1)}%</div>
              </div>
              <div>
                <div className="summary-item-label">Pax</div>
                <div className="summary-item-value">{event.number_of_pax ?? '-'}</div>
              </div>
              <div>
                <div className="summary-item-label">Total Qty</div>
                <div className="summary-item-value">{totals.qty}</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 8 }}>
              {event.event_name}
            </div>
            <div className="card-subtitle">{event.event_date} · {event.event_type}</div>
            <div className="card-subtitle">{event.event_location || 'Lokasi belum diisi'}</div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Menu</th>
                  <th className="num">Qty</th>
                  <th className="num">Sales</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const menu = menuById(item.menu_id);
                  if (!menu) return null;
                  return (
                    <tr key={item.menu_id}>
                      <td>{menu.menu_name}</td>
                      <td className="num">{item.quantity}</td>
                      <td className="num">{formatRupiah(menu.selling_price * item.quantity)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {error && <p className="error-text">{error}</p>}

          <div className="form-row" style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => setStep(2)}>
              Kembali
            </button>
            <button type="button" className="btn btn-primary btn-block" onClick={handleSave} disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Pesanan'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
