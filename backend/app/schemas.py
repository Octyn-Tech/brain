from typing import Literal

from pydantic import BaseModel, Field

Role = Literal["admin", "viewer", "super_admin"]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    env: str
    db: Literal["ok"] = "ok"


class LoginRequest(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=1)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=1)


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str


class UserResponse(BaseModel):
    id: str
    email: str
    name: str | None = None
    role: Role
    user_group: str | None = None
    created_at: str | None = None


ProjectStatus = Literal["active", "archived"]


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    description: str = Field(default="", max_length=300)


class ProjectResponse(BaseModel):
    id: str
    name: str
    description: str
    status: ProjectStatus
    created_by: str | None = None
    created_at: str
    updated_at: str
