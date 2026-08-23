import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Customer } from '../types';

export function CustomerList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setCustomers(await api.customers.list({ search: search || undefined }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function handleDelete() {
    if (!deleteTarget) return;
    await api.customers.remove(deleteTarget.id);
    setDeleteTarget(null);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer</h1>
        <Link to="/customer/new" className="btn btn-primary">
          + Tambah Customer
        </Link>
      </div>

      <div className="filter-bar">
        <input
          className="form-control"
          placeholder="Cari customer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <p className="error-text">{error}</p>}
      {loading ? (
        <p>Memuat...</p>
      ) : customers.length === 0 ? (
        <div className="empty-state">Belum ada customer.</div>
      ) : (
        customers.map((c) => (
          <div className="card" key={c.id}>
            <Link to={`/customer/${c.id}`} className="link-plain">
              <div className="card-row">
                <div>
                  <div className="card-title">{c.customer_name}</div>
                  <div className="card-subtitle">
                    {c.company || '-'} {c.phone ? `· ${c.phone}` : ''}
                  </div>
                </div>
                <button
                  className="btn-icon"
                  onClick={(e) => {
                    e.preventDefault();
                    setDeleteTarget(c);
                  }}
                >
                  🗑️
                </button>
              </div>
            </Link>
          </div>
        ))
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        message={`Apakah Anda yakin ingin menghapus customer "${deleteTarget?.customer_name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
