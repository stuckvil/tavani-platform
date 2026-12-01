from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy import UniqueConstraint, CheckConstraint
from sqlalchemy.sql import func

from app.core.database import Base


class FriendRequest(Base):
    __tablename__ = "friend_requests"

    # Unique ID for each friend request
    id = Column(Integer, primary_key=True, index=True)

    # User sending the request
    requester_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # User receiving the request
    recipient_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # Current request status
    status = Column(
        String(20),
        nullable=False,
        default="pending"
    )

    # When the request was created
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # When the request was last updated
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    # Prevent duplicate requests in the same direction
    __table_args__ = (
        UniqueConstraint(
            "requester_id",
            "recipient_id",
            name="uq_friend_request_pair"
        ),
        CheckConstraint(
            "requester_id != recipient_id",
            name="ck_no_self_friend_request"
        ),
        CheckConstraint(
            "status IN ('pending', 'accepted', 'rejected', 'cancelled')",
            name="ck_friend_request_status"
        )
    )
