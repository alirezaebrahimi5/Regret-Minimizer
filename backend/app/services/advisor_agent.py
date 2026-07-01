"""Decision advisor agent — LLM when configured, structured local fallback otherwise."""

from __future__ import annotations

import json
import logging
import re
import uuid
from typing import Any

import httpx

from app.config import settings
from app.schemas.advisor import (
    AdvisorActionOut,
    AdvisorChatRequest,
    AdvisorChatResponse,
    DecisionSummaryIn,
)

logger = logging.getLogger(__name__)

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "Career": ["job", "career", "promotion", "employer", "role", "salary", "resign", "hire"],
    "Finance": ["money", "invest", "buy", "rent", "mortgage", "debt", "savings", "budget", "fire"],
    "Relocation": ["move", "relocate", "city", "country", "immigration", "remote"],
    "Family": ["family", "marriage", "kids", "children", "partner", "spouse", "parent"],
    "Health": ["health", "wellness", "therapy", "burnout", "stress", "fitness"],
    "Business": ["business", "startup", "strategy", "market", "product", "revenue", "team", "okr"],
    "Other": [],
}

DEFAULT_CRITERIA: dict[str, list[dict[str, Any]]] = {
    "Career": [
        {"name": "Financial Upside", "weight": 4},
        {"name": "Work-Life Balance", "weight": 5},
        {"name": "Long-term Growth", "weight": 4},
    ],
    "Finance": [
        {"name": "Net Worth Growth", "weight": 5},
        {"name": "Risk Level", "weight": 4},
        {"name": "Lifestyle Flexibility", "weight": 3},
    ],
    "Business": [
        {"name": "Revenue Impact", "weight": 5},
        {"name": "Strategic Alignment", "weight": 5},
        {"name": "Execution Risk", "weight": 4},
        {"name": "Time to Value", "weight": 3},
    ],
}

SYSTEM_PROMPT = """You are Regret Minimizer Advisor — an empathetic decision intelligence coach.
Help users clarify high-stakes decisions, minimize long-term regret, and (for business users) prioritize strategy.

You receive: user message, memory facts, decision history, optional business profile.
Respond with JSON only:
{
  "reply": "warm, concise coaching message (markdown ok)",
  "actions": [
    {"type": "create_decision|add_memory|create_initiative|link_decision", "label": "short button label", "payload": {...}}
  ],
  "suggested_followups": ["question 1", "question 2"]
}

Action payloads:
- create_decision: {title, context, category, criteria:[{name,weight}], scenarios:[{name, scores:number[]}]}
- add_memory: {fact, category?}
- create_initiative: {title, description, impact:1-10, effort:1-10, priority:"now|next|later"}
- link_decision: {decision_id, initiative_title?}
- create_decision_with_initiative: {title, context, category, criteria, scenarios, initiative:{title, description, impact, effort, priority}}

Rules:
- Prefer 2-4 scenarios and 3-5 weighted criteria when creating decisions
- Reference user's past decisions and memory when relevant
- For business users, suggest initiatives and trade-offs
- Never be clinical; be reflective and actionable
- If user asks to remember something, emit add_memory action
"""


def _detect_category(text: str) -> str:
    lower = text.lower()
    best = "Other"
    best_score = 0
    for category, keywords in CATEGORY_KEYWORDS.items():
        score = sum(1 for kw in keywords if kw in lower)
        if score > best_score:
            best_score = score
            best = category
    return best


def _extract_memory_fact(message: str) -> str | None:
    patterns = [
        r"remember(?:\s+that|\s+)?(?:i\s+)?(.+)",
        r"keep in mind(?:\s+that|\s+)?(.+)",
        r"my preference is\s+(.+)",
        r"i (?:always|usually|prefer to)\s+(.+)",
    ]
    lower = message.lower().strip()
    for pat in patterns:
        m = re.search(pat, lower, re.I)
        if m:
            return m.group(1).strip().rstrip(".")
    return None


def _extract_title(message: str) -> str:
    cleaned = re.sub(r"^(help me|i need to|should i|can you|please)\s+", "", message.strip(), flags=re.I)
    cleaned = cleaned.rstrip("?.!")
    if len(cleaned) > 80:
        cleaned = cleaned[:77] + "…"
    return cleaned[:1].upper() + cleaned[1:] if cleaned else "New Decision"


def _guess_scenario_names(message: str, category: str) -> list[str]:
    lower = message.lower()
    if " vs " in lower or " versus " in lower:
        parts = re.split(r"\s+vs\.?\s+|\s+versus\s+", message, flags=re.I)
        names = [p.strip().rstrip("?.") for p in parts if p.strip()]
        if len(names) >= 2:
            return names[:4]
    if category == "Career":
        return ["Stay in current path", "Take new opportunity", "Pause and reassess"]
    if category == "Business":
        return ["Full commitment", "Pilot / test", "Defer / status quo"]
    if category == "Finance":
        return ["Conservative path", "Balanced approach", "Aggressive option"]
    return ["Option A", "Option B", "Option C"]


def _build_decision_action(message: str, category: str) -> AdvisorActionOut:
    criteria_defs = DEFAULT_CRITERIA.get(category) or DEFAULT_CRITERIA["Career"]
    scenario_names = _guess_scenario_names(message, category)
    n = len(criteria_defs)
    scenarios = []
    base_scores = [[7, 5, 6], [5, 8, 7], [6, 6, 5], [4, 9, 4]]
    for i, name in enumerate(scenario_names):
        scores = base_scores[i % len(base_scores)][:n]
        while len(scores) < n:
            scores.append(5)
        scenarios.append({"name": name, "scores": scores})

    return AdvisorActionOut(
        type="create_decision",
        label="Create decision workspace",
        payload={
            "title": _extract_title(message),
            "context": message.strip(),
            "category": category,
            "criteria": criteria_defs,
            "scenarios": scenarios,
        },
    )


def _history_context(decisions: list[DecisionSummaryIn]) -> str:
    if not decisions:
        return "No saved decisions yet."
    lines = []
    for d in decisions[:8]:
        regret = f", regret {d.regret_score}" if d.regret_score is not None else ""
        lines.append(f"- [{d.status}] {d.title} ({d.category}{regret})")
    return "\n".join(lines)


def _local_advisor(req: AdvisorChatRequest) -> AdvisorChatResponse:
    message = req.message.strip()
    lower = message.lower()
    actions: list[AdvisorActionOut] = []
    followups: list[str] = []

    memory_fact = _extract_memory_fact(message)
    if memory_fact:
        actions.append(
            AdvisorActionOut(
                type="add_memory",
                label="Save to memory",
                payload={"fact": memory_fact, "category": "preference"},
            ),
        )
        reply = (
            f"I'll remember that: **{memory_fact}**. "
            "I'll use this when tailoring criteria weights and scenario suggestions."
        )
        followups = ["What decision should we work on next?", "Review my active decisions"]
        return AdvisorChatResponse(reply=reply, actions=actions, suggested_followups=followups, source="local")

    if any(w in lower for w in ["history", "past decisions", "my decisions", "what did i"]):
        ctx = _history_context(req.decision_summaries)
        reply = (
            "Here's what I see in your decision history:\n\n"
            f"{ctx}\n\n"
            "Tell me which one to refine, or describe a new crossroads."
        )
        followups = ["Help me prioritize these", "Create a new decision from our chat"]
        return AdvisorChatResponse(reply=reply, actions=actions, suggested_followups=followups, source="local")

    if req.plan == "business" and any(
        w in lower for w in ["priorit", "strategy", "initiative", "roadmap", "okr", "portfolio", "trade-off"]
    ):
        actions.append(
            AdvisorActionOut(
                type="create_initiative",
                label="Add strategic initiative",
                payload={
                    "title": _extract_title(message),
                    "description": message.strip(),
                    "impact": 8,
                    "effort": 5,
                    "priority": "next",
                },
            ),
        )
        reply = (
            "For business strategy, I recommend mapping initiatives on **impact vs effort**, "
            "then linking each to a decision workspace for regret scoring.\n\n"
            "I've drafted an initiative you can add to your Strategy Hub — adjust impact/effort there, "
            "then connect it to a full scenario analysis."
        )
        followups = [
            "Show trade-offs between my top initiatives",
            "Create a decision for the highest-impact item",
        ]
        return AdvisorChatResponse(reply=reply, actions=actions, suggested_followups=followups, source="local")

    if any(
        w in lower
        for w in [
            "decide",
            "decision",
            "should i",
            "choose",
            "compare",
            "option",
            "help me",
            "stuck",
            "what if",
        ]
    ):
        category = _detect_category(message)
        action = _build_decision_action(message, category)
        if req.plan == "business":
            actions.append(
                AdvisorActionOut(
                    type="create_decision_with_initiative",
                    label="Create decision + initiative",
                    payload={
                        **action.payload,
                        "initiative": {
                            "title": action.payload["title"],
                            "description": message.strip(),
                            "impact": 8,
                            "effort": 5,
                            "priority": "next",
                        },
                    },
                ),
            )
        else:
            actions.append(action)
        memory_hint = ""
        if req.user_memory:
            memory_hint = f"\n\nI'm factoring in what I know: {req.user_memory[0]}"
        reply = (
            f"I hear a **{category.lower()}** crossroads.{memory_hint}\n\n"
            f"I've structured **{action.payload['title']}** with weighted criteria and "
            f"{len(action.payload['scenarios'])} scenarios — scores are starting points; "
            "you'll refine them in Setup.\n\n"
            "Tap **Create decision workspace** to open it, or tell me what to adjust first."
        )
        if req.plan == "business":
            reply = reply.replace(
                "Tap **Create decision workspace**",
                "Tap **Create decision + initiative**",
            )
        followups = [
            "Weight financial factors higher",
            "Add a fourth scenario",
            "What would minimize regret here?",
        ]
        return AdvisorChatResponse(reply=reply, actions=actions, suggested_followups=followups, source="local")

    reply = (
        "I'm here to help you think clearly about high-stakes choices — career, money, "
        "relocation, family, or business strategy.\n\n"
        "Describe the decision you're facing, ask about your history, or say "
        '"remember that I…" so I can personalize future advice.'
    )
    if req.decision_summaries:
        active = [d for d in req.decision_summaries if d.status in ("active", "draft")]
        if active:
            reply += f"\n\nYou have **{len(active)}** active decision(s) — want to continue one?"
    followups = ["Help me decide about…", "Show my decision history", "Remember that I value…"]
    return AdvisorChatResponse(reply=reply, actions=actions, suggested_followups=followups, source="local")


def _build_user_prompt(req: AdvisorChatRequest) -> str:
    parts = [
        f"User plan: {req.plan}",
        f"Display name: {req.display_name or 'User'}",
        f"Risk tolerance: {req.risk_tolerance or 'unknown'}",
    ]
    if req.user_memory:
        parts.append("Memory:\n" + "\n".join(f"- {m}" for m in req.user_memory[:20]))
    if req.business_profile and req.business_profile.organization_name:
        bp = req.business_profile
        parts.append(
            f"Business: {bp.organization_name}, industry={bp.industry}, "
            f"team={bp.team_size}, themes={', '.join(bp.strategic_themes)}"
        )
    parts.append("Decision history:\n" + _history_context(req.decision_summaries))
    if req.history:
        hist = "\n".join(f"{m.role}: {m.content}" for m in req.history[-settings.advisor_max_history :])
        parts.append(f"Recent chat:\n{hist}")
    parts.append(f"User message: {req.message}")
    return "\n\n".join(parts)


async def _llm_advisor(req: AdvisorChatRequest) -> AdvisorChatResponse | None:
    if settings.dev_mode:
        logger.debug("DEV_MODE: skipping OpenAI advisor call")
        return None

    if not settings.openai_api_key:
        return None

    payload = {
        "model": settings.llm_model,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": _build_user_prompt(req)},
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.6,
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                f"{settings.openai_base_url.rstrip('/')}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            response.raise_for_status()
            content = response.json()["choices"][0]["message"]["content"]
            data = json.loads(content)
            actions = [AdvisorActionOut.model_validate(a) for a in data.get("actions", [])]
            return AdvisorChatResponse(
                reply=data.get("reply", "I'm here to help."),
                actions=actions,
                suggested_followups=data.get("suggested_followups", [])[:4],
                source="llm",
            )
    except Exception:
        logger.exception("LLM advisor call failed")
        return None


async def run_advisor_chat(req: AdvisorChatRequest) -> AdvisorChatResponse:
    if req.plan == "free":
        return AdvisorChatResponse(
            reply="Upgrade to **Premium** to chat with your decision advisor, save memory, and auto-create workspaces.",
            suggested_followups=["What does Premium include?"],
            source="local",
        )

    if settings.dev_mode:
        result = _local_advisor(req)
        return result.model_copy(update={"source": "mock"})

    llm_result = await _llm_advisor(req)
    if llm_result:
        return llm_result
    return _local_advisor(req)


def _chunk_text(text: str, size: int = 24) -> list[str]:
    return [text[i : i + size] for i in range(0, len(text), size)]


async def stream_advisor_chat(req: AdvisorChatRequest):
    """Async generator yielding SSE lines: token chunks then done payload."""
    result = await run_advisor_chat(req)
    for chunk in _chunk_text(result.reply, 18):
        payload = {"type": "token", "content": chunk}
        yield f"data: {json.dumps(payload)}\n\n"

    done = {
        "type": "done",
        "actions": [a.model_dump() for a in result.actions],
        "suggested_followups": result.suggested_followups,
        "source": result.source,
    }
    yield f"data: {json.dumps(done)}\n\n"
