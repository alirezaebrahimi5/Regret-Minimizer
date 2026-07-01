# Plan: Decision Accountability for Ambitious Professionals

**Date:** 2026-06-30  
**Board:** G1 (Accountability repositioning)

## Goal

Reposition Regret Minimizer from “decision simulator” to **decision accountability** — commit → check-in → prove the model helped. Lead with Decision Health and Review queue; career change as the primary wedge.

## Approach (Balanced)

| Pillar | Deliverable |
|--------|-------------|
| Messaging | Landing + dashboard hero: accountability loop, not Monte Carlo |
| Product focus | Accountability score, next-action CTA, overdue reviews prominent |
| Wedge | Career change template shortcut (`Stay vs. Leave`) |
| Moat v2 | Community outcomes API — ingest opt-in outcomes, return real aggregates |
| Retention | Auto-submit anonymized outcomes on sync when opted in |

## Tasks

- [x] Plan doc (this file)
- [x] `CommunityOutcome` model + `/community/outcomes` + `/community/insights`
- [x] Seed Career benchmark data for empty DB
- [x] `accountability.ts` + `AccountabilityHero` on dashboard
- [x] Landing hero + accountability loop section
- [x] Decision Health accountability narrative
- [x] NewDecision `?template=job-change` wedge
- [x] Onboarding tour → accountability-first copy
- [x] CommunityInsights → live API with fallback
- [x] Tests for community API

## Success metrics (90 days)

- Dashboard opens to accountability score + next action (not decision grid first)
- ≥30% of committed users log a 30-day outcome check-in
- Community opt-in rate ≥15% among users with outcomes
- Career template used in ≥40% of first decisions (wedge validation)

## Out of scope (later)

- Coach white-label portal
- PDF accountability reports
- Stripe webhook hardening (existing backlog)
