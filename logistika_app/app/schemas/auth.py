from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.models.enums import UserRole


class CustomerRegisterRequest(BaseModel):
    email: EmailStr
    first_name: str = Field(min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    password: str = Field(min_length=6, max_length=128)


class CourierRegisterRequest(BaseModel):
    email: EmailStr
    first_name: str = Field(min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    phone_number: str = Field(min_length=6, max_length=20)
    password: str = Field(min_length=6, max_length=128)
    licence_number: str = Field(min_length=3, max_length=50)
    licence_photo_url: str = Field(min_length=3, max_length=500)
    vehicle_type: str = Field(min_length=2, max_length=50)
    vehicle_plate: str = Field(min_length=2, max_length=20)
    vehicle_capacity_kg: Optional[float] = Field(default=None, gt=0)


class EmailVerifyRequest(BaseModel):
    email: EmailStr
    code: str = Field(min_length=4, max_length=8)


class ResendCodeRequest(BaseModel):
    email: EmailStr


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    code: str = Field(min_length=4, max_length=8)
    new_password: str = Field(min_length=6, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    user_id: int
    is_email_verified: bool


class RegistrationResponse(BaseModel):
    message: str
    email: EmailStr
    requires_email_verification: bool
    requires_dispatcher_approval: bool
