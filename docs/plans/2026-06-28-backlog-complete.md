# Plan: Complete Backlog (M4)

**Date:** 2026-06-28

## Scope — implement all backlog items

| # | Feature | Approach |
|---|---------|----------|
| 1 | Streaming advisor | SSE `/advisor/chat/stream` + frontend incremental render |
| 2 | Decision + initiative link | `create_decision_with_initiative` action; one-click in Advisor |
| 3 | Team collaboration | Local team workspace, share read-only links, `/team` + `/share/:token` |
| 4 | PDF reports | Print-optimized report pages + export from Strategy Hub & Workspace |
| 5 | Stripe billing | Checkout session API (demo + live), webhook, Settings upgrade flow |
| 6 | Landing pricing | 3-tier cards (Free / Premium / Business) with feature matrix |

## Execution order
Backend billing + streaming → frontend advisor/team/reports/billing → landing → tests
