import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { CustomerInput } from '../types';

const EMPTY: CustomerInput = {
  customer_name: '',
  company: '',
  phone: '',
  address: '',
  notes: '',
};

export function CustomerForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [form, setForm] = useState<CustomerInput>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit) {
      api.customers.get(Number(id)).then((c) =>
        setForm({
          customer_name: c.customer_name,
          company: c.company ?? '',
          phone: c.phone ?? '',
          address: c.address ?? '',
          notes: c.notes ?? '',
        })
      );
    }
  }, [id, isEdit]);

  function update<K extends keyof CustomerInput>(key: K, value: CustomerInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.customer_name.trim()) {
      setError('Nama customer wajib diisi.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: CustomerInput = {
        ...form,
        company: form.company || null,
        phone: form.phone || null,
        address: form.address || null,
        notes: form.notes || null,
      };
      if (isEdit) {
        await api.customers.update(Number(id), payload);
      } else {
        await api.customers.create(payload);
      }
      navigate('/customer');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Edit Customer' : 'Tambah Customer'}</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Nama Customer *</label>
          <input
            className="form-control"
            value={form.customer_name}
            onChange={(e) => update('customer_name', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Perusahaan</label>
          <input
            className="form-control"
            value={form.company ?? ''}
            onChange={(e) => update('company', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Telepon</label>
          <input
            className="form-control"
            type="tel"
            value={form.phone ?? ''}
            onChange={(e) => update('phone', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Alamat</label>
          <textarea
            className="form-control"
            value={form.address ?? ''}
            onChange={(e) => update('address', e.target.value)}
          />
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
