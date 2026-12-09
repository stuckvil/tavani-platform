from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models import EarlyAccess
from app.schemas.early_access import EarlyAccessCreate


router = APIRouter(prefix="/early-access", tags=["Early Access"])


# Provide a database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Register someone for TAVANI early access
@router.post("/register")
def register_early_access(
    signup: EarlyAccessCreate,
    db: Session = Depends(get_db)
):
    email = signup.email.strip().lower()

    # Prevent duplicate email registrations
    existing_signup = (
        db.query(EarlyAccess)
        .filter(EarlyAccess.email == email)
        .first()
    )

    if existing_signup:
        raise HTTPException(
            status_code=409,
            detail="This email is already on the TAVANI early-access list."
        )

    new_signup = EarlyAccess(
        full_name=signup.full_name.strip(),
        email=email,
        marketing_consent=signup.marketing_consent
    )

    db.add(new_signup)
    db.commit()
    db.refresh(new_signup)

    return {
        "message": "You're on the TAVANI early-access list!",
        "id": new_signup.id
    }
