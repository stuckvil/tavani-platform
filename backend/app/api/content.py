from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, exists, or_
from sqlalchemy.orm import Session

from app.core.auth import get_current_user, get_db
from app.models import Content, Follow, User
from app.schemas.content import ContentCreate, ContentUpdate, ContentResponse
from app.models.content_like import ContentLike
from app.models.content_comment import ContentComment

from app.schemas.content import (
    CommentCreate,
    CommentUpdate,
    CommentResponse,
    ContentLikeResponse,
)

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

# ==========================================
# CONTENT LIKES
# ==========================================

def get_visible_content(content_id: int, current_user: User, db: Session):
    content = db.query(Content).filter(
        Content.id == content_id
    ).first()

    if content is None or not can_view_content(content, current_user, db):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content not found"
        )

    return content


def get_like_response(content_id: int, current_user: User, db: Session):
    like_count = db.query(ContentLike).filter(
        ContentLike.content_id == content_id
    ).count()

    existing_like = db.query(ContentLike).filter(
        ContentLike.content_id == content_id,
        ContentLike.user_id == current_user.id
    ).first()

    return ContentLikeResponse(
        liked=existing_like is not None,
        like_count=like_count
    )


@router.get("/{content_id}/likes", response_model=ContentLikeResponse)
def get_content_likes(
    content_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_visible_content(content_id, current_user, db)
    return get_like_response(content_id, current_user, db)


@router.put("/{content_id}/like", response_model=ContentLikeResponse)
def like_content(
    content_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_visible_content(content_id, current_user, db)

    existing_like = db.query(ContentLike).filter(
        ContentLike.content_id == content_id,
        ContentLike.user_id == current_user.id
    ).first()

    if existing_like is None:
        db.add(ContentLike(
            content_id=content_id,
            user_id=current_user.id
        ))
        db.commit()

    return get_like_response(content_id, current_user, db)


@router.delete("/{content_id}/like", response_model=ContentLikeResponse)
def unlike_content(
    content_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_visible_content(content_id, current_user, db)

    existing_like = db.query(ContentLike).filter(
        ContentLike.content_id == content_id,
        ContentLike.user_id == current_user.id
    ).first()

    if existing_like is not None:
        db.delete(existing_like)
        db.commit()

    return get_like_response(content_id, current_user, db)


# ==========================================
# CONTENT COMMENTS AND REPLIES
# ==========================================

@router.get("/{content_id}/comments", response_model=list[CommentResponse])
def get_content_comments(
    content_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_visible_content(content_id, current_user, db)

    return (
        db.query(ContentComment)
        .filter(ContentComment.content_id == content_id)
        .order_by(ContentComment.created_at.asc(), ContentComment.id.asc())
        .all()
    )


@router.post(
    "/{content_id}/comments",
    response_model=CommentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_content_comment(
    content_id: int,
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_visible_content(content_id, current_user, db)

    if comment_data.parent_comment_id is not None:
        parent_comment = db.query(ContentComment).filter(
            ContentComment.id == comment_data.parent_comment_id,
            ContentComment.content_id == content_id
        ).first()

        if parent_comment is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Parent comment not found for this post"
            )

    new_comment = ContentComment(
        content_id=content_id,
        user_id=current_user.id,
        parent_comment_id=comment_data.parent_comment_id,
        body=comment_data.body.strip()
    )

    if not new_comment.body:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Comment cannot be empty"
        )

    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)

    return new_comment


@router.patch(
    "/{content_id}/comments/{comment_id}",
    response_model=CommentResponse
)
def update_content_comment(
    content_id: int,
    comment_id: int,
    comment_data: CommentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_visible_content(content_id, current_user, db)

    comment = db.query(ContentComment).filter(
        ContentComment.id == comment_id,
        ContentComment.content_id == content_id
    ).first()

    if comment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )

    if comment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own comments"
        )

    comment.body = comment_data.body.strip()

    if not comment.body:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Comment cannot be empty"
        )

    db.commit()
    db.refresh(comment)

    return comment


@router.delete("/{content_id}/comments/{comment_id}")
def delete_content_comment(
    content_id: int,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_visible_content(content_id, current_user, db)

    comment = db.query(ContentComment).filter(
        ContentComment.id == comment_id,
        ContentComment.content_id == content_id
    ).first()

    if comment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )

    if comment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own comments"
        )

    db.delete(comment)
    db.commit()

    return {"message": "Comment deleted successfully"}

