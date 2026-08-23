from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

EventType = Literal[
    "wedding",
    "meeting",
    "gathering",
    "seminar",
    "corporate",
    "family",
    "birthday",
    "government",
    "other",
]
OrderStatus = Literal["draft", "confirmed", "completed", "cancelled"]
MenuStatus = Literal["active", "inactive"]


# ---------- Menu ----------


class MenuBase(BaseModel):
    menu_name: str = Field(min_length=1)
    category: str | None = None
    unit: str | None = None
    cogs: int = Field(ge=0)
    selling_price: int = Field(ge=0)
    notes: str | None = None


class MenuCreate(MenuBase):
    status: MenuStatus = "active"


class MenuUpdate(MenuBase):
    status: MenuStatus = "active"


class MenuOut(MenuBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: MenuStatus
    created_at: datetime
    updated_at: datetime
    profit_per_unit: int
    margin_percent: float


# ---------- Customer ----------


class CustomerBase(BaseModel):
    customer_name: str = Field(min_length=1)
    phone: str | None = None
    address: str | None = None
    notes: str | None = None


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(CustomerBase):
    pass


class CustomerOut(CustomerBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


# ---------- Dropdown Options (Settings) ----------


class DropdownOptionCreate(BaseModel):
    list_key: str = Field(min_length=1)
    value: str = Field(min_length=1)


class DropdownOptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    list_key: str
    value: str


# ---------- Order Items ----------


class OrderItemCreate(BaseModel):
    menu_id: int
    quantity: int = Field(gt=0)


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    menu_id: int
    menu_name_snapshot: str
    quantity: int
    selling_price_snapshot: int
    cogs_snapshot: int
    sales_total: int
    cogs_total: int
    profit_total: int


# ---------- Order ----------


class OrderBase(BaseModel):
    event_date: date
    customer_id: int | None = None
    event_name: str = Field(min_length=1)
    event_type: EventType
    event_location: str | None = None
    number_of_pax: int | None = Field(default=None, ge=0)
    notes: str | None = None


class OrderCreate(OrderBase):
    order_date: date | None = None
    status: OrderStatus = "draft"
    items: list[OrderItemCreate] = Field(min_length=1)


class OrderUpdate(OrderCreate):
    pass


class OrderOut(OrderBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_date: date
    status: OrderStatus
    customer: CustomerOut | None = None
    items: list[OrderItemOut]
    created_at: datetime
    updated_at: datetime

    total_sales: int
    total_cogs: int
    gross_profit: int
    gross_margin_percent: float
    total_quantity: int


class OrderListItem(BaseModel):
    id: int
    event_date: date
    customer_name: str | None = None
    event_name: str
    number_of_pax: int | None
    status: OrderStatus
    total_sales: int
    gross_profit: int


# ---------- Dashboard / Reports ----------


class DashboardKpis(BaseModel):
    total_sales: int
    total_cogs: int
    gross_profit: int
    gross_margin_percent: float
    order_count: int
    total_pax: int


class TrendPoint(BaseModel):
    label: str
    sales: int
    cogs: int
    gross_profit: int


class CategorySales(BaseModel):
    category: str
    sales: int


class BestSellerRow(BaseModel):
    menu_name: str
    quantity: int


class ProfitRow(BaseModel):
    menu_name: str
    profit: int


class DashboardOut(BaseModel):
    kpis: DashboardKpis
    sales_trend: list[TrendPoint]
    sales_by_category: list[CategorySales]
    best_sellers: list[BestSellerRow]
    most_profitable: list[ProfitRow]


class SalesReportRow(BaseModel):
    order_id: int
    order_date: date
    event_date: date
    customer_name: str | None
    event_name: str
    event_type: EventType
    number_of_pax: int | None
    sales: int
    cogs: int
    gross_profit: int
    margin_percent: float
    status: OrderStatus
