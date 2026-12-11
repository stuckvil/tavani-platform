
from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    DateTime,
    Index,
)
from sqlalchemy.sql import func

from app.core.database import Base


class ContentShare(Base):
    __tablename__ = "content_shares"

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

    share_type = Column(
        String(30),
        nullable=False,
        default="internal",
        server_default="internal",
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    __table_args__ = (
        Index("ix_content_shares_content_id", "content_id"),
        Index("ix_content_shares_user_id", "user_id"),
    )
