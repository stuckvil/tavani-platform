
from sqlalchemy import (
    Column,
    Integer,
    String,
    BigInteger,
    ForeignKey,
    DateTime,
    CheckConstraint,
    Index,
)
from sqlalchemy.sql import func

from app.core.database import Base


class MediaAsset(Base):
    __tablename__ = "media_assets"

    __table_args__ = (
        CheckConstraint(
            "media_type IN ('image', 'video')",
            name="valid_media_type",
        ),
        Index("ix_media_assets_content_id", "content_id"),
    )

    id = Column(Integer, primary_key=True, index=True)

    content_id = Column(
        Integer,
        ForeignKey("contents.id", ondelete="CASCADE"),
        nullable=False,
    )

    media_type = Column(String(20), nullable=False)

    filename = Column(String(255), nullable=False)

    file_path = Column(String(500), nullable=False)

    mime_type = Column(String(100), nullable=False)

    file_size = Column(BigInteger, nullable=False)

    duration_seconds = Column(Integer, nullable=True)

    width = Column(Integer, nullable=True)

    height = Column(Integer, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
