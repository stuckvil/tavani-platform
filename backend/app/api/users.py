from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pathlib import Path
from uuid import uuid4
from sqlalchemy.orm import Session

from app.core.auth import get_current_user, get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.models import User
from app.schemas.user import UserCreate, UserLogin, UserUpdate

router = APIRouter(prefix="/users", tags=["Users"])


# Register a new TAVANI user
@router.post("/register")
def register_user(user: UserCreate, db: Session = Depends(get_db)):

    # Check if email already exists
    existing_email = db.query(User).filter(User.email == user.email).first()

    if existing_email:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    # Check if username already exists
    existing_username = db.query(User).filter(User.username == user.username).first()

    if existing_username:
        raise HTTPException(
            status_code=400,
            detail="Username already taken"
        )

    # Hash the password
    hashed_password = hash_password(user.password)

    # Create the new user
    new_user = User(
        full_name=user.full_name,
        username=user.username,
        email=user.email,
        hashed_password=hashed_password
    )

    # Save user to PostgreSQL
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "TAVANI account created successfully",
        "user": {
            "id": new_user.id,
            "full_name": new_user.full_name,
            "username": new_user.username,
            "email": new_user.email
        }
    }

# Log in an existing TAVANI user
@router.post("/login")
def login_user(user: UserLogin, db: Session = Depends(get_db)):

    # Find the user by email
    existing_user = db.query(User).filter(
        User.email == user.email
    ).first()

    # Check email and password
    if not existing_user or not verify_password(
        user.password,
        existing_user.hashed_password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Generate a JWT access token
    access_token = create_access_token(
        data={"sub": str(existing_user.id)}
    )

    return {
        "message": "Login successful",
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": existing_user.id,
            "full_name": existing_user.full_name,
            "username": existing_user.username,
            "email": existing_user.email
        }
    }


# Get the profile of the currently logged-in user
@router.get("/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "username": current_user.username,
        "email": current_user.email,
        "profile_picture": current_user.profile_picture,
        "created_at": current_user.created_at,
        "cover_photo": current_user.cover_photo,
    }


# Update the profile of the currently logged-in user
@router.patch("/me")
def update_my_profile(
    profile_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_to_update = db.query(User).filter(
        User.id == current_user.id
    ).first()

    update_data = profile_data.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No profile fields provided"
        )

    if "username" in update_data:
        existing_username = db.query(User).filter(
            User.username == update_data["username"],
            User.id != current_user.id
        ).first()

        if existing_username:
            raise HTTPException(
                status_code=400,
                detail="Username already taken"
            )

    for field, value in update_data.items():
        setattr(user_to_update, field, value)

    db.commit()
    db.refresh(user_to_update)

    return {
        "message": "Profile updated successfully",
        "user": {
            "id": user_to_update.id,
            "full_name": user_to_update.full_name,
            "username": user_to_update.username,
            "email": user_to_update.email
        }
    }


# Upload a profile picture for the currently logged-in user
@router.post("/me/profile-picture")
def upload_profile_picture(
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_types = {
        "image/jpeg": (".jpg", b"\xff\xd8\xff"),
        "image/png": (".png", b"\x89PNG\r\n\x1a\n"),
        "image/webp": (".webp", None)
    }

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, PNG, or WebP image"
        )

    image_data = image.file.read(5 * 1024 * 1024 + 1)

    if len(image_data) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image must be 5 MB or smaller"
        )

    if not image_data:
        raise HTTPException(
            status_code=400,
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
            status_code=400,
            detail="The file does not match its image type"
        )

    upload_folder = Path("/app/uploads/profile_pictures")
    upload_folder.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid4().hex}{extension}"
    file_path = upload_folder / filename
    file_path.write_bytes(image_data)

    current_user.profile_picture = (
        f"/uploads/profile_pictures/{filename}"
    )

    db.commit()
    db.refresh(current_user)

    return {
        "message": "Profile picture uploaded successfully",
        "profile_picture": current_user.profile_picture,
        "cover_photo": current_user.cover_photo,
    }
# Upload a cover photo for the currently logged-in user
@router.post("/me/cover-photo")
def upload_cover_photo(
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_types = {
        "image/jpeg": (".jpg", b"\xff\xd8\xff"),
        "image/png": (".png", b"\x89PNG\r\n\x1a\n"),
        "image/webp": (".webp", None)
    }

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Upload a JPG, PNG, or WebP image"
        )

    image_data = image.file.read(5 * 1024 * 1024 + 1)

    if len(image_data) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image must be 5 MB or smaller"
        )

    if not image_data:
        raise HTTPException(
            status_code=400,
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
            status_code=400,
            detail="The file does not match its image type"
        )

    upload_folder = Path("/app/uploads/cover_photos")
    upload_folder.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid4().hex}{extension}"
    file_path = upload_folder / filename
    file_path.write_bytes(image_data)

    current_user.cover_photo = f"/uploads/cover_photos/{filename}"

    db.commit()
    db.refresh(current_user)

    return {
        "message": "Cover photo uploaded successfully",
        "cover_photo": current_user.cover_photo
    }
# Get a directory of TAVANI members
@router.get("/directory")
def get_member_directory(
    db: Session = Depends(get_db)
):
    members = db.query(User).order_by(
        User.created_at.desc()
    ).limit(50).all()

    return {
        "members": [
            {
                "id": member.id,
                "full_name": member.full_name,
                "username": member.username,
                "profile_picture": member.profile_picture,
                "created_at": member.created_at
            }
            for member in members
        ]
    }

# Get another user's public profile by username
@router.get("/{username}")
def get_public_profile(
    username: str,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(
        User.username == username
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User profile not found"
        )

    # Only return information safe for public viewing
    return {
        "id": user.id,
        "full_name": user.full_name,
        "username": user.username,
        "profile_picture": user.profile_picture,
        "created_at": user.created_at
    }
