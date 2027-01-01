import base64
import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta
from typing import Literal
from uuid import uuid4

import jwt

TokenType = Literal["access", "refresh"]

_SCRYPT_N = 2**14
_SCRYPT_R = 8
_SCRYPT_P = 1
_SCRYPT_DKLEN = 64


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        dklen=_SCRYPT_DKLEN,
    )
    salt_b64 = base64.b64encode(salt).decode("ascii")
    hash_b64 = base64.b64encode(derived).decode("ascii")
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${salt_b64}${hash_b64}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, n_str, r_str, p_str, salt_b64, expected_b64 = stored_hash.split("$", 5)
        if scheme != "scrypt":
            return False
        salt = base64.b64decode(salt_b64.encode("ascii"))
        expected = base64.b64decode(expected_b64.encode("ascii"))
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_str),
            r=int(r_str),
            p=int(p_str),
            dklen=len(expected),
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(derived, expected)


def _create_token(
    *,
    subject: str,
    token_type: TokenType,
    secret: str,
    algorithm: str,
    expires_delta: timedelta,
) -> tuple[str, str]:
    now = datetime.now(UTC)
    jti = uuid4().hex
    payload = {
        "sub": subject,
        "type": token_type,
        "jti": jti,
        "iat": int(now.timestamp()),
        "exp": int((now + expires_delta).timestamp()),
    }
    return jwt.encode(payload, secret, algorithm=algorithm), jti


def create_access_token(
    *,
    subject: str,
    secret: str,
    algorithm: str,
    expires_minutes: int,
) -> str:
    token, _ = _create_token(
        subject=subject,
        token_type="access",
        secret=secret,
        algorithm=algorithm,
        expires_delta=timedelta(minutes=expires_minutes),
    )
    return token


def create_refresh_token(
    *,
    subject: str,
    secret: str,
    algorithm: str,
    expires_days: int,
) -> tuple[str, str]:
    return _create_token(
        subject=subject,
        token_type="refresh",
        secret=secret,
        algorithm=algorithm,
        expires_delta=timedelta(days=expires_days),
    )


def decode_token(
    token: str,
    *,
    secret: str,
    algorithm: str,
    expected_type: TokenType,
) -> dict:
    payload = jwt.decode(token, secret, algorithms=[algorithm])
    if payload.get("type") != expected_type:
        raise jwt.InvalidTokenError("Unexpected token type")
    if not isinstance(payload.get("sub"), str) or not isinstance(payload.get("jti"), str):
        raise jwt.InvalidTokenError("Malformed token payload")
    return payload
