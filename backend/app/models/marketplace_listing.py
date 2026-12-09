from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    DateTime,
    Text,
    Numeric,
    Boolean
)
from sqlalchemy.sql import func

from app.core.database import Base


class MarketplaceListing(Base):
    __tablename__ = "marketplace_listings"

    id = Column(Integer, primary_key=True, index=True)

    seller_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)

    price = Column(Numeric(10, 2), nullable=True)
    currency = Column(String(3), nullable=False, default="USD")

    category = Column(String(100), nullable=False)

    listing_type = Column(
        String(20),
        nullable=False,
        default="product"
    )

    image_path = Column(String(500), nullable=True)
    location = Column(String(150), nullable=True)

    is_active = Column(Boolean, nullable=False, default=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
