from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.config import DEFAULT_SQLITE_DB_PATH, Settings
from app.main import create_app


@pytest.fixture
def test_settings(tmp_path: Path) -> Settings:
    return Settings(
        app_env="test",
        sqlite_db_path=str(tmp_path / "brain.db"),
        jwt_secret="test-secret-that-is-at-least-32-characters-long",
        bootstrap_admin_email="admin@octyn.local",
        bootstrap_admin_password="correct-horse-battery-staple",
        bootstrap_admin_name="Test Admin",
        cors_origins="http://localhost:5173",
    )


@pytest.fixture
def client(test_settings: Settings) -> Iterator[TestClient]:
    with TestClient(create_app(settings=test_settings)) as test_client:
        yield test_client


def _login(client: TestClient, email: str, password: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()


def test_default_sqlite_path_in_data_dir() -> None:
    assert DEFAULT_SQLITE_DB_PATH.name == "brain.db"
    assert DEFAULT_SQLITE_DB_PATH.parent.name == "data"


def test_health(client: TestClient) -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "env": "test", "db": "ok"}


def test_login_and_me(client: TestClient) -> None:
    tokens = _login(client, "admin@octyn.local", "correct-horse-battery-staple")
    assert "access_token" in tokens
    assert "refresh_token" in tokens

    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert me.status_code == 200
    data = me.json()
    assert data["email"] == "admin@octyn.local"
    assert data["name"] == "Test Admin"
    assert data["role"] == "super_admin"


def test_default_bootstrap_admin_credentials(tmp_path: Path) -> None:
    settings = Settings(
        app_env="development",
        sqlite_db_path=str(tmp_path / "dev.db"),
    )
    with TestClient(create_app(settings=settings)) as dev_client:
        tokens = _login(dev_client, "admin", "admin")
        assert "access_token" in tokens


def test_login_invalid_credentials(client: TestClient) -> None:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@octyn.local", "password": "wrong-password"},
    )
    assert res.status_code == 401
    assert res.json()["detail"] == "Invalid username or password"


def test_me_requires_valid_access_token(client: TestClient) -> None:
    assert client.get("/api/v1/auth/me").status_code == 401

    bad = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer not-a-jwt"})
    assert bad.status_code == 401

    tokens = _login(client, "admin@octyn.local", "correct-horse-battery-staple")
    wrong_type = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {tokens['refresh_token']}"},
    )
    assert wrong_type.status_code == 401


def test_refresh_rotates_token(client: TestClient) -> None:
    tokens = _login(client, "admin@octyn.local", "correct-horse-battery-staple")

    refreshed = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refreshed.status_code == 200
    new_tokens = refreshed.json()
    assert new_tokens["refresh_token"] != tokens["refresh_token"]

    reuse = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert reuse.status_code == 401

    wrong_type = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": new_tokens["access_token"]},
    )
    assert wrong_type.status_code == 401


def test_logout_revokes_refresh_tokens(client: TestClient) -> None:
    tokens = _login(client, "admin@octyn.local", "correct-horse-battery-staple")

    logout_res = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert logout_res.status_code == 204

    refresh_after = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert refresh_after.status_code == 401


def test_sqlite_persists_across_restarts(test_settings: Settings) -> None:
    with TestClient(create_app(settings=test_settings)) as first_client:
        tokens = _login(first_client, "admin@octyn.local", "correct-horse-battery-staple")

    assert Path(test_settings.sqlite_db_path).is_file()

    # Restarting app on the same SQLite DB keeps user & refresh token, and seeds idempotently
    with TestClient(create_app(settings=test_settings)) as second_client:
        me = second_client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {tokens['access_token']}"},
        )
        assert me.status_code == 200
        refreshed = second_client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": tokens["refresh_token"]},
        )
        assert refreshed.status_code == 200


def test_cors_preflight(client: TestClient) -> None:
    res = client.options(
        "/api/v1/auth/login",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert res.status_code == 200
    assert res.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_production_rejects_placeholder_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(app_env="production", jwt_secret="replace-with-a-long-random-secret")


def test_production_does_not_seed_bootstrap_admin(tmp_path: Path) -> None:
    settings = Settings(
        app_env="production",
        sqlite_db_path=str(tmp_path / "prod.db"),
        jwt_secret="a-real-production-secret-that-is-32-chars-plus",
    )
    with TestClient(create_app(settings=settings)) as prod_client:
        res = prod_client.post(
            "/api/v1/auth/login",
            json={"email": "admin", "password": "admin"},
        )
        assert res.status_code == 401


def test_projects_crud_and_persistence(test_settings: Settings) -> None:
    with TestClient(create_app(settings=test_settings)) as first_client:
        assert first_client.get("/api/v1/projects").status_code == 401

        tokens = _login(first_client, "admin@octyn.local", "correct-horse-battery-staple")
        headers = {"Authorization": f"Bearer {tokens['access_token']}"}

        assert first_client.get("/api/v1/projects", headers=headers).json() == []

        blank = first_client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "   ", "description": "bad"},
        )
        assert blank.status_code == 422

        created = first_client.post(
            "/api/v1/projects",
            headers=headers,
            json={"name": "Core Fleet", "description": "Primary bare-metal cluster"},
        )
        assert created.status_code == 201
        project = created.json()
        assert project["name"] == "Core Fleet"
        assert project["description"] == "Primary bare-metal cluster"
        assert project["status"] == "active"

    # Restarting app keeps the created project in SQLite
    with TestClient(create_app(settings=test_settings)) as second_client:
        headers = {"Authorization": f"Bearer {tokens['access_token']}"}
        listed = second_client.get("/api/v1/projects", headers=headers)
        assert listed.status_code == 200
        assert [p["id"] for p in listed.json()] == [project["id"]]

        deleted = second_client.delete(f"/api/v1/projects/{project['id']}", headers=headers)
        assert deleted.status_code == 204
        assert (
            second_client.delete(f"/api/v1/projects/{project['id']}", headers=headers).status_code
            == 404
        )
        assert second_client.get("/api/v1/projects", headers=headers).json() == []
