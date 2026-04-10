from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.database import get_db
from app.db.models import Conversation, User
from app.schemas.history import ConversationHistoryItem, MessageItem

router = APIRouter()


@router.get("", response_model=list[ConversationHistoryItem])
def get_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ConversationHistoryItem]:
    conversations = (
        db.query(Conversation)
        .filter(Conversation.user_id == current_user.id)
        .order_by(Conversation.created_at.desc())
        .limit(settings.max_history_messages)
        .all()
    )

    response: list[ConversationHistoryItem] = []
    for conversation in conversations:
        response.append(
            ConversationHistoryItem(
                id=conversation.id,
                title=conversation.title,
                created_at=conversation.created_at,
                messages=[MessageItem.model_validate(message) for message in conversation.messages],
            )
        )
    return response
