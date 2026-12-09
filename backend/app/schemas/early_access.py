from pydantic import BaseModel, EmailStr, Field


# Information required to join the TAVANI early-access list
class EarlyAccessCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    marketing_consent: bool = False
