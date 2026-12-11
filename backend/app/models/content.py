
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    CheckConstraint,
    Index,
)
from sqlalchemy.sql import func

from app.core.database import Base


class Content(Base):
    __tablename__ = "contents"

    __table_args__ = (
        CheckConstraint(
            "content_type IN ('post', 'video', 'reel', 'story')",
            name="valid_content_type",
        ),
        CheckConstraint(
            "visibility IN ('public', 'followers', 'private')",
            name="valid_content_visibility",
        ),
        CheckConstraint(
            "status IN ('draft', 'published', 'archived')",
            name="valid_content_status",
        ),
        Index("ix_contents_author_created", "author_id", "created_at"),
        Index("ix_contents_type_published", "content_type", "published_at"),
    )

    id = Column(Integer, primary_key=True, index=True)

    author_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    content_type = Column(String(20), nullable=False)

    caption = Column(Text, nullable=True)

    body = Column(Text, nullable=True)

    visibility = Column(
        String(20),
        nullable=False,
        default="public",
        server_default="public",
    )

    status = Column(
        String(20),
        nullable=False,
        default="published",
        server_default="published",
    )

    published_at = Column(DateTime(timezone=True), nullable=True)

    expires_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
