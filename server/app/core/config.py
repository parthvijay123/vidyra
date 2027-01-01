from typing import List, Optional
from pathlib import Path
from urllib.parse import urlsplit
from sqlalchemy.engine import make_url

from pydantic_settings import BaseSettings, SettingsConfigDict


class VidyraSettings(BaseSettings):
    """Central configuration for the Vidyra backend service."""

    PROJECT_NAME: str = "Vidyra Backend"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = False

    # CORS — extend via CLIENT_URL env var for production deployments
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8000",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:8000",
    ]
    CLIENT_URL: Optional[str] = None  # Production frontend origin (e.g. https://vidyra.vercel.app)

    # Token security
    JWT_SECRET: str = "change_me_vidyra_jwt_secret"
    FERNET_KEY: str = "change_me_vidyra_fernet_key"
    SECRET_KEY: str = "change_me_vidyra_session_secret"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Cookie configuration
    AUTH_COOKIE_ENABLED: bool = True
    AUTH_COOKIE_ACCESS_NAME: str = "vidyra_access_token"
    AUTH_COOKIE_REFRESH_NAME: str = "vidyra_refresh_token"
    AUTH_COOKIE_DOMAIN: Optional[str] = None
    AUTH_COOKIE_PATH: str = "/"
    AUTH_COOKIE_SECURE: Optional[bool] = None
    AUTH_COOKIE_SAMESITE: str = "lax"

    # CSRF double-submit token
    CSRF_PROTECTION_ENABLED: bool = True
    CSRF_COOKIE_NAME: str = "vidyra_csrf_token"
    CSRF_HEADER_NAME: str = "X-CSRF-Token"

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:password@localhost:5432/vidyra_db"

    # File storage
    SUPABASE_URL: str = ""
    SUPABASE_PUBLISHABLE_KEY: str = ""
    STORAGE_TOKEN: str = ""

    # Google OAuth
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GOOGLE_REDIRECT_URI: Optional[str] = "http://localhost:3000/api/auth/callback"
    FRONTEND_URL: Optional[str] = None
    FRONTEND_AUTH_CALLBACK_PATH: str = "/callback"

    # Embedding / vector store
    EMBEDDING_MODEL: str = "BAAI/bge-base-en-v1.5"
    VECTOR_EMBEDDING_DIM: int = 768
    PGVECTOR_ENABLE_FTS_GIN_INDEX: bool = True
    PGVECTOR_ENABLE_HNSW: bool = True
    PGVECTOR_AUTO_MIGRATE_VECTOR_DIMENSION: bool = True
    PGVECTOR_HNSW_M: int = 16
    PGVECTOR_HNSW_EF_CONSTRUCTION: int = 64

    # AI model selection
    AGENT_MODEL: str = "openai/gpt-oss-120b"
    JSON_MODEL: str = "openai/gpt-oss-20b"
    WEB_SEARCH_MODEL: str = "groq/compound-mini"
    QUERY_REWRITE_MODEL: str = "openai/gpt-oss-20b"
    SUMMARY_MODEL: str = "openai/gpt-oss-20b"
    VISION_MODEL: str = "meta-llama/llama-4-scout-17b-16e-instruct"
    PDF_EXTRACT_IMAGES: bool = False

    # RAG pipeline tuning
    RAG_LLM_TEMPERATURE: float = 0.3
    RAG_RETRIEVER_K: int = 8
    RAG_RETRIEVER_FETCH_K: int = 50
    RAG_ENABLE_RERANK: bool = False
    RAG_RERANK_TOP_N: int = 5
    RAG_RERANK_MODEL: str = "ms-marco-MiniLM-L-12-v2"
    RAG_RERANK_SCORE_THRESHOLD: float = 0.0
    RAG_CHUNK_SIZE: int = 800
    RAG_CHUNK_OVERLAP: int = 200
    RAG_PARENT_CHUNK_SIZE: int = 1600

    # External service keys
    GROQ_API_KEY: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    GOOGLE_API_KEY: Optional[str] = None
    NOMIC_API_KEY: Optional[str] = None

    @property
    def effective_cors_origins(self) -> List[str]:
        """Return all allowed CORS origins, including CLIENT_URL when set."""
        origins = list(self.BACKEND_CORS_ORIGINS)
        if self.CLIENT_URL and self.CLIENT_URL not in origins:
            origins.append(self.CLIENT_URL)
        if self.FRONTEND_URL and self.FRONTEND_URL not in origins:
            origins.append(self.FRONTEND_URL)
        return origins

    @property
    def local_database(self) -> bool:
        return self.DEBUG and urlsplit(self.DATABASE_URL).hostname in {"localhost", "127.0.0.1", "::1"}

    @property
    def database_ca(self) -> str:
        host = urlsplit(self.DATABASE_URL).hostname or ""
        if host.endswith((".pooler.supabase.com", ".supabase.co")):
            return str(Path(__file__).with_name("prod-ca-2021.crt"))
        return "system"

    @property
    def PG_SYNC_URL(self) -> str:
        url = make_url(self.DATABASE_URL).set(drivername="postgresql+psycopg")
        if not self.local_database:
            url = url.update_query_dict({"sslmode": "verify-full", "sslrootcert": self.database_ca})
        return url.render_as_string(hide_password=False)

    @property
    def PG_CONNINFO(self) -> str:
        url = make_url(self.PG_SYNC_URL).set(drivername="postgresql")
        return url.update_query_dict({"options": "-c statement_timeout=180000"}).render_as_string(hide_password=False)

    model_config = SettingsConfigDict(
        env_file=".env", case_sensitive=True, extra="ignore"
    )


settings = VidyraSettings()
