# Use an official Python image
FROM python:3.12-slim

# Set the working directory inside the container
WORKDIR /app

# Copy dependency list
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY app/ ./app/

# Expose application port
EXPOSE 8000

# Start the TAVANI API
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
