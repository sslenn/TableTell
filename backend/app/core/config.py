import json
import os
from pathlib import Path
from typing import Annotated, Any
from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode

class Settings(BaseSettings):
    PROJECT_NAME: str = "TableTell API"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api"
    
    # Base directories
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    DATA_LAKE_DIR: Path = BASE_DIR / "data_lake"
    RAW_DIR: Path = DATA_LAKE_DIR / "raw"
    PROCESSED_DIR: Path = DATA_LAKE_DIR / "processed"
    METADATA_DIR: Path = DATA_LAKE_DIR / "metadata"
    METADATA_DB_PATH: Path = METADATA_DIR / "tabletell_metadata.db"
    
    # Upload limits
    MAX_UPLOAD_SIZE_MB: int = 100
    
    # Quality weights (Default: Completeness 25%, Validity 25%, Consistency 20%, Uniqueness 15%, Anomaly Review 15%)
    QUALITY_WEIGHTS: dict[str, float] = {
        "completeness": 0.25,
        "validity": 0.25,
        "consistency": 0.20,
        "uniqueness": 0.15,
        "anomaly": 0.15,
    }
    
    # AI / Model Configuration
    AI_API_KEY: str = os.getenv("AI_API_KEY", "") or os.getenv("GEMINI_API_KEY", "")
    AI_ENDPOINT: str = os.getenv("AI_ENDPOINT", "")
    DEFAULT_MODEL: str = os.getenv("DEFAULT_MODEL", "gemini-2.5-flash")
    MODEL_NAME: str = os.getenv("MODEL_NAME", "Gemini 2.5 Flash")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "") or os.getenv("AI_API_KEY", "")
    # Optional backup provider: a free Google AI Studio key (AIza...) used when the primary router fails
    GOOGLE_API_KEY: str = os.getenv("GOOGLE_API_KEY", "")
    BACKUP_MODEL: str = os.getenv("BACKUP_MODEL", "gemini-2.5-flash")

    # Rate Limiting & BYOK Configuration
    ALLOW_BYOK: bool = os.getenv("ALLOW_BYOK", "true").lower() in ("true", "1", "yes")
    ENABLE_DAILY_LIMITS: bool = os.getenv("ENABLE_DAILY_LIMITS", "true").lower() in ("true", "1", "yes")
    DAILY_FREE_QUERIES_LIMIT: int = int(os.getenv("DAILY_FREE_QUERIES_LIMIT", "20"))

    # Clerk Authentication Configuration
    CLERK_SECRET_KEY: str = os.getenv("CLERK_SECRET_KEY", "")
    CLERK_PUBLISHABLE_KEY: str = os.getenv("CLERK_PUBLISHABLE_KEY", "") or os.getenv("VITE_CLERK_PUBLISHABLE_KEY", "")
    CLERK_JWKS_URL: str = os.getenv("CLERK_JWKS_URL", "")
    CLERK_ISSUER: str = os.getenv("CLERK_ISSUER", "")
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    # CORS Origins (accepts comma-separated string or JSON array from env vars)
    CORS_ORIGINS: Annotated[list[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8501",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: Any) -> list[str]:
        if isinstance(v, list):
            return [str(o).strip() for o in v if str(o).strip()]
        if isinstance(v, str):
            raw = v.strip()
            if not raw:
                return []
            if raw.startswith("["):
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, list):
                        return [str(o).strip() for o in parsed if str(o).strip()]
                except json.JSONDecodeError:
                    pass
            return [o.strip() for o in raw.split(",") if o.strip()]
        return []

    class Config:
        env_file = [
            str(Path(__file__).resolve().parent.parent.parent / ".env"),
            str(Path(__file__).resolve().parent.parent.parent / "backend" / ".env"),
            ".env"
        ]
        extra = "allow"

settings = Settings()

# Ensure data lake directories exist
settings.DATA_LAKE_DIR.mkdir(parents=True, exist_ok=True)
settings.RAW_DIR.mkdir(parents=True, exist_ok=True)
settings.PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
settings.METADATA_DIR.mkdir(parents=True, exist_ok=True)
