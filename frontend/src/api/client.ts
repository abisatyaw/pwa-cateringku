import type {
  Customer,
  CustomerInput,
  Dashboard,
  DropdownOption,
  Menu,
  MenuInput,
  Order,
  OrderInput,
  OrderListItem,
  SalesReportRow,
} from '../types';

const API_BASE = import.meta.env.DEV ? `http://${window.location.hostname}:8000/api` : '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail ?? `Request failed: ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

function qs(params: Record<string, string | number | null | undefined>): string {
  const entries = Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (entries.length === 0) return '';
  return '?' + new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
}

export const api = {
  menus: {
    list: (params: { search?: string; category?: string; status?: string } = {}) =>
      request<Menu[]>(`/menus${qs(params)}`),
    get: (id: number) => request<Menu>(`/menus/${id}`),
    create: (data: MenuInput) => request<Menu>('/menus', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: MenuInput) =>
      request<Menu>(`/menus/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id: number) => request<{ deleted: boolean; mode: string }>(`/menus/${id}`, { method: 'DELETE' }),
  },
  customers: {
    list: (params: { search?: string } = {}) => request<Customer[]>(`/customers${qs(params)}`),
    get: (id: number) => request<Customer>(`/customers/${id}`),
    create: (data: CustomerInput) => request<Customer>('/customers', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: CustomerInput) =>
      request<Customer>(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id: number) => request<{ deleted: boolean; mode: string }>(`/customers/${id}`, { method: 'DELETE' }),
  },
  orders: {
    list: (
      params: {
        date_from?: string;
        date_to?: string;
        customer_id?: number;
        event_type?: string;
        status?: string;
        search?: string;
      } = {}
    ) => request<OrderListItem[]>(`/orders${qs(params)}`),
    get: (id: number) => request<Order>(`/orders/${id}`),
    create: (data: OrderInput) => request<Order>('/orders', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: OrderInput) =>
      request<Order>(`/orders/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id: number) => request<{ deleted: boolean }>(`/orders/${id}`, { method: 'DELETE' }),
  },
  dashboard: (params: { period: string; from?: string; to?: string }) =>
    request<Dashboard>(`/dashboard${qs(params)}`),
  reports: {
    sales: (
      params: {
        date_from?: string;
        date_to?: string;
        customer_id?: number;
        event_type?: string;
        status?: string;
        search?: string;
      } = {}
    ) => request<SalesReportRow[]>(`/reports/sales${qs(params)}`),
  },
  settings: {
    listOptions: (listKey: string) =>
      request<DropdownOption[]>(`/settings/options${qs({ list_key: listKey })}`),
    createOption: (listKey: string, value: string) =>
      request<DropdownOption>('/settings/options', {
        method: 'POST',
        body: JSON.stringify({ list_key: listKey, value }),
      }),
    removeOption: (id: number) =>
      request<{ deleted: boolean }>(`/settings/options/${id}`, { method: 'DELETE' }),
  },
};
