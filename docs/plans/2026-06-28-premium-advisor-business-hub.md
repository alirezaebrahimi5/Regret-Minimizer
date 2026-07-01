# Plan: Premium Advisor + Business Strategy Hub

**Date:** 2026-06-28  
**Board:** M2, M3

## Approach (Balanced)
Local-first storage + backend LLM agent with offline fallback. Premium unlocks chat; Business unlocks Strategy Hub.

## Tasks
- [x] Advisor API (`POST /api/v1/advisor/chat`) with structured actions
- [x] User profile, memory, chat history (localStorage)
- [x] Advisor chat UI with decision auto-create
- [x] Strategy Hub: prioritization matrix, initiatives, portfolio trade-offs
- [x] Settings: plan tier, memory editor, business profile
- [x] Dashboard nav to Advisor + Strategy

## Agent actions
| Action | Effect |
|--------|--------|
| `create_decision` | Save draft decision from agent payload |
| `add_memory` | Append user memory fact |
| `create_initiative` | Add business initiative |
| `link_decision` | Link initiative ↔ decision |
