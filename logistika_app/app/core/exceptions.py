from fastapi import HTTPException, status


class AppError(HTTPException):
    def __init__(self, detail: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(status_code=status_code, detail=detail)


class NotFoundError(AppError):
    def __init__(self, detail: str = "Topilmadi"):
        super().__init__(detail, status.HTTP_404_NOT_FOUND)


class UnauthorizedError(AppError):
    def __init__(self, detail: str = "Avtorizatsiya talab qilinadi"):
        super().__init__(detail, status.HTTP_401_UNAUTHORIZED)


class ForbiddenError(AppError):
    def __init__(self, detail: str = "Ruxsat yo'q"):
        super().__init__(detail, status.HTTP_403_FORBIDDEN)


class ConflictError(AppError):
    def __init__(self, detail: str = "Konflikt"):
        super().__init__(detail, status.HTTP_409_CONFLICT)


class ValidationError(AppError):
    def __init__(self, detail: str = "Ma'lumot xato"):
        super().__init__(detail, status.HTTP_422_UNPROCESSABLE_ENTITY)
