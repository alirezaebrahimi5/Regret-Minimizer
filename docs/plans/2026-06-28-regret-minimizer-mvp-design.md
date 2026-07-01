# Regret Minimizer — MVP Feature Plan

**Date:** 2026-06-28  
**Source:** `descroption.md` + brainstorming (Conservative / Balanced / Ambitious)

## Brainstorm Summary

| Approach | Scope | Trade-off |
|----------|-------|-----------|
| Conservative | Templates + regret score + journal only | Fastest launch, weak differentiation |
| **Balanced (chosen)** | MVP spec + wizard, timeline, insights, mitigations, mood, export, shadcn UI | Matches 6–10 week MVP, production-ready UX |
| Ambitious | AI import, PWA, E2E encryption, community backend | Too large for current sprint |

## MVP Features — This Sprint

### P0 — UI foundation (shadcn)
- [x] Radix + shadcn component library with Regret Minimizer theme (navy / teal / stone)
- [x] Shared shell: header, badges, progress, cards, tabs

### P1 — Decision flow (spec §2.1, §3)
- [x] Multi-step creation wizard (category → template → confirm)
- [x] Workspace sidebar: scenario list + completion progress
- [x] Tabs: Overview, Analysis, Timeline, Insights, Mitigations, Journal, Community

### P2 — Logic & insights (spec §2.2–2.3)
- [x] Scenario limit validation (2–6)
- [x] Decision completeness score
- [x] Timeline projection (1y / 5y / 10y)
- [x] Auto-generated mitigations from sensitivity
- [x] Regret-minimized path rationale
- [x] Future-self reflection prompts

### P3 — Journal & privacy (spec §2.5, §2.7)
- [x] Mood check-ins (1–5 + note)
- [x] Export decision JSON (GDPR-style local export)
- [x] Import / full backup (Settings page)
- [x] Outcome tracking (actual vs simulated after commit)
- [x] Reflection prompt library in journal
- [x] Route protection + honest local-first login copy

### Implemented in daily-use sprint (2026-06-28)
- [x] Commit decision flow + reopen
- [x] Decision lifecycle (draft → active → decided → archived)
- [x] Review date reminders on dashboard
- [x] Search + status filters on dashboard
- [x] Duplicate decision
- [x] Unified simulation (single API call per workspace)
- [x] Flush-safe auto-save on leave
- [x] 7 templates (Family, Health, FIRE added)
- [x] Scenario notes field
- [x] Mobile scenario sidebar
- [x] URL-persisted workspace tabs (?tab=)
- [x] API online/offline badge

### Deferred (post-MVP)
- AI-assisted import, PWA, E2E encryption, real community API, PDF reports, collaboration

## Design Tokens

- **Primary:** teal-600 on stone-50 background
- **Headings:** Inter (sans); journal/reflection: Lora (serif)
- **Components:** shadcn/ui (Radix primitives)

## Architecture

```
frontend/src/
  components/ui/     # shadcn primitives
  components/        # domain components
  lib/               # storage, simulation, insights, export, timeline
  pages/             # routes
```

Data remains **local-first** in localStorage; simulation API optional for Monte Carlo.
