from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.auth import get_current_user
from app.models import User, Follow


router = APIRouter(
    prefix="/social",
    tags=["Social"]
)


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
@router.post("/users/{user_id}/follow", status_code=201)
def follow_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check whether the target user exists
    target_user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not target_user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    # Prevent users from following themselves
    if current_user.id == user_id:
        raise HTTPException(
            status_code=400,
            detail="You cannot follow yourself"
        )

    # Check whether the user already follows this person
    existing_follow = db.query(Follow).filter(
        Follow.follower_id == current_user.id,
        Follow.followed_id == user_id
    ).first()

    if existing_follow:
        raise HTTPException(
            status_code=409,
            detail="You are already following this user"
        )

    # Create the follow relationship
    new_follow = Follow(
        follower_id=current_user.id,
        followed_id=user_id
    )

    db.add(new_follow)
    db.commit()
    db.refresh(new_follow)

    return {
        "message": "User followed successfully",
        "follow_id": new_follow.id,
        "follower_id": new_follow.follower_id,
        "followed_id": new_follow.followed_id
    }

@router.delete("/users/{user_id}/follow")
def unfollow_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find the existing follow relationship
    existing_follow = db.query(Follow).filter(
        Follow.follower_id == current_user.id,
        Follow.followed_id == user_id
    ).first()

    # Check whether the relationship exists
    if not existing_follow:
        raise HTTPException(
            status_code=404,
            detail="You are not following this user"
        )

    # Delete the follow relationship
    db.delete(existing_follow)
    db.commit()

    return {
        "message": "User unfollowed successfully",
        "follower_id": current_user.id,
        "followed_id": user_id
    }
