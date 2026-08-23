import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { BottomNav } from './components/BottomNav';
import { Dashboard } from './pages/Dashboard';
import { MenuList } from './pages/MenuList';
import { MenuForm } from './pages/MenuForm';
import { CustomerList } from './pages/CustomerList';
import { CustomerForm } from './pages/CustomerForm';
import { OrderList } from './pages/OrderList';
import { OrderForm } from './pages/OrderForm';
import { OrderDetail } from './pages/OrderDetail';
import { SalesReport } from './pages/SalesReport';
import { Settings } from './pages/Settings';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/menu', label: 'Menu' },
  { to: '/customer', label: 'Customer' },
  { to: '/pesanan', label: 'Pesanan' },
  { to: '/laporan', label: 'Laporan' },
  { to: '/setting', label: 'Setting' },
];

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="top-header">
          <div className="brand">Catering Sales Tracker</div>
          <nav className="top-nav">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `top-nav-item${isActive ? ' top-nav-item-active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>
        <main className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/menu" element={<MenuList />} />
            <Route path="/menu/new" element={<MenuForm />} />
            <Route path="/menu/:id" element={<MenuForm />} />
            <Route path="/customer" element={<CustomerList />} />
            <Route path="/customer/new" element={<CustomerForm />} />
            <Route path="/customer/:id" element={<CustomerForm />} />
            <Route path="/pesanan" element={<OrderList />} />
            <Route path="/pesanan/new" element={<OrderForm />} />
            <Route path="/pesanan/:id" element={<OrderDetail />} />
            <Route path="/pesanan/:id/edit" element={<OrderForm />} />
            <Route path="/laporan" element={<SalesReport />} />
            <Route path="/setting" element={<Settings />} />
          </Routes>
        </main>
        <BottomNav />
      </div>
    </BrowserRouter>
  );
}

export default App;
