from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.auth import get_current_user
from app.models import User, Follow, FriendRequest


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

# Get a list of people following a user
@router.get("/users/{user_id}/followers")
def get_followers(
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

    # Find users who follow the target user
    followers = db.query(User).join(
        Follow,
        Follow.follower_id == User.id
    ).filter(
        Follow.followed_id == user_id
    ).all()

    return {
        "user_id": user_id,
        "total_followers": len(followers),
        "followers": [
            {
                "id": user.id,
                "full_name": user.full_name,
                "username": user.username,
                "profile_picture": user.profile_picture
            }
            for user in followers
        ]
    }


# Get a list of people a user follows
@router.get("/users/{user_id}/following")
def get_following(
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

    # Find users followed by the target user
    following = db.query(User).join(
        Follow,
        Follow.followed_id == User.id
    ).filter(
        Follow.follower_id == user_id
    ).all()

    return {
        "user_id": user_id,
        "total_following": len(following),
        "following": [
            {
                "id": user.id,
                "full_name": user.full_name,
                "username": user.username,
                "profile_picture": user.profile_picture
            }
            for user in following
        ]
    }

# Send a friend request
@router.post("/users/{user_id}/friend-request", status_code=201)
def send_friend_request(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check whether the recipient exists
    recipient = db.query(User).filter(
        User.id == user_id
    ).first()

    if not recipient:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    # Prevent sending a request to yourself
    if current_user.id == user_id:
        raise HTTPException(
            status_code=400,
            detail="You cannot send a friend request to yourself"
        )

    # Check whether a friend request already exists
    existing_request = db.query(FriendRequest).filter(
        FriendRequest.requester_id == current_user.id,
        FriendRequest.recipient_id == user_id
    ).first()

    if existing_request:
        if existing_request.status == "pending":
            raise HTTPException(
                status_code=409,
                detail="Friend request already sent"
            )

        if existing_request.status == "accepted":
            raise HTTPException(
                status_code=409,
                detail="You are already friends"
            )

        # Reuse a rejected or cancelled request
        existing_request.status = "pending"
        db.commit()
        db.refresh(existing_request)

        return {
            "message": "Friend request sent successfully",
            "request_id": existing_request.id,
            "status": existing_request.status
        }

    # Check whether the other user already sent us a request
    reverse_request = db.query(FriendRequest).filter(
        FriendRequest.requester_id == user_id,
        FriendRequest.recipient_id == current_user.id,
        FriendRequest.status == "pending"
    ).first()

    if reverse_request:
        raise HTTPException(
            status_code=409,
            detail="This user has already sent you a friend request. Accept their request instead."
        )

    # Create a new friend request
    new_request = FriendRequest(
        requester_id=current_user.id,
        recipient_id=user_id,
        status="pending"
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return {
        "message": "Friend request sent successfully",
        "request_id": new_request.id,
        "requester_id": new_request.requester_id,
        "recipient_id": new_request.recipient_id,
        "status": new_request.status
    }
# Get incoming friend requests
@router.get("/friend-requests/incoming")
def get_incoming_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    requests = db.query(FriendRequest).filter(
        FriendRequest.recipient_id == current_user.id,
        FriendRequest.status == "pending"
    ).all()

    return {
        "total_requests": len(requests),
        "requests": [
            {
                "request_id": request.id,
                "requester_id": request.requester_id,
                "full_name": db.query(User.full_name).filter(
                    User.id == request.requester_id
                ).scalar(),
                "username": db.query(User.username).filter(
                    User.id == request.requester_id
                ).scalar(),
                "status": request.status,
                "created_at": request.created_at
            }
            for request in requests
        ]
    }
# Get outgoing friend requests
@router.get("/friend-requests/outgoing")
def get_outgoing_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    requests = db.query(FriendRequest).filter(
        FriendRequest.requester_id == current_user.id,
        FriendRequest.status == "pending"
    ).all()

    return {
        "total_requests": len(requests),
        "requests": [
            {
                "request_id": request.id,
                "recipient_id": request.recipient_id,
                "full_name": db.query(User.full_name).filter(
                    User.id == request.recipient_id
                ).scalar(),
                "username": db.query(User.username).filter(
                    User.id == request.recipient_id
                ).scalar(),
                "status": request.status,
                "created_at": request.created_at
            }
            for request in requests
        ]
    }
# Accept a friend request and establish mutual friendship
@router.patch("/friend-requests/{request_id}/accept")
def accept_friend_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    friend_request = db.query(FriendRequest).filter(
        FriendRequest.id == request_id
    ).first()

    if not friend_request:
        raise HTTPException(
            status_code=404,
            detail="Friend request not found"
        )

    if friend_request.recipient_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to accept this request"
        )

    if friend_request.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="This friend request is no longer pending"
        )

    requester_id = friend_request.requester_id
    recipient_id = friend_request.recipient_id

    try:
        first_follow = db.query(Follow).filter(
            Follow.follower_id == requester_id,
            Follow.followed_id == recipient_id
        ).first()

        if not first_follow:
            db.add(Follow(
                follower_id=requester_id,
                followed_id=recipient_id
            ))

        second_follow = db.query(Follow).filter(
            Follow.follower_id == recipient_id,
            Follow.followed_id == requester_id
        ).first()

        if not second_follow:
            db.add(Follow(
                follower_id=recipient_id,
                followed_id=requester_id
            ))

        friend_request.status = "accepted"

        db.commit()
        db.refresh(friend_request)

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Friend request accepted successfully",
        "request_id": friend_request.id,
        "status": friend_request.status,
        "friendship": "mutual"
    }
# Reject a friend request
@router.patch("/friend-requests/{request_id}/reject")
def reject_friend_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    friend_request = db.query(FriendRequest).filter(
        FriendRequest.id == request_id
    ).first()

    if not friend_request:
        raise HTTPException(
            status_code=404,
            detail="Friend request not found"
        )

    # Only the recipient can reject the request
    if friend_request.recipient_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to reject this request"
        )

    if friend_request.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="This friend request is no longer pending"
        )

    friend_request.status = "rejected"

    db.commit()
    db.refresh(friend_request)

    return {
        "message": "Friend request rejected successfully",
        "request_id": friend_request.id,
        "status": friend_request.status
    }
# Cancel an outgoing friend request
@router.patch("/friend-requests/{request_id}/cancel")
def cancel_friend_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    friend_request = db.query(FriendRequest).filter(
        FriendRequest.id == request_id
    ).first()

    if not friend_request:
        raise HTTPException(
            status_code=404,
            detail="Friend request not found"
        )

    # Only the person who sent the request can cancel it
    if friend_request.requester_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to cancel this request"
        )

    if friend_request.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="This friend request is no longer pending"
        )

    friend_request.status = "cancelled"

    db.commit()
    db.refresh(friend_request)

    return {
        "message": "Friend request cancelled successfully",
        "request_id": friend_request.id,
        "status": friend_request.status
    }
# Get the current user's friends list
@router.get("/friends")
def get_friends(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find accepted friend requests involving the current user
    friendships = db.query(FriendRequest).filter(
        (
            (FriendRequest.requester_id == current_user.id) |
            (FriendRequest.recipient_id == current_user.id)
        ),
        FriendRequest.status == "accepted"
    ).all()

    # Collect the IDs of the user's friends
    friend_ids = set()

    for friendship in friendships:
        if friendship.requester_id == current_user.id:
            friend_ids.add(friendship.recipient_id)
        else:
            friend_ids.add(friendship.requester_id)

    # Retrieve friend profile information
    friends = db.query(User).filter(
        User.id.in_(friend_ids)
    ).all() if friend_ids else []

    return {
        "total_friends": len(friends),
        "friends": [
            {
                "id": friend.id,
                "full_name": friend.full_name,
                "username": friend.username,
                "profile_picture": friend.profile_picture
            }
            for friend in friends
        ]
    }
