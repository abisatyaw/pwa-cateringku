from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DB_PATH = Path(__file__).resolve().parent.parent / "app.db"
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def run_startup_migrations() -> None:
    """Small hand-rolled migrations for schema changes made after the initial
    create_all. No Alembic in this MVP, so these are one-off, idempotent
    checks run before create_all on every startup."""
    with engine.connect() as conn:
        columns = conn.execute(text("PRAGMA table_info(customers)")).fetchall()
        if columns and any(col[1] == "company" for col in columns):
            conn.execute(text("ALTER TABLE customers DROP COLUMN company"))
            conn.commit()
