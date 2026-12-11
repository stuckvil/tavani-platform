
from sqlalchemy import (
    Column,
    Integer,
    Text,
    ForeignKey,
    DateTime,
    CheckConstraint,
    Index,
)
from sqlalchemy.sql import func

from app.core.database import Base


class ContentComment(Base):
    __tablename__ = "content_comments"

    __table_args__ = (
        CheckConstraint(
            "parent_comment_id IS NULL OR parent_comment_id != id",
            name="comment_cannot_reply_to_itself",
        ),
        Index("ix_content_comments_content_created", "content_id", "created_at"),
        Index("ix_content_comments_user_id", "user_id"),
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

    parent_comment_id = Column(
        Integer,
        ForeignKey("content_comments.id", ondelete="CASCADE"),
        nullable=True,
    )

    body = Column(Text, nullable=False)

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
