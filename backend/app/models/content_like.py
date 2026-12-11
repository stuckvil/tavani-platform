
from sqlalchemy import (
    Column,
    Integer,
    ForeignKey,
    DateTime,
    UniqueConstraint,
    Index,
)
from sqlalchemy.sql import func

from app.core.database import Base


class ContentLike(Base):
    __tablename__ = "content_likes"

    __table_args__ = (
        UniqueConstraint(
            "content_id",
            "user_id",
            name="unique_content_like",
        ),
        Index("ix_content_likes_user_id", "user_id"),
    )

    id = Column(Integer, primary_key=True, index=True)

    content_id = Column(
        Integer,
        ForeignKey("contents.id", ondelete="CASCADE"),
        nullable=False,
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
