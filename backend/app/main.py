from fastapi import FastAPI

# Create the TAVANI application
app = FastAPI(
    title="TAVANI Platform API",
    description="Backend services for the TAVANI platform",
    version="1.0.0"
)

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
