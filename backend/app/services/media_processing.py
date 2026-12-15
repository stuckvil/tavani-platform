
import os
import shutil
import subprocess
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError


# Upload configuration
UPLOAD_ROOT = Path("/app/uploads")

MAX_IMAGE_SIZE = 10 * 1024 * 1024       # 10 MB
MAX_VIDEO_SIZE = 250 * 1024 * 1024      # 250 MB

CHUNK_SIZE = 1024 * 1024                # 1 MB

IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

VIDEO_TYPES = {
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
}

UPLOAD_DIRECTORIES = {
    "post": "posts",
    "video": "reels",
    "reel": "reels",
    "story": "stories",
}


def ensure_upload_directories():
    """Create the directories used for uploaded media."""

    for directory in [
        "posts",
        "reels",
        "stories",
        "thumbnails",
        "temp",
    ]:
        (UPLOAD_ROOT / directory).mkdir(
            parents=True,
            exist_ok=True,
        )


async def save_upload_file(upload: UploadFile, destination: Path, max_size: int):
    """Save an uploaded file safely while enforcing its size limit."""

    total_size = 0

    try:
        with destination.open("wb") as output:
            while True:
                chunk = await upload.read(CHUNK_SIZE)

                if not chunk:
                    break

                total_size += len(chunk)

                if total_size > max_size:
                    raise HTTPException(
                        status_code=413,
                        detail="Uploaded file exceeds the allowed size.",
                    )

                output.write(chunk)

        if total_size == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty.",
            )

        return total_size

    except Exception:
        destination.unlink(missing_ok=True)
        raise

    finally:
        await upload.close()


def validate_image(file_path: Path):
    """Verify that an image is valid and matches an allowed format."""

    try:
        with Image.open(file_path) as image:
            image_format = image.format

            if image_format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(
                    status_code=400,
                    detail="Unsupported image format.",
                )

            image.verify()

        return image_format

    except UnidentifiedImageError:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid image.",
        )

    except OSError:
        raise HTTPException(
            status_code=400,
            detail="The uploaded image is damaged or invalid.",
        )


def get_video_metadata(file_path: Path):
    """Extract video duration and dimensions using FFprobe."""

    try:
        result = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "v:0",
                "-show_entries",
                "stream=width,height:format=duration",
                "-of",
                "json",
                str(file_path),
            ],
            capture_output=True,
            text=True,
            timeout=30,
            check=True,
        )

        import json

        metadata = json.loads(result.stdout)

        streams = metadata.get("streams", [])

        if not streams:
            raise HTTPException(
                status_code=400,
                detail="No valid video stream was found.",
            )

        stream = streams[0]

        duration = float(
            metadata.get("format", {}).get("duration", 0)
        )

        width = int(stream.get("width", 0))
        height = int(stream.get("height", 0))

        if width <= 0 or height <= 0 or duration <= 0:
            raise HTTPException(
                status_code=400,
                detail="Invalid video metadata.",
            )

        return {
            "duration": round(duration),
            "width": width,
            "height": height,
        }

    except subprocess.TimeoutExpired:
        raise HTTPException(
            status_code=400,
            detail="Video processing timed out.",
        )

    except subprocess.CalledProcessError:
        raise HTTPException(
            status_code=400,
            detail="The uploaded video could not be processed.",
        )

    except (ValueError, KeyError):
        raise HTTPException(
            status_code=400,
            detail="Invalid video metadata.",
        )


def generate_video_thumbnail(video_path: Path, thumbnail_path: Path):
    """Generate a JPEG thumbnail from a video."""

    try:
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-ss",
                "00:00:01",
                "-i",
                str(video_path),
                "-frames:v",
                "1",
                "-vf",
                "scale=640:-1",
                "-q:v",
                "3",
                str(thumbnail_path),
            ],
            capture_output=True,
            text=True,
            timeout=60,
            check=True,
        )

        if not thumbnail_path.exists():
            raise HTTPException(
                status_code=400,
                detail="Could not generate video thumbnail.",
            )

        return thumbnail_path

    except (subprocess.TimeoutExpired, subprocess.CalledProcessError):
        thumbnail_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=400,
            detail="Video thumbnail generation failed.",
        )


async def process_media_upload(
    upload: UploadFile,
    content_type: str,
):
    """Validate, store and process an uploaded image or video."""

    ensure_upload_directories()

    media_type = upload.content_type

    if media_type in IMAGE_TYPES:
        category = "image"
        extension = IMAGE_TYPES[media_type]
        max_size = MAX_IMAGE_SIZE

    elif media_type in VIDEO_TYPES:
        category = "video"
        extension = VIDEO_TYPES[media_type]
        max_size = MAX_VIDEO_SIZE

    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported media type.",
        )

    if content_type in {"reel", "video"} and category != "video":
        raise HTTPException(
            status_code=400,
            detail="Reels and videos require a video file.",
        )

    directory = UPLOAD_DIRECTORIES.get(content_type)

    if directory is None:
        raise HTTPException(
            status_code=400,
            detail="Unsupported content type.",
        )

    filename = f"{uuid.uuid4().hex}{extension}"

    relative_path = Path(directory) / filename
    destination = UPLOAD_ROOT / relative_path

    thumbnail_relative_path = None
    metadata = {
        "duration": None,
        "width": None,
        "height": None,
    }

    try:
        size = await save_upload_file(
            upload,
            destination,
            max_size,
        )

        if category == "image":
            actual_format = validate_image(destination)

            expected_formats = {
                "image/jpeg": "JPEG",
                "image/png": "PNG",
                "image/webp": "WEBP",
            }

            if actual_format != expected_formats[media_type]:
                raise HTTPException(
                    status_code=400,
                    detail="Image content does not match its MIME type.",
                )

            with Image.open(destination) as image:
                metadata["width"], metadata["height"] = image.size

        else:
            metadata = get_video_metadata(destination)

            thumbnail_filename = f"{uuid.uuid4().hex}.jpg"

            thumbnail_relative_path = (
                Path("thumbnails") / thumbnail_filename
            )

            thumbnail_path = UPLOAD_ROOT / thumbnail_relative_path

            generate_video_thumbnail(
                destination,
                thumbnail_path,
            )

        return {
            "media_type": category,
            "filename": filename,
            "file_path": relative_path.as_posix(),
            "url": f"/uploads/{relative_path.as_posix()}",
            "file_size": size,
            "duration_seconds": metadata["duration"],
            "width": metadata["width"],
            "height": metadata["height"],
            "thumbnail_path": (
                thumbnail_relative_path.as_posix()
                if thumbnail_relative_path
                else None
            ),
            "thumbnail_url": (
                f"/uploads/{thumbnail_relative_path.as_posix()}"
                if thumbnail_relative_path
                else None
            ),
        }

    except Exception:
        destination.unlink(missing_ok=True)

        if thumbnail_relative_path:
            (UPLOAD_ROOT / thumbnail_relative_path).unlink(
                missing_ok=True
            )

        raise

