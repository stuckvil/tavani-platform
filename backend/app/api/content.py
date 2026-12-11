from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, exists, or_
from sqlalchemy.orm import Session

from app.core.auth import get_current_user, get_db
from app.models import Content, Follow, User
from app.schemas.content import ContentCreate, ContentUpdate, ContentResponse


router = APIRouter(
    prefix="/content",
    tags=["Content Engine"]
)


def can_view_content(content, current_user, db):
    # The creator can always view their own content.
    if content.author_id == current_user.id:
        return True

    # Other users cannot view drafts or archived content.
    if content.status != "published":
        return False

    # Expired content cannot be viewed.
    if content.expires_at and content.expires_at <= datetime.now(timezone.utc):
        return False

    # Public content is available to authenticated users.
    if content.visibility == "public":
        return True

    # Private content is only available to its creator.
    if content.visibility == "private":
        return False

    # Followers-only content requires a follow relationship.
    if content.visibility == "followers":
        follow = db.query(Follow).filter(
            Follow.follower_id == current_user.id,
            Follow.followed_id == content.author_id
        ).first()

        return follow is not None

    return False


@router.post(
    "/",
    response_model=ContentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_content(
    content_data: ContentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)

    new_content = Content(
        author_id=current_user.id,
        content_type=content_data.content_type,
        caption=content_data.caption,
        body=content_data.body,
        visibility=content_data.visibility,
        status=content_data.status,
        published_at=now if content_data.status == "published" else None
    )

    db.add(new_content)
    db.commit()
    db.refresh(new_content)

    return new_content


@router.get("/", response_model=list[ContentResponse])
def get_content_feed(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    follows_creator = exists().where(
        Follow.follower_id == current_user.id,
        Follow.followed_id == Content.author_id
    )

    visibility_filter = or_(
        Content.author_id == current_user.id,
        Content.visibility == "public",
        and_(
            Content.visibility == "followers",
            follows_creator
        )
    )

    status_filter = or_(
        Content.status == "published",
        Content.author_id == current_user.id
    )

    content_items = (
        db.query(Content)
        .filter(
            visibility_filter,
            status_filter,
            or_(
                Content.expires_at.is_(None),
                Content.expires_at > datetime.now(timezone.utc)
            )
        )
        .order_by(
            Content.created_at.desc(),
            Content.id.desc()
        )
        .offset(skip)
        .limit(limit)
        .all()
    )

    return content_items


@router.get("/{content_id}", response_model=ContentResponse)
def get_content(
    content_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = db.query(Content).filter(
        Content.id == content_id
    ).first()

    if content is None or not can_view_content(content, current_user, db):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found"
        )

    return content


@router.patch("/{content_id}", response_model=ContentResponse)
def update_content(
    content_id: int,
    content_data: ContentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = db.query(Content).filter(
        Content.id == content_id
    ).first()

    if content is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found"
        )

    if content.author_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot edit another user's content"
        )

    update_data = content_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(content, field, value)

    if content.status == "published" and content.published_at is None:
        content.published_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(content)

    return content


@router.delete("/{content_id}")
def delete_content(
    content_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content = db.query(Content).filter(
        Content.id == content_id
    ).first()

    if content is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found"
        )

    if content.author_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot delete another user's content"
        )

    db.delete(content)
    db.commit()

    return {"message": "Content deleted successfully"}
