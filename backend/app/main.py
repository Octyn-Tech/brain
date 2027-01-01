from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

import jwt
from fastapi import Depends, FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings, get_settings
from app.deps import get_current_user, get_settings_dep, get_store_dep
from app.schemas import (
    HealthResponse,
    LoginRequest,
    ProjectCreate,
    ProjectResponse,
    RefreshRequest,
    TokenPair,
    UserResponse,
)
from app.security import create_access_token, create_refresh_token, decode_token, verify_password
from app.store import UserRecord, UserStore, create_store


def _issue_token_pair(user: UserRecord, settings: Settings, store: UserStore) -> TokenPair:
    access_token = create_access_token(
        subject=user.id,
        secret=settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
        expires_minutes=settings.access_token_expire_minutes,
    )
    refresh_token, refresh_jti = create_refresh_token(
        subject=user.id,
        secret=settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
        expires_days=settings.refresh_token_expire_days,
    )
    store.register_refresh_token(user.id, refresh_jti)
    return TokenPair(access_token=access_token, refresh_token=refresh_token)


def create_app(settings: Settings | None = None, store: UserStore | None = None) -> FastAPI:
    resolved_settings = settings or get_settings()
    resolved_store = store or create_store(resolved_settings)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
            if store is None:
                resolved_store.close()

    application = FastAPI(title="OcTyn Brain API", version="0.1.0", lifespan=lifespan)
    application.state.settings = resolved_settings
    application.state.store = resolved_store

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/health", response_model=HealthResponse, tags=["health"])
    def health(
        cfg: Annotated[Settings, Depends(get_settings_dep)],
        user_store: Annotated[UserStore, Depends(get_store_dep)],
    ) -> HealthResponse:
        user_store.ping()
        return HealthResponse(status="ok", env=cfg.app_env, db="ok")

    @application.post("/api/v1/auth/login", response_model=TokenPair, tags=["auth"])
    def login(
        body: LoginRequest,
        cfg: Annotated[Settings, Depends(get_settings_dep)],
        user_store: Annotated[UserStore, Depends(get_store_dep)],
    ) -> TokenPair:
        user = user_store.get_by_email(body.email)
        if user is None or not verify_password(body.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username or password",
            )
        return _issue_token_pair(user, cfg, user_store)

    @application.post("/api/v1/auth/refresh", response_model=TokenPair, tags=["auth"])
    def refresh(
        body: RefreshRequest,
        cfg: Annotated[Settings, Depends(get_settings_dep)],
        user_store: Annotated[UserStore, Depends(get_store_dep)],
    ) -> TokenPair:
        try:
            payload = decode_token(
                body.refresh_token,
                secret=cfg.jwt_secret,
                algorithm=cfg.jwt_algorithm,
                expected_type="refresh",
            )
        except jwt.InvalidTokenError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token",
            ) from exc

        user_id = payload["sub"]
        if not user_store.consume_refresh_token(user_id, payload["jti"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has been revoked",
            )

        user = user_store.get_by_id(user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found",
            )
        return _issue_token_pair(user, cfg, user_store)

    @application.get("/api/v1/auth/me", response_model=UserResponse, tags=["auth"])
    def me(current_user: Annotated[UserRecord, Depends(get_current_user)]) -> UserResponse:
        return current_user.to_response()

    @application.post(
        "/api/v1/auth/logout",
        status_code=status.HTTP_204_NO_CONTENT,
        tags=["auth"],
    )
    def logout(
        current_user: Annotated[UserRecord, Depends(get_current_user)],
        user_store: Annotated[UserStore, Depends(get_store_dep)],
    ) -> Response:
        user_store.revoke_user_refresh_tokens(current_user.id)
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    @application.get(
        "/api/v1/projects",
        response_model=list[ProjectResponse],
        tags=["projects"],
    )
    def list_projects(
        _current_user: Annotated[UserRecord, Depends(get_current_user)],
        user_store: Annotated[UserStore, Depends(get_store_dep)],
    ) -> list[ProjectResponse]:
        return [project.to_response() for project in user_store.list_projects()]

    @application.post(
        "/api/v1/projects",
        response_model=ProjectResponse,
        status_code=status.HTTP_201_CREATED,
        tags=["projects"],
    )
    def create_project(
        body: ProjectCreate,
        current_user: Annotated[UserRecord, Depends(get_current_user)],
        user_store: Annotated[UserStore, Depends(get_store_dep)],
    ) -> ProjectResponse:
        if not body.name.strip():
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Project name cannot be empty",
            )
        record = user_store.create_project(
            name=body.name,
            description=body.description,
            created_by=current_user.id,
        )
        return record.to_response()

    @application.delete(
        "/api/v1/projects/{project_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        tags=["projects"],
    )
    def delete_project(
        project_id: str,
        _current_user: Annotated[UserRecord, Depends(get_current_user)],
        user_store: Annotated[UserStore, Depends(get_store_dep)],
    ) -> Response:
        if not user_store.delete_project(project_id):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found",
            )
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    return application


app = create_app()
