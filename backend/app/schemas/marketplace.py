from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field


class MarketplaceListingCreate(BaseModel):
    title: str = Field(min_length=3, max_length=150)

    description: str = Field(min_length=10, max_length=5000)

    price: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    currency: str = Field(
        default="USD",
        min_length=3,
        max_length=3
    )

    category: str = Field(min_length=2, max_length=100)

    listing_type: Literal["product", "service"] = "product"

    location: str | None = Field(
        default=None,
        max_length=150
    )
