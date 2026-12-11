
from sqlalchemy import (
    Column,
    Integer,
    ForeignKey,
    DateTime,
    Index,
)
from sqlalchemy.sql import func

from app.core.database import Base


class ContentView(Base):
    __tablename__ = "content_views"

    id = Column(Integer, primary_key=True, index=True)

    content_id = Column(
        Integer,
        ForeignKey("contents.id", ondelete="CASCADE"),
        nullable=False,
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    viewed_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    __table_args__ = (
        Index("ix_content_views_content_id", "content_id"),
        Index("ix_content_views_user_id", "user_id"),
    )
