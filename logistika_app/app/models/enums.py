import enum


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    DISPATCHER = "dispatcher"
    COURIER = "courier"
    CUSTOMER = "customer"


class CourierStatus(str, enum.Enum):
    PENDING_REVIEW = "pending_review"
    INTERVIEW_SCHEDULED = "interview_scheduled"
    APPROVED = "approved"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class CourierAvailability(str, enum.Enum):
    OFFLINE = "offline"
    ONLINE = "online"
    BUSY = "busy"


class OrderStatus(str, enum.Enum):
    DRAFT = "draft"
    PENDING_PAYMENT = "pending_payment"
    PENDING = "pending"
    ASSIGNED = "assigned"
    PICKED_UP = "picked_up"
    IN_PROGRESS = "in_progress"
    DELIVERED = "delivered"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    DISPUTED = "disputed"


class OrderEventType(str, enum.Enum):
    CREATED = "created"
    ASSIGNED = "assigned"
    PICKED_UP = "picked_up"
    IN_PROGRESS = "in_progress"
    DELIVERED = "delivered"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    DISPATCHER_NOTE = "dispatcher_note"
    CUSTOMER_DATA_FIX_REQUESTED = "customer_data_fix_requested"
    CUSTOMER_DATA_FIXED = "customer_data_fixed"
    LOCATION_UPDATE = "location_update"


class VerificationPurpose(str, enum.Enum):
    EMAIL_SIGNUP = "email_signup"
    PASSWORD_RESET = "password_reset"
    ORDER_UPDATE = "order_update"


class NotificationType(str, enum.Enum):
    ORDER_ASSIGNED = "order_assigned"
    ORDER_STATUS = "order_status"
    COURIER_ACTIVATION = "courier_activation"
    DISPATCHER_ALERT = "dispatcher_alert"
    GENERIC = "generic"
