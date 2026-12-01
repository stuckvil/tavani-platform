from sqlalchemy import Column, Integer, DateTime, ForeignKey
from sqlalchemy import UniqueConstraint, CheckConstraint
from sqlalchemy.sql import func

from app.core.database import Base


class Follow(Base):
    __tablename__ = "follows"

    # Unique ID for each follow relationship
    id = Column(Integer, primary_key=True, index=True)

    # User who is following someone
    follower_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # User who is being followed
    followed_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Date and time the follow happened
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # Prevent duplicate follows and following yourself
    __table_args__ = (
        UniqueConstraint(
            "follower_id",
            "followed_id",
            name="uq_follow_pair"
        ),
        CheckConstraint(
            "follower_id != followed_id",
            name="ck_no_self_follow"
        )
    )
