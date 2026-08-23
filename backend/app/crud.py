from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models, schemas

DEFAULT_OPTIONS: dict[str, list[str]] = {
    "menu_category": ["Nasi Box", "Tumpeng", "Snack", "Dessert", "Beverage"],
    "menu_unit": ["Box", "Pcs", "Porsi"],
    "event_type": [
        "Pernikahan",
        "Meeting",
        "Gathering",
        "Seminar",
        "Korporat",
        "Keluarga",
        "Ulang Tahun",
        "Pemerintahan",
        "Lainnya",
    ],
}


# ---------- Dropdown Options ----------


def get_options(db: Session, list_key: str) -> list[models.DropdownOption]:
    stmt = (
        select(models.DropdownOption)
        .where(models.DropdownOption.list_key == list_key)
        .order_by(models.DropdownOption.value)
    )
    return list(db.scalars(stmt))


def create_option(db: Session, payload: schemas.DropdownOptionCreate) -> models.DropdownOption:
    option = models.DropdownOption(list_key=payload.list_key, value=payload.value)
    db.add(option)
    db.commit()
    db.refresh(option)
    return option


def get_option(db: Session, option_id: int) -> models.DropdownOption | None:
    return db.get(models.DropdownOption, option_id)


def delete_option(db: Session, option: models.DropdownOption) -> None:
    db.delete(option)
    db.commit()


def seed_default_options(db: Session) -> None:
    for list_key, values in DEFAULT_OPTIONS.items():
        existing = db.scalars(
            select(models.DropdownOption.id).where(models.DropdownOption.list_key == list_key)
        ).first()
        if existing is not None:
            continue
        for value in values:
            db.add(models.DropdownOption(list_key=list_key, value=value))
    db.commit()


# ---------- Menu ----------


def menu_to_out(menu: models.Menu) -> schemas.MenuOut:
    profit = menu.selling_price - menu.cogs
    margin = (profit / menu.selling_price * 100) if menu.selling_price else 0.0
    return schemas.MenuOut(
        id=menu.id,
        menu_name=menu.menu_name,
        category=menu.category,
        unit=menu.unit,
        cogs=menu.cogs,
        selling_price=menu.selling_price,
        notes=menu.notes,
        status=menu.status,
        created_at=menu.created_at,
        updated_at=menu.updated_at,
        profit_per_unit=profit,
        margin_percent=round(margin, 2),
    )


def get_menus(
    db: Session,
    search: str | None = None,
    category: str | None = None,
    status: str | None = None,
) -> list[models.Menu]:
    stmt = select(models.Menu)
    if search:
        stmt = stmt.where(models.Menu.menu_name.ilike(f"%{search}%"))
    if category:
        stmt = stmt.where(models.Menu.category == category)
    if status:
        stmt = stmt.where(models.Menu.status == status)
    stmt = stmt.order_by(models.Menu.menu_name)
    return list(db.scalars(stmt))


def get_menu(db: Session, menu_id: int) -> models.Menu | None:
    return db.get(models.Menu, menu_id)


def create_menu(db: Session, payload: schemas.MenuCreate) -> models.Menu:
    menu = models.Menu(**payload.model_dump())
    db.add(menu)
    db.commit()
    db.refresh(menu)
    return menu


def update_menu(
    db: Session, menu: models.Menu, payload: schemas.MenuUpdate
) -> models.Menu:
    for key, value in payload.model_dump().items():
        setattr(menu, key, value)
    db.commit()
    db.refresh(menu)
    return menu


def menu_has_orders(db: Session, menu_id: int) -> bool:
    stmt = select(models.OrderItem.id).where(models.OrderItem.menu_id == menu_id).limit(1)
    return db.scalars(stmt).first() is not None


def delete_menu(db: Session, menu: models.Menu) -> str:
    if menu_has_orders(db, menu.id):
        menu.status = "inactive"
        db.commit()
        return "soft"
    db.delete(menu)
    db.commit()
    return "hard"


# ---------- Customer ----------


def get_customers(db: Session, search: str | None = None) -> list[models.Customer]:
    stmt = select(models.Customer)
    if search:
        stmt = stmt.where(models.Customer.customer_name.ilike(f"%{search}%"))
    stmt = stmt.order_by(models.Customer.customer_name)
    return list(db.scalars(stmt))


def get_customer(db: Session, customer_id: int) -> models.Customer | None:
    return db.get(models.Customer, customer_id)


def create_customer(db: Session, payload: schemas.CustomerCreate) -> models.Customer:
    customer = models.Customer(**payload.model_dump())
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer


def update_customer(
    db: Session, customer: models.Customer, payload: schemas.CustomerUpdate
) -> models.Customer:
    for key, value in payload.model_dump().items():
        setattr(customer, key, value)
    db.commit()
    db.refresh(customer)
    return customer


def customer_has_orders(db: Session, customer_id: int) -> bool:
    stmt = select(models.Order.id).where(models.Order.customer_id == customer_id).limit(1)
    return db.scalars(stmt).first() is not None


def delete_customer(db: Session, customer: models.Customer) -> str:
    if customer_has_orders(db, customer.id):
        customer.is_active = False
        db.commit()
        return "soft"
    db.delete(customer)
    db.commit()
    return "hard"


# ---------- Order ----------


def _order_totals(order: models.Order) -> dict:
    total_sales = sum(item.sales_total for item in order.items)
    total_cogs = sum(item.cogs_total for item in order.items)
    gross_profit = total_sales - total_cogs
    margin = (gross_profit / total_sales * 100) if total_sales else 0.0
    total_qty = sum(item.quantity for item in order.items)
    return {
        "total_sales": total_sales,
        "total_cogs": total_cogs,
        "gross_profit": gross_profit,
        "gross_margin_percent": round(margin, 2),
        "total_quantity": total_qty,
    }


def order_to_out(order: models.Order) -> schemas.OrderOut:
    totals = _order_totals(order)
    return schemas.OrderOut(
        id=order.id,
        order_date=order.order_date,
        event_date=order.event_date,
        customer_id=order.customer_id,
        customer=schemas.CustomerOut.model_validate(order.customer)
        if order.customer
        else None,
        event_name=order.event_name,
        event_type=order.event_type,
        event_location=order.event_location,
        number_of_pax=order.number_of_pax,
        status=order.status,
        notes=order.notes,
        items=[schemas.OrderItemOut.model_validate(i) for i in order.items],
        created_at=order.created_at,
        updated_at=order.updated_at,
        **totals,
    )


def order_to_list_item(order: models.Order) -> schemas.OrderListItem:
    totals = _order_totals(order)
    return schemas.OrderListItem(
        id=order.id,
        event_date=order.event_date,
        customer_name=order.customer.customer_name if order.customer else None,
        event_name=order.event_name,
        number_of_pax=order.number_of_pax,
        status=order.status,
        total_sales=totals["total_sales"],
        gross_profit=totals["gross_profit"],
    )


def get_orders(
    db: Session,
    date_from: date | None = None,
    date_to: date | None = None,
    customer_id: int | None = None,
    event_type: str | None = None,
    status: str | None = None,
    search: str | None = None,
) -> list[models.Order]:
    stmt = select(models.Order)
    if date_from:
        stmt = stmt.where(models.Order.event_date >= date_from)
    if date_to:
        stmt = stmt.where(models.Order.event_date <= date_to)
    if customer_id:
        stmt = stmt.where(models.Order.customer_id == customer_id)
    if event_type:
        stmt = stmt.where(models.Order.event_type == event_type)
    if status:
        stmt = stmt.where(models.Order.status == status)
    if search:
        stmt = stmt.where(models.Order.event_name.ilike(f"%{search}%"))
    stmt = stmt.order_by(models.Order.event_date.desc())
    return list(db.scalars(stmt).unique())


def get_order(db: Session, order_id: int) -> models.Order | None:
    return db.get(models.Order, order_id)


def _build_order_items(
    db: Session,
    items: list[schemas.OrderItemCreate],
    existing_items: list[models.OrderItem] | None = None,
) -> list[models.OrderItem]:
    existing_by_menu = {i.menu_id: i for i in (existing_items or [])}
    result = []
    for item in items:
        existing = existing_by_menu.get(item.menu_id)
        if existing is not None:
            # Item was already on this order - keep its frozen snapshot price
            # instead of re-pulling the (possibly since-changed) menu price.
            menu_name = existing.menu_name_snapshot
            selling_price = existing.selling_price_snapshot
            cogs = existing.cogs_snapshot
        else:
            menu = db.get(models.Menu, item.menu_id)
            if menu is None:
                raise ValueError(f"Menu {item.menu_id} not found")
            menu_name = menu.menu_name
            selling_price = menu.selling_price
            cogs = menu.cogs
        sales_total = item.quantity * selling_price
        cogs_total = item.quantity * cogs
        result.append(
            models.OrderItem(
                menu_id=item.menu_id,
                menu_name_snapshot=menu_name,
                quantity=item.quantity,
                selling_price_snapshot=selling_price,
                cogs_snapshot=cogs,
                sales_total=sales_total,
                cogs_total=cogs_total,
                profit_total=sales_total - cogs_total,
            )
        )
    return result


def create_order(db: Session, payload: schemas.OrderCreate) -> models.Order:
    data = payload.model_dump(exclude={"items"})
    if data.get("order_date") is None:
        data["order_date"] = date.today()
    order = models.Order(**data)
    order.items = _build_order_items(db, payload.items)
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


def update_order(
    db: Session, order: models.Order, payload: schemas.OrderUpdate
) -> models.Order:
    existing_items = list(order.items)
    data = payload.model_dump(exclude={"items", "order_date"})
    for key, value in data.items():
        setattr(order, key, value)
    if payload.order_date is not None:
        order.order_date = payload.order_date
    order.items = _build_order_items(db, payload.items, existing_items=existing_items)
    db.commit()
    db.refresh(order)
    return order


def delete_order(db: Session, order: models.Order) -> None:
    db.delete(order)
    db.commit()
