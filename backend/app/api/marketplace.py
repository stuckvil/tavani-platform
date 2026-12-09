from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    UploadFile,
    File
)
from sqlalchemy.orm import Session

from app.core.auth import get_db, get_current_user
from app.models import MarketplaceListing
from app.schemas.marketplace import MarketplaceListingCreate


router = APIRouter(
    prefix="/marketplace",
    tags=["Marketplace"]
)


# Browse active Marketplace listings
@router.get("/")
def get_marketplace_listings(
    db: Session = Depends(get_db)
):
    listings = (
        db.query(MarketplaceListing)
        .filter(MarketplaceListing.is_active == True)
        .order_by(MarketplaceListing.created_at.desc())
        .all()
    )

    return {"listings": listings}


# Create a product or service listing
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_marketplace_listing(
    listing: MarketplaceListingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    new_listing = MarketplaceListing(
        seller_id=current_user.id,
        title=listing.title,
        description=listing.description,
        price=listing.price,
        currency=listing.currency.upper(),
        category=listing.category,
        listing_type=listing.listing_type,
        location=listing.location
    )

    db.add(new_listing)
    db.commit()
    db.refresh(new_listing)

    return {
        "message": "Your Marketplace listing was created successfully.",
        "listing_id": new_listing.id
    }
# Upload a product image for a Marketplace listing
@router.post("/{listing_id}/image")
def upload_marketplace_image(
    listing_id: int,
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    listing = db.query(MarketplaceListing).filter(
        MarketplaceListing.id == listing_id,
        MarketplaceListing.is_active == True
    ).first()

    if listing is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Marketplace listing not found"
        )

    if listing.seller_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only upload images for your own listings"
        )

    allowed_types = {
        "image/jpeg": (".jpg", b"\xff\xd8\xff"),
        "image/png": (".png", b"\x89PNG\r\n\x1a\n"),
        "image/webp": (".webp", None)
    }

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload a JPG, PNG, or WebP image"
        )

    image_data = image.file.read(5 * 1024 * 1024 + 1)

    if len(image_data) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image must be 5 MB or smaller"
        )

    if not image_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded image is empty"
        )

    extension, signature = allowed_types[image.content_type]

    if image.content_type == "image/webp":
        valid_image = (
            len(image_data) >= 12
            and image_data[:4] == b"RIFF"
            and image_data[8:12] == b"WEBP"
        )
    else:
        valid_image = image_data.startswith(signature)

    if not valid_image:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The file does not match its image type"
        )

    upload_folder = Path("/app/uploads/marketplace")
    upload_folder.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid4().hex}{extension}"
    file_path = upload_folder / filename
    file_path.write_bytes(image_data)

    listing.image_path = f"/uploads/marketplace/{filename}"

    db.commit()
    db.refresh(listing)

    return {
        "message": "Marketplace product image uploaded successfully",
        "image_path": listing.image_path
    }

# View one active listing
@router.get("/{listing_id}")
def get_marketplace_listing(
    listing_id: int,
    db: Session = Depends(get_db)
):
    listing = (
        db.query(MarketplaceListing)
        .filter(
            MarketplaceListing.id == listing_id,
            MarketplaceListing.is_active == True
        )
        .first()
    )

    if listing is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Marketplace listing not found"
        )

    return listing
