from fastapi import FastAPI

from app.core.database import Base, engine
from app.models import User, Follow, FriendRequest
from app.api.users import router as users_router

# Create database tables
Base.metadata.create_all(bind=engine)

# Create the TAVANI application
app = FastAPI(
    title="TAVANI Platform API",
    description="Backend services for the TAVANI platform",
    version="1.0.0"
)

# Connect user registration routes
app.include_router(users_router)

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

