export type EventType =
  | 'wedding'
  | 'meeting'
  | 'gathering'
  | 'seminar'
  | 'corporate'
  | 'family'
  | 'birthday'
  | 'government'
  | 'other';

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  wedding: 'Pernikahan',
  meeting: 'Meeting',
  gathering: 'Gathering',
  seminar: 'Seminar',
  corporate: 'Korporat',
  family: 'Keluarga',
  birthday: 'Ulang Tahun',
  government: 'Pemerintahan',
  other: 'Lainnya',
};

export type OrderStatus = 'draft' | 'confirmed' | 'completed' | 'cancelled';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  draft: 'Draft',
  confirmed: 'Dikonfirmasi',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export type MenuStatus = 'active' | 'inactive';

export interface Menu {
  id: number;
  menu_name: string;
  category: string | null;
  unit: string | null;
  cogs: number;
  selling_price: number;
  status: MenuStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  profit_per_unit: number;
  margin_percent: number;
}

export interface MenuInput {
  menu_name: string;
  category: string | null;
  unit: string | null;
  cogs: number;
  selling_price: number;
  status: MenuStatus;
  notes: string | null;
}

export interface Customer {
  id: number;
  customer_name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerInput {
  customer_name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
}

export interface DropdownOption {
  id: number;
  list_key: string;
  value: string;
}

export interface OrderItemInput {
  menu_id: number;
  quantity: number;
}

export interface OrderItem {
  id: number;
  menu_id: number;
  menu_name_snapshot: string;
  quantity: number;
  selling_price_snapshot: number;
  cogs_snapshot: number;
  sales_total: number;
  cogs_total: number;
  profit_total: number;
}

export interface OrderInput {
  event_date: string;
  customer_id: number | null;
  event_name: string;
  event_type: EventType;
  event_location: string | null;
  number_of_pax: number | null;
  notes: string | null;
  order_date?: string | null;
  status: OrderStatus;
  items: OrderItemInput[];
}

export interface Order {
  id: number;
  order_date: string;
  event_date: string;
  customer_id: number | null;
  customer: Customer | null;
  event_name: string;
  event_type: EventType;
  event_location: string | null;
  number_of_pax: number | null;
  status: OrderStatus;
  notes: string | null;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
  total_sales: number;
  total_cogs: number;
  gross_profit: number;
  gross_margin_percent: number;
  total_quantity: number;
}

export interface OrderListItem {
  id: number;
  event_date: string;
  customer_name: string | null;
  event_name: string;
  number_of_pax: number | null;
  status: OrderStatus;
  total_sales: number;
  gross_profit: number;
}

export interface DashboardKpis {
  total_sales: number;
  total_cogs: number;
  gross_profit: number;
  gross_margin_percent: number;
  order_count: number;
  total_pax: number;
}

export interface TrendPoint {
  label: string;
  sales: number;
  cogs: number;
  gross_profit: number;
}

export interface CategorySales {
  category: string;
  sales: number;
}

export interface BestSellerRow {
  menu_name: string;
  quantity: number;
}

export interface ProfitRow {
  menu_name: string;
  profit: number;
}

export interface Dashboard {
  kpis: DashboardKpis;
  sales_trend: TrendPoint[];
  sales_by_category: CategorySales[];
  best_sellers: BestSellerRow[];
  most_profitable: ProfitRow[];
}

export type Period = 'today' | 'week' | 'month' | 'year' | 'custom';

export interface SalesReportRow {
  order_id: number;
  order_date: string;
  event_date: string;
  customer_name: string | null;
  event_name: string;
  event_type: EventType;
  number_of_pax: number | null;
  sales: number;
  cogs: number;
  gross_profit: number;
  margin_percent: number;
  status: OrderStatus;
}
