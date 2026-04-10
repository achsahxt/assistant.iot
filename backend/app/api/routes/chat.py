import json
import logging
from typing import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.security import limiter
from app.db.database import get_db
from app.db.models import Conversation, Message, User
from app.schemas.chat import (
    ChatRequest,
    ChatResponse,
    MessageInput,
    PromptSuggestionsResponse,
    StructuredOutputRequest,
    StructuredOutputResponse,
)
from app.schemas.history import ConversationHistoryItem, MessageItem
from app.services.ai_service import ai_service

logger = logging.getLogger(__name__)
router = APIRouter()


def _ensure_conversation(
    db: Session,
    user_id: int,
    conversation_id: int | None,
    title_seed: str,
) -> Conversation:
    if conversation_id is not None:
        conversation = (
            db.query(Conversation)
            .filter(Conversation.id == conversation_id, Conversation.user_id == user_id)
            .first()
        )
        if conversation is not None:
            return conversation
    conversation = Conversation(user_id=user_id, title=title_seed[:80] or "New Chat")
    db.add(conversation)
    db.flush()
    return conversation


def _conversation_history(conversation: Conversation) -> list[MessageInput]:
    return [MessageInput(role=m.role, content=m.content) for m in conversation.messages]


@router.post("", response_model=ChatResponse)
@limiter.limit(settings.rate_limit_chat)
async def chat(
    payload: ChatRequest,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ChatResponse:
    conversation = _ensure_conversation(
        db=db,
        user_id=user.id,
        conversation_id=payload.conversation_id,
        title_seed=payload.message,
    )

    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=payload.message,
        metadata_json={"role_context": payload.role_context},
    )
    db.add(user_message)
    db.flush()

    history = _conversation_history(conversation)
    completion_text, suggestions = await ai_service.generate_completion(
        history=history,
        user_prompt=payload.message,
        role=payload.role_context,
    )

    assistant_message = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=completion_text,
        metadata_json={"source": "openai", "suggestions": suggestions},
    )
    db.add(assistant_message)
    db.commit()
    db.refresh(conversation)

    return ChatResponse(
        conversation_id=conversation.id,
        response=assistant_message.content,
        suggestions=suggestions,
    )


@router.post("/stream")
@limiter.limit(settings.rate_limit_chat)
async def chat_stream(
    payload: ChatRequest,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    conversation = _ensure_conversation(
        db=db,
        user_id=user.id,
        conversation_id=payload.conversation_id,
        title_seed=payload.message,
    )

    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=payload.message,
        metadata_json={"role_context": payload.role_context},
    )
    db.add(user_message)
    db.flush()

    history = _conversation_history(conversation)

    async def event_stream() -> AsyncGenerator[str, None]:
        chunks: list[str] = []
        try:
            yield f"data: {json.dumps({'conversation_id': conversation.id})}\n\n"
            async for chunk in ai_service.stream_completion(
                history=history, user_prompt=payload.message, role=payload.role_context
            ):
                if await request.is_disconnected():
                    logger.info("Client disconnected from stream")
                    break
                chunks.append(chunk)
                yield f"data: {json.dumps({'delta': chunk})}\n\n"

            final_text = "".join(chunks).strip()
            if final_text:
                assistant_message = Message(
                    conversation_id=conversation.id,
                    role="assistant",
                    content=final_text,
                    metadata_json={"source": "openai", "streaming": True},
                )
                db.add(assistant_message)
                db.commit()
            else:
                db.rollback()
            yield "data: [DONE]\n\n"
        except Exception as exc:
            logger.exception("Streaming chat failed")
            db.rollback()
            raise HTTPException(status_code=500, detail=f"Streaming failed: {exc}") from exc

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.get("/{conversation_id}", response_model=ConversationHistoryItem)
async def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ConversationHistoryItem:
    conversation = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == user.id)
        .first()
    )
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    return ConversationHistoryItem(
        id=conversation.id,
        title=conversation.title,
        created_at=conversation.created_at,
        messages=[
            MessageItem(
                id=message.id,
                role=message.role,
                content=message.content,
                created_at=message.created_at,
            )
            for message in conversation.messages
        ],
    )


@router.post("/suggestions", response_model=PromptSuggestionsResponse)
@limiter.limit(settings.rate_limit_chat)
async def prompt_suggestions(
    payload: ChatRequest,
    request: Request,
    user: User = Depends(get_current_user),
) -> PromptSuggestionsResponse:
    _ = request
    _ = user
    suggestions = ai_service.suggest_prompts(topic=payload.message, role=payload.role_context)
    return PromptSuggestionsResponse(suggestions=suggestions)


@router.post("/structured", response_model=StructuredOutputResponse)
@limiter.limit(settings.rate_limit_chat)
async def structured_output(
    payload: StructuredOutputRequest,
    request: Request,
    user: User = Depends(get_current_user),
) -> StructuredOutputResponse:
    _ = request
    _ = user
    result = await ai_service.structured_output(
        prompt=payload.prompt, output_schema=payload.output_schema, role=payload.role_context
    )
    return StructuredOutputResponse(result=result, role_context=payload.role_context)
