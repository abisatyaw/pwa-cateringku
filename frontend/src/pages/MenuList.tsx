import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Menu } from '../types';
import { formatRupiah } from '../utils';

export function MenuList() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Menu | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.menus.list({
        search: search || undefined,
        category: category || undefined,
        status: status || undefined,
      });
      setMenus(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, status]);

  const categories = Array.from(new Set(menus.map((m) => m.category).filter(Boolean))) as string[];

  async function handleDelete() {
    if (!deleteTarget) return;
    await api.menus.remove(deleteTarget.id);
    setDeleteTarget(null);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Menu</h1>
        <Link to="/menu/new" className="btn btn-primary">
          + Tambah Menu
        </Link>
      </div>

      <div className="filter-bar">
        <input
          className="form-control"
          placeholder="Cari menu..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="form-control" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select>
      </div>

      {error && <p className="error-text">{error}</p>}
      {loading ? (
        <p>Memuat...</p>
      ) : menus.length === 0 ? (
        <div className="empty-state">Belum ada menu.</div>
      ) : (
        <>
          <div className="list-cards">
            {menus.map((m) => (
              <div className="card" key={m.id}>
                <Link to={`/menu/${m.id}`} className="link-plain">
                  <div className="card-row">
                    <div>
                      <div className="card-title">{m.menu_name}</div>
                      <div className="card-subtitle">
                        {m.category || '-'} · {formatRupiah(m.selling_price)}
                      </div>
                    </div>
                    <span className={`badge badge-${m.status}`}>{m.status === 'active' ? 'Aktif' : 'Nonaktif'}</span>
                  </div>
                  <div className="card-row" style={{ marginTop: 8 }}>
                    <span className="card-subtitle">Profit: {formatRupiah(m.profit_per_unit)}</span>
                    <span className="card-subtitle">Margin: {m.margin_percent}%</span>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Menu</th>
                  <th>Kategori</th>
                  <th className="num">COGS</th>
                  <th className="num">Harga Jual</th>
                  <th className="num">Profit</th>
                  <th className="num">Margin</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {menus.map((m) => (
                  <tr key={m.id}>
                    <td>{m.menu_name}</td>
                    <td>{m.category || '-'}</td>
                    <td className="num">{formatRupiah(m.cogs)}</td>
                    <td className="num">{formatRupiah(m.selling_price)}</td>
                    <td className="num">{formatRupiah(m.profit_per_unit)}</td>
                    <td className="num">{m.margin_percent}%</td>
                    <td>
                      <span className={`badge badge-${m.status}`}>{m.status === 'active' ? 'Aktif' : 'Nonaktif'}</span>
                    </td>
                    <td>
                      <div className="card-actions">
                        <Link to={`/menu/${m.id}`} className="btn-icon">
                          ✏️
                        </Link>
                        <button className="btn-icon" onClick={() => setDeleteTarget(m)}>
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
        message={`Apakah Anda yakin ingin menghapus menu "${deleteTarget?.menu_name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
