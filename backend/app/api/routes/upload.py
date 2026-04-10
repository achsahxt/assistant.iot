from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.security import limiter
from app.db.database import get_db
from app.db.models import UploadSummary, User
from app.schemas.chat import RoleContext, UploadSummaryResponse
from app.services.ai_service import ai_service
from app.services.file_service import extract_text_from_upload

router = APIRouter()


@router.post("", response_model=UploadSummaryResponse)
@limiter.limit(settings.rate_limit_upload)
async def summarize_upload(
    request: Request,
    file: UploadFile = File(...),
    role_context: RoleContext = "general",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UploadSummaryResponse:
    _ = request
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    try:
        text = await extract_text_from_upload(file)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if not text.strip():
        raise HTTPException(status_code=400, detail="Uploaded file has no readable content")

    summary_prompt = (
        "Summarize the following content in concise bullet points and include key action items:\n\n"
        f"{text[:12000]}"
    )
    summary_text, _ = await ai_service.generate_completion(
        history=[],
        user_prompt=summary_prompt,
        role=role_context,
    )
    suggestions = ai_service.suggest_prompts(file.filename, role=role_context)

    db.add(
        UploadSummary(
            user_id=user.id,
            file_name=file.filename,
            summary=summary_text,
        )
    )
    db.commit()

    return UploadSummaryResponse(filename=file.filename, summary=summary_text, suggestions=suggestions)
