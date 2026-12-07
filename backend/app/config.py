import json
from typing import List, Union
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator

class Settings(BaseSettings):
    PROJECT_NAME: str = "SafeShare: AI Image Privacy & Exposure Management"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "safeshare-development-insecure-secret-key-change-in-prod"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    DATABASE_URL: str = "sqlite:///./safeshare.db"

    STORAGE_BACKEND: str = "local"  # "local" or "s3"
    STORAGE_LOCAL_ROOT: str = "./storage"
    
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = "us-east-1"
    S3_BUCKET_NAME: str = "safeshare-media"

    USE_GPU: bool = True
    YOLO_MODEL_PATH: str = "models/yolo/best.pt"
    VLM_ENABLED: bool = True
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    SERPAPI_API_KEY: str = ""
    PUBLIC_BASE_URL: str = ""

    ENABLE_GOOGLE_SEARCH: bool = False
    GOOGLE_API_KEY: str = ""
    GOOGLE_SEARCH_CX: str = ""
    ENABLE_BING_SEARCH: bool = False
    BING_API_KEY: str = ""
    USE_MOCK_SEARCH_ADAPTER: bool = True

    CORS_ORIGINS: Union[str, List[str]] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost:5174",
    ]
    CORS_ORIGIN_REGEX: str = r"https://.*\.vercel\.app"

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, str) and v.startswith("["):
            return json.loads(v)
        return v

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="allow"
    )

settings = Settings()
