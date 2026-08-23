import calendar
from collections import defaultdict
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..deps import get_db

router = APIRouter(prefix="/api", tags=["reports"])


def _period_range(
    period: str, custom_from: date | None, custom_to: date | None
) -> tuple[date, date]:
    today = date.today()
    if period == "today":
        return today, today
    if period == "week":
        start = today - timedelta(days=today.weekday())
        return start, start + timedelta(days=6)
    if period == "month":
        last_day = calendar.monthrange(today.year, today.month)[1]
        return today.replace(day=1), today.replace(day=last_day)
    if period == "year":
        return today.replace(month=1, day=1), today.replace(month=12, day=31)
    if period == "custom":
        if not custom_from or not custom_to:
            raise HTTPException(
                status_code=400, detail="from/to are required for custom period"
            )
        return custom_from, custom_to
    raise HTTPException(status_code=400, detail="Invalid period")


def _non_cancelled_orders_in_range(
    db: Session, date_from: date, date_to: date
) -> list[models.Order]:
    orders = crud.get_orders(db, date_from=date_from, date_to=date_to)
    return [o for o in orders if o.status != "cancelled"]


@router.get("/dashboard", response_model=schemas.DashboardOut)
def get_dashboard(
    period: str = Query("month"),
    from_: date | None = Query(None, alias="from"),
    to: date | None = Query(None),
    db: Session = Depends(get_db),
):
    date_from, date_to = _period_range(period, from_, to)
    orders = _non_cancelled_orders_in_range(db, date_from, date_to)

    total_sales = 0
    total_cogs = 0
    total_pax = 0
    trend_map: dict[str, dict[str, int]] = defaultdict(
        lambda: {"sales": 0, "cogs": 0, "gross_profit": 0}
    )
    category_map: dict[str, int] = defaultdict(int)
    qty_map: dict[str, int] = defaultdict(int)
    profit_map: dict[str, int] = defaultdict(int)

    span_days = (date_to - date_from).days
    use_month_buckets = span_days > 62

    for order in orders:
        total_pax += order.number_of_pax or 0
        label = (
            order.event_date.strftime("%Y-%m")
            if use_month_buckets
            else order.event_date.strftime("%Y-%m-%d")
        )
        for item in order.items:
            total_sales += item.sales_total
            total_cogs += item.cogs_total
            trend_map[label]["sales"] += item.sales_total
            trend_map[label]["cogs"] += item.cogs_total
            trend_map[label]["gross_profit"] += item.profit_total
            category = item.menu.category or "Lainnya"
            category_map[category] += item.sales_total
            qty_map[item.menu_name_snapshot] += item.quantity
            profit_map[item.menu_name_snapshot] += item.profit_total

    gross_profit = total_sales - total_cogs
    margin = (gross_profit / total_sales * 100) if total_sales else 0.0

    sales_trend = [
        schemas.TrendPoint(label=label, **values)
        for label, values in sorted(trend_map.items())
    ]
    sales_by_category = [
        schemas.CategorySales(category=cat, sales=sales)
        for cat, sales in sorted(category_map.items(), key=lambda x: -x[1])
    ]
    best_sellers = [
        schemas.BestSellerRow(menu_name=name, quantity=qty)
        for name, qty in sorted(qty_map.items(), key=lambda x: -x[1])[:10]
    ]
    most_profitable = [
        schemas.ProfitRow(menu_name=name, profit=profit)
        for name, profit in sorted(profit_map.items(), key=lambda x: -x[1])[:10]
    ]

    return schemas.DashboardOut(
        kpis=schemas.DashboardKpis(
            total_sales=total_sales,
            total_cogs=total_cogs,
            gross_profit=gross_profit,
            gross_margin_percent=round(margin, 2),
            order_count=len(orders),
            total_pax=total_pax,
        ),
        sales_trend=sales_trend,
        sales_by_category=sales_by_category,
        best_sellers=best_sellers,
        most_profitable=most_profitable,
    )


@router.get("/reports/sales", response_model=list[schemas.SalesReportRow])
def sales_report(
    date_from: date | None = None,
    date_to: date | None = None,
    customer_id: int | None = None,
    event_type: str | None = None,
    status: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    orders = crud.get_orders(
        db,
        date_from=date_from,
        date_to=date_to,
        customer_id=customer_id,
        event_type=event_type,
        status=status,
        search=search,
    )
    rows = []
    for order in orders:
        totals = crud._order_totals(order)
        rows.append(
            schemas.SalesReportRow(
                order_id=order.id,
                order_date=order.order_date,
                event_date=order.event_date,
                customer_name=order.customer.customer_name if order.customer else None,
                event_name=order.event_name,
                event_type=order.event_type,
                number_of_pax=order.number_of_pax,
                sales=totals["total_sales"],
                cogs=totals["total_cogs"],
                gross_profit=totals["gross_profit"],
                margin_percent=totals["gross_margin_percent"],
                status=order.status,
            )
        )
    return rows


@router.get("/reports/bestsellers", response_model=list[schemas.BestSellerRow])
def best_sellers(
    period: str = Query("month"),
    from_: date | None = Query(None, alias="from"),
    to: date | None = Query(None),
    limit: int = 10,
    db: Session = Depends(get_db),
):
    date_from, date_to = _period_range(period, from_, to)
    orders = _non_cancelled_orders_in_range(db, date_from, date_to)
    qty_map: dict[str, int] = defaultdict(int)
    for order in orders:
        for item in order.items:
            qty_map[item.menu_name_snapshot] += item.quantity
    return [
        schemas.BestSellerRow(menu_name=name, quantity=qty)
        for name, qty in sorted(qty_map.items(), key=lambda x: -x[1])[:limit]
    ]


@router.get("/reports/profit", response_model=list[schemas.ProfitRow])
def most_profitable(
    period: str = Query("month"),
    from_: date | None = Query(None, alias="from"),
    to: date | None = Query(None),
    limit: int = 10,
    db: Session = Depends(get_db),
):
    date_from, date_to = _period_range(period, from_, to)
    orders = _non_cancelled_orders_in_range(db, date_from, date_to)
    profit_map: dict[str, int] = defaultdict(int)
    for order in orders:
        for item in order.items:
            profit_map[item.menu_name_snapshot] += item.profit_total
    return [
        schemas.ProfitRow(menu_name=name, profit=profit)
        for name, profit in sorted(profit_map.items(), key=lambda x: -x[1])[:limit]
    ]
