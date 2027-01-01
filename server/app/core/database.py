"""
Async database engine and session management for Vidyra.

Uses PostgreSQL via asyncpg, including the Supabase session pooler.
"""

import ssl
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import declarative_base

from app.core.config import settings

# The Supabase pooler uses a private CA. Require a matching hostname and chain.
_ssl_ctx = ssl.create_default_context(
    cafile=None if settings.database_ca == "system" else settings.database_ca
)

# statement_cache_size=0 ensures compatibility with both direct connections
# and Supabase IPv4 connection poolers (PgBouncer).
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    pool_pre_ping=True,
    pool_size=3,
    max_overflow=3,
    connect_args={
        "ssl": "prefer" if settings.local_database else _ssl_ctx,
        "statement_cache_size": 0,
    },
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=True,
    autocommit=False,
)

Base = declarative_base()


async def init_db() -> None:
    """Create all database tables if they do not exist."""
    # Import models so SQLAlchemy registers them before create_all
    from app.models import schema  # noqa: F401

    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        print("Database schema successfully verified and initialized.")
    except Exception as exc:
        if "tenant or user not found" in str(exc).lower() or "enotfound" in str(exc).lower():
            raise RuntimeError(
                "Database unavailable. Check whether the Supabase project is paused, "
                "then verify the session pooler host and username in DATABASE_URL."
            ) from None
        raise


async def close_db() -> None:
    """Dispose of the connection pool on shutdown."""
    await engine.dispose()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency: yields a transactional database session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
