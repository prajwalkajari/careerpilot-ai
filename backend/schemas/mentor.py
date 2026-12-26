from pydantic import BaseModel, Field


class MentorMessage(BaseModel):
    message: str = Field(
        ...,
        min_length=1,
        max_length=5000,
        description="Message sent by the student to the AI Career Mentor"
    )