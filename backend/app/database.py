import os
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

_DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "app.db"
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{_DEFAULT_DB_PATH}")

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


EVENT_TYPE_MIGRATION = {
    "wedding": "Pernikahan",
    "meeting": "Meeting",
    "gathering": "Gathering",
    "seminar": "Seminar",
    "corporate": "Korporat",
    "family": "Keluarga",
    "birthday": "Ulang Tahun",
    "government": "Pemerintahan",
    "other": "Lainnya",
}


def run_startup_migrations() -> None:
    """Small hand-rolled migrations for schema changes made after the initial
    create_all. No Alembic in this MVP, so these are one-off, idempotent
    checks run before create_all on every startup."""
    with engine.connect() as conn:
        columns = conn.execute(text("PRAGMA table_info(customers)")).fetchall()
        if columns and any(col[1] == "company" for col in columns):
            conn.execute(text("ALTER TABLE customers DROP COLUMN company"))
            conn.commit()

        order_columns = conn.execute(text("PRAGMA table_info(orders)")).fetchall()
        if order_columns:
            for old_value, new_value in EVENT_TYPE_MIGRATION.items():
                conn.execute(
                    text("UPDATE orders SET event_type = :new WHERE event_type = :old"),
                    {"new": new_value, "old": old_value},
                )
            conn.commit()
