"""
SQL Server access (pyodbc). Routers get a `Db` per request through the
`get_db` dependency; it commits on success and rolls back on error.
"""

from contextlib import contextmanager
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Iterator

import pyodbc

from .config import settings

pyodbc.pooling = True


def _connection_string() -> str:
    parts = [
        f"DRIVER={{{settings.db_driver}}}",
        f"SERVER={settings.db_server}",
        f"DATABASE={settings.db_name}",
        "TrustServerCertificate=yes",
    ]
    if settings.db_user:
        parts += [f"UID={settings.db_user}", f"PWD={settings.db_password}"]
    else:
        parts.append("Trusted_Connection=yes")
    return ";".join(parts) + ";"


def _clean(value: Any) -> Any:
    """Make DB values JSON-friendly."""
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return value


class Db:
    """Thin helper over a pyodbc connection. Rows come back as dicts."""

    def __init__(self, conn: pyodbc.Connection):
        self.conn = conn

    def _run(self, sql: str, params: tuple):
        cur = self.conn.cursor()
        cur.execute(sql, params)
        return cur

    def all(self, sql: str, *params) -> list[dict]:
        cur = self._run(sql, params)
        if cur.description is None:
            return []
        cols = [c[0] for c in cur.description]
        return [{k: _clean(v) for k, v in zip(cols, row)} for row in cur.fetchall()]

    def one(self, sql: str, *params) -> dict | None:
        rows = self.all(sql, *params)
        return rows[0] if rows else None

    def scalar(self, sql: str, *params) -> Any:
        cur = self._run(sql, params)
        row = cur.fetchone()
        return _clean(row[0]) if row else None

    def execute(self, sql: str, *params) -> int:
        return self._run(sql, params).rowcount

    def insert(self, sql: str, *params) -> int:
        """Run an INSERT ... OUTPUT INSERTED.<id> ... and return the new id."""
        cur = self._run(sql, params)
        row = cur.fetchone()
        return int(row[0])

    def commit(self) -> None:
        self.conn.commit()


@contextmanager
def session() -> Iterator[Db]:
    """Standalone transaction (used by background jobs)."""
    conn = pyodbc.connect(_connection_string(), autocommit=False)
    try:
        yield Db(conn)
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def get_db() -> Iterator[Db]:
    """FastAPI dependency: one transaction per request."""
    with session() as db:
        yield db
