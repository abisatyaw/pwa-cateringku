import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { SearchableSelect } from '../components/SearchableSelect';
import type { MenuInput, MenuStatus } from '../types';

const EMPTY: MenuInput = {
  menu_name: '',
  category: '',
  unit: '',
  cogs: 0,
  selling_price: 0,
  status: 'active',
  notes: '',
};

const DEFAULT_MARGIN = 0.4;

function suggestedPrice(cogs: number): number {
  if (cogs <= 0) return 0;
  return Math.round(cogs / (1 - DEFAULT_MARGIN) / 100) * 100;
}

export function MenuForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [form, setForm] = useState<MenuInput>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [priceTouched, setPriceTouched] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [unitOptions, setUnitOptions] = useState<string[]>([]);

  useEffect(() => {
    api.settings.listOptions('menu_category').then((opts) => setCategoryOptions(opts.map((o) => o.value)));
    api.settings.listOptions('menu_unit').then((opts) => setUnitOptions(opts.map((o) => o.value)));
  }, []);

  useEffect(() => {
    if (isEdit) {
      api.menus.get(Number(id)).then((m) =>
        setForm({
          menu_name: m.menu_name,
          category: m.category ?? '',
          unit: m.unit ?? '',
          cogs: m.cogs,
          selling_price: m.selling_price,
          status: m.status,
          notes: m.notes ?? '',
        })
      );
    }
  }, [id, isEdit]);

  const profit = form.selling_price - form.cogs;
  const margin = form.selling_price ? ((profit / form.selling_price) * 100).toFixed(1) : '0.0';

  function update<K extends keyof MenuInput>(key: K, value: MenuInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleCogsChange(value: string) {
    const cogs = value === '' ? 0 : Number(value);
    setForm((f) => {
      const next = { ...f, cogs };
      if (!isEdit && !priceTouched) {
        next.selling_price = suggestedPrice(cogs);
      }
      return next;
    });
  }

  function handlePriceChange(value: string) {
    setPriceTouched(true);
    update('selling_price', value === '' ? 0 : Number(value));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.menu_name.trim()) {
      setError('Nama menu wajib diisi.');
      return;
    }
    if (form.cogs < 0 || form.selling_price < 0) {
      setError('COGS dan harga jual tidak boleh negatif.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: MenuInput = {
        ...form,
        category: form.category || null,
        unit: form.unit || null,
        notes: form.notes || null,
      };
      if (isEdit) {
        await api.menus.update(Number(id), payload);
      } else {
        await api.menus.create(payload);
      }
      navigate('/menu');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Edit Menu' : 'Tambah Menu'}</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Nama Menu *</label>
          <input
            className="form-control"
            value={form.menu_name}
            onChange={(e) => update('menu_name', e.target.value)}
            placeholder="Masukan Nama"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Kategori</label>
            <SearchableSelect
              value={form.category ?? ''}
              onChange={(v) => update('category', v)}
              options={categoryOptions}
              placeholder="Pilih kategori"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Unit</label>
            <SearchableSelect
              value={form.unit ?? ''}
              onChange={(v) => update('unit', v)}
              options={unitOptions}
              placeholder="Pilih unit"
            />
          </div>
        </div>
        <p className="hint-text">
          Tidak menemukan opsi? Tambahkan di halaman <strong>Setting</strong>.
        </p>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">COGS (Rp)</label>
            <input
              className="form-control"
              type="number"
              inputMode="numeric"
              min={0}
              value={form.cogs === 0 ? '' : form.cogs}
              onFocus={(e) => e.target.select()}
              onChange={(e) => handleCogsChange(e.target.value)}
              placeholder="Masukan COGS"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Harga Jual (Rp)</label>
            <input
              className="form-control"
              type="number"
              inputMode="numeric"
              min={0}
              value={form.selling_price === 0 ? '' : form.selling_price}
              onFocus={(e) => e.target.select()}
              onChange={(e) => handlePriceChange(e.target.value)}
              placeholder="Masukan Harga Jual"
            />
          </div>
        </div>
        {!isEdit && !priceTouched && form.cogs > 0 && (
          <p className="hint-text">Harga jual otomatis disarankan dengan margin 40% — masih bisa diubah manual.</p>
        )}

        <div className="card" style={{ background: '#f0fdfa' }}>
          <div className="card-row">
            <span className="card-subtitle">Profit per unit</span>
            <strong>Rp{profit.toLocaleString('id-ID')}</strong>
          </div>
          <div className="card-row" style={{ marginTop: 4 }}>
            <span className="card-subtitle">Margin</span>
            <strong>{margin}%</strong>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-control"
            value={form.status}
            onChange={(e) => update('status', e.target.value as MenuStatus)}
          >
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Catatan</label>
          <textarea
            className="form-control"
            value={form.notes ?? ''}
            onChange={(e) => update('notes', e.target.value)}
          />
        </div>

        {error && <p className="error-text">{error}</p>}

        <div className="form-row">
          <button type="button" className="btn btn-secondary btn-block" onClick={() => navigate(-1)}>
            Batal
          </button>
          <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </div>
  );
}
