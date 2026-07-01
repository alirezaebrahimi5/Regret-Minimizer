from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.schemas.advisor import AdvisorChatRequest, AdvisorChatResponse
from app.services.advisor_agent import run_advisor_chat, stream_advisor_chat

router = APIRouter(prefix="/advisor", tags=["advisor"])


@router.post("/chat", response_model=AdvisorChatResponse)
async def advisor_chat(body: AdvisorChatRequest) -> AdvisorChatResponse:
    return await run_advisor_chat(body)


@router.post("/chat/stream")
async def advisor_chat_stream(body: AdvisorChatRequest) -> StreamingResponse:
    return StreamingResponse(
        stream_advisor_chat(body),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
