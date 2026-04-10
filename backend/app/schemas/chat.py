from typing import Literal

from pydantic import BaseModel, Field


class MessageInput(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str = Field(..., min_length=1)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=12_000)
    conversation_id: int | None = None
    role_context: Literal["student", "developer", "general"] = "general"


class ChatResponse(BaseModel):
    conversation_id: int
    response: str
    suggestions: list[str]


class PromptSuggestionsResponse(BaseModel):
    suggestions: list[str]


class StructuredOutputRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=12_000)
    output_schema: dict
    role_context: Literal["student", "developer", "general"] = "general"


class StructuredOutputResponse(BaseModel):
    result: dict
    role_context: str


class UploadSummaryResponse(BaseModel):
    filename: str
    summary: str
    suggestions: list[str]


RoleContext = Literal["student", "developer", "general"]
