
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Read database credentials from environment variables
DATABASE_URL = os.getenv("DATABASE_URL")

# Check that the database URL exists
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is not set")

# Create the database engine
engine = create_engine(DATABASE_URL)

# Create database sessions
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base class for database models
Base = declarative_base()

