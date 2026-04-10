from datetime import datetime

from pydantic import BaseModel, ConfigDict


class MessageItem(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class ConversationHistoryItem(BaseModel):
    id: int
    title: str
    created_at: datetime
    messages: list[MessageItem]
    model_config = ConfigDict(from_attributes=True)
