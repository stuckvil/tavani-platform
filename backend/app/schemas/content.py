from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


ContentType = Literal["post", "video", "reel", "story"]
ContentVisibility = Literal["public", "followers", "private"]
ContentStatus = Literal["draft", "published", "archived"]


class ContentCreate(BaseModel):
    content_type: ContentType
    caption: Optional[str] = Field(default=None, max_length=5000)
    body: Optional[str] = Field(default=None, max_length=20000)
    visibility: ContentVisibility = "public"
    status: ContentStatus = "published"


class ContentUpdate(BaseModel):
    caption: Optional[str] = Field(default=None, max_length=5000)
    body: Optional[str] = Field(default=None, max_length=20000)
    visibility: Optional[ContentVisibility] = None
    status: Optional[ContentStatus] = None


class ContentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    author_id: int
    content_type: str
    caption: Optional[str]
    body: Optional[str]
    visibility: str
    status: str
    published_at: Optional[datetime]
    expires_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

# LIKES

class ContentLikeResponse(BaseModel):
    liked: bool
    like_count: int


# COMMENTS

class CommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=5000)
    parent_comment_id: Optional[int] = None


class CommentUpdate(BaseModel):
    body: str = Field(min_length=1, max_length=5000)


class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    content_id: int
    user_id: int
    parent_comment_id: Optional[int]
    body: str
    created_at: datetime
    updated_at: datetime

