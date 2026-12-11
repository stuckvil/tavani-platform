from pathlib import Path
from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI

from app.core.database import Base, engine

# Import database models
from app.models import (
    User,
    Follow,
    FriendRequest,
    Video,
    EarlyAccess,
    MarketplaceListing,
    Content,
    MediaAsset,
    ContentLike,
    ContentComment,
    ContentSave,
    ContentShare,
    ContentView,
)


# Import API routes
from app.api.users import router as users_router
from app.api.social import router as social_router
from app.api.videos import router as videos_router
from app.api.early_access import router as early_access_router
from app.api.marketplace import router as marketplace_router
from app.api.content import router as content_router


# Create the TAVANI application
app = FastAPI(
    title="TAVANI Platform API",
    description="Backend services for the TAVANI platform",
    version="1.0.0"
)

# Serve uploaded profile pictures and other uploaded files
UPLOAD_DIR = Path("/app/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount(
    "/uploads",
    StaticFiles(directory=UPLOAD_DIR),
    name="uploads"
)

# Connect user registration routes
app.include_router(users_router)
app.include_router(social_router)
app.include_router(videos_router)
app.include_router(early_access_router)
app.include_router(marketplace_router)
app.include_router(content_router)

# Root endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to TAVANI Platform",
        "status": "running"
    }

# Health check endpoint
@app.get("/health")
def health_check():
    return {
        "application": "TAVANI",
        "status": "healthy"
    }

