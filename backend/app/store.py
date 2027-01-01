import sqlite3
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from threading import Lock
from typing import Protocol
from uuid import uuid4

from app.config import Settings
from app.schemas import ProjectResponse, ProjectStatus, Role, UserResponse
from app.security import hash_password

_SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT,
    role TEXT NOT NULL CHECK (role IN ('admin', 'viewer', 'super_admin')),
    user_group TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    jti TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id
    ON refresh_tokens(user_id);

CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_projects_created_at
    ON projects(created_at DESC);
"""


@dataclass(slots=True)
class UserRecord:
    id: str
    email: str
    password_hash: str
    name: str | None
    role: Role
    user_group: str | None
    created_at: str

    def to_response(self) -> UserResponse:
        return UserResponse(
            id=self.id,
            email=self.email,
            name=self.name,
            role=self.role,
            user_group=self.user_group,
            created_at=self.created_at,
        )


@dataclass(slots=True)
class ProjectRecord:
    id: str
    name: str
    description: str
    status: ProjectStatus
    created_by: str | None
    created_at: str
    updated_at: str

    def to_response(self) -> ProjectResponse:
        return ProjectResponse(
            id=self.id,
            name=self.name,
            description=self.description,
            status=self.status,
            created_by=self.created_by,
            created_at=self.created_at,
            updated_at=self.updated_at,
        )


class UserStore(Protocol):
    def get_by_email(self, email: str) -> UserRecord | None: ...
    def get_by_id(self, user_id: str) -> UserRecord | None: ...
    def register_refresh_token(self, user_id: str, jti: str) -> None: ...
    def consume_refresh_token(self, user_id: str, jti: str) -> bool: ...
    def revoke_user_refresh_tokens(self, user_id: str) -> None: ...
    def list_projects(self) -> list[ProjectRecord]: ...
    def create_project(
        self,
        *,
        name: str,
        description: str = "",
        created_by: str | None = None,
    ) -> ProjectRecord: ...
    def delete_project(self, project_id: str) -> bool: ...
    def ping(self) -> None: ...
    def close(self) -> None: ...


class SQLiteUserStore:
    """Thread-safe SQLite-backed user and refresh-token store."""

    def __init__(self, db_path: str | Path) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = Lock()
        self._conn = sqlite3.connect(self.db_path, check_same_thread=False, timeout=5.0)
        self._conn.row_factory = sqlite3.Row
        with self._lock, self._conn:
            self._conn.execute("PRAGMA journal_mode = WAL")
            self._conn.execute("PRAGMA foreign_keys = ON")
            self._conn.execute("PRAGMA busy_timeout = 5000")
            self._conn.executescript(_SCHEMA_SQL)

    @staticmethod
    def _row_to_user(row: sqlite3.Row | None) -> UserRecord | None:
        if row is None:
            return None
        return UserRecord(
            id=row["id"],
            email=row["email"],
            password_hash=row["password_hash"],
            name=row["name"],
            role=row["role"],
            user_group=row["user_group"],
            created_at=row["created_at"],
        )

    def add_user(
        self,
        *,
        email: str,
        password: str,
        name: str | None = None,
        role: Role = "viewer",
        user_group: str | None = None,
    ) -> UserRecord:
        normalized_email = email.strip().lower()
        record = UserRecord(
            id=uuid4().hex,
            email=normalized_email,
            password_hash=hash_password(password),
            name=name,
            role=role,
            user_group=user_group,
            created_at=datetime.now(UTC).isoformat(),
        )
        with self._lock, self._conn:
            self._conn.execute(
                """
                INSERT INTO users (id, email, password_hash, name, role, user_group, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    record.id,
                    record.email,
                    record.password_hash,
                    record.name,
                    record.role,
                    record.user_group,
                    record.created_at,
                ),
            )
        return record

    def get_by_email(self, email: str) -> UserRecord | None:
        normalized_email = email.strip().lower()
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM users WHERE email = ?",
                (normalized_email,),
            ).fetchone()
        return self._row_to_user(row)

    def get_by_id(self, user_id: str) -> UserRecord | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
        return self._row_to_user(row)

    def register_refresh_token(self, user_id: str, jti: str) -> None:
        now = datetime.now(UTC).isoformat()
        with self._lock, self._conn:
            self._conn.execute(
                "INSERT INTO refresh_tokens (jti, user_id, created_at) VALUES (?, ?, ?)",
                (jti, user_id, now),
            )

    def consume_refresh_token(self, user_id: str, jti: str) -> bool:
        with self._lock, self._conn:
            cur = self._conn.execute(
                "DELETE FROM refresh_tokens WHERE jti = ? AND user_id = ?",
                (jti, user_id),
            )
        return cur.rowcount == 1

    def revoke_user_refresh_tokens(self, user_id: str) -> None:
        with self._lock, self._conn:
            self._conn.execute("DELETE FROM refresh_tokens WHERE user_id = ?", (user_id,))

    @staticmethod
    def _row_to_project(row: sqlite3.Row) -> ProjectRecord:
        return ProjectRecord(
            id=row["id"],
            name=row["name"],
            description=row["description"],
            status=row["status"],
            created_by=row["created_by"],
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )

    def list_projects(self) -> list[ProjectRecord]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM projects ORDER BY created_at DESC"
            ).fetchall()
        return [self._row_to_project(row) for row in rows]

    def create_project(
        self,
        *,
        name: str,
        description: str = "",
        created_by: str | None = None,
    ) -> ProjectRecord:
        now = datetime.now(UTC).isoformat()
        record = ProjectRecord(
            id=uuid4().hex,
            name=name.strip(),
            description=description.strip(),
            status="active",
            created_by=created_by,
            created_at=now,
            updated_at=now,
        )
        with self._lock, self._conn:
            self._conn.execute(
                """
                INSERT INTO projects (
                    id, name, description, status, created_by, created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    record.id,
                    record.name,
                    record.description,
                    record.status,
                    record.created_by,
                    record.created_at,
                    record.updated_at,
                ),
            )
        return record

    def delete_project(self, project_id: str) -> bool:
        with self._lock, self._conn:
            cur = self._conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
        return cur.rowcount == 1

    def ping(self) -> None:
        with self._lock:
            self._conn.execute("SELECT 1").fetchone()

    def close(self) -> None:
        with self._lock:
            self._conn.close()


def create_store(settings: Settings) -> UserStore:
    store = SQLiteUserStore(settings.sqlite_db_path)
    if (
        settings.app_env != "production"
        and settings.bootstrap_admin_email
        and settings.bootstrap_admin_password
        and store.get_by_email(settings.bootstrap_admin_email) is None
    ):
        store.add_user(
            email=settings.bootstrap_admin_email,
            password=settings.bootstrap_admin_password,
            name=settings.bootstrap_admin_name,
            role="super_admin",
            user_group="devops",
        )
    return store
