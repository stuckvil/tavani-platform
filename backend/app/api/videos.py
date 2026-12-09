from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.video import Video

router = APIRouter(
    prefix="/videos",
    tags=["Videos"]
)


# Get database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Get all videos
@router.get("/")
def get_videos(db: Session = Depends(get_db)):

    videos = db.query(Video).order_by(
        Video.created_at.desc()
    ).all()

    return videos


# Get one video by ID
@router.get("/{video_id}")
def get_video(video_id: int, db: Session = Depends(get_db)):

    video = db.query(Video).filter(
        Video.id == video_id
    ).first()

    if not video:
        raise HTTPException(
            status_code=404,
            detail="Video not found"
        )

    return video
