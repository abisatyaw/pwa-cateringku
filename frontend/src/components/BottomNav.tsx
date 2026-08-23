import { NavLink } from 'react-router-dom';

const ITEMS = [
  { to: '/', label: 'Dashboard', icon: '🏠', end: true },
  { to: '/menu', label: 'Menu', icon: '🍱' },
  { to: '/customer', label: 'Customer', icon: '👤' },
  { to: '/pesanan', label: 'Pesanan', icon: '📋' },
  { to: '/laporan', label: 'Laporan', icon: '📊' },
  { to: '/setting', label: 'Setting', icon: '⚙️' },
];

export function BottomNav() {
  return (
    <nav className="bottom-nav">
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `nav-item${isActive ? ' nav-item-active' : ''}`}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
