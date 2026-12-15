
# Official Python runtime
FROM python:3.12-slim

# Install FFmpeg for video processing
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Application directory
WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY app/ ./app/

# Create media storage directories
RUN mkdir -p /app/uploads/posts \
    /app/uploads/reels \
    /app/uploads/stories \
    /app/uploads/thumbnails

# API port
EXPOSE 8000

# Start TAVANI API
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
