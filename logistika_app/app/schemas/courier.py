from typing import Optional

from pydantic import BaseModel, Field

from app.models.enums import CourierStatus


class CourierActivationRequest(BaseModel):
    decision: CourierStatus = Field(
        description="approved | rejected | suspended | interview_scheduled"
    )
    interview_notes: Optional[str] = Field(default=None, max_length=2000)
    interview_called: bool = False


class CourierLocationPing(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    speed_kmh: Optional[float] = Field(default=None, ge=0, le=400)
    heading: Optional[float] = Field(default=None, ge=0, le=360)
    accuracy_m: Optional[float] = Field(default=None, ge=0)
    order_id: Optional[int] = None


class CourierAvailabilityRequest(BaseModel):
    online: bool
