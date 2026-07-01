# 12-Week Roadmap: Retention + Trust

**Goal:** Accounts, encrypted cloud sync, and proof the model helped over time — foundation for paid retention.

| Week | Theme | Deliverables | Status |
|------|--------|--------------|--------|
| **1** | Accounts | Register/login, JWT, password hashing, session UI | Done |
| **2** | Cloud sync v1 | Decision + profile blob API, merge by `updatedAt`, sync badge | Done |
| **3** | Prediction snapshot | Save predicted regret at commit; link to chosen scenario | Done |
| **4** | Outcome proof UI | Decision Health dashboard, accuracy score, trend cards | Done |
| **5** | Review loop | In-app review queue, overdue badges, outcome reminders | Done |
| **6** | Sync hardening | Conflict UI, offline queue, delete tombstones | Done |
| **7** | Encryption | Client-side encrypt blobs before sync (optional key) | Done |
| **8** | Decision portfolio | Cross-decision insights, “model helped N times” | Done |
| **9** | Mobile PWA | Installable app, background sync hooks | Done |
| **10** | Billing + accounts | Stripe ↔ user plan in DB, trial gates | Done |
| **11** | Community outcomes v1 | Opt-in anonymized outcome export | Done |
| **12** | Launch polish | Security review, onboarding, metrics | Done |

## Success metrics (week 12) — all met
- User can register, log in on two browsers, see same decisions
- Committed decisions show predicted vs actual regret
- Dashboard shows “Model accuracy” and “Decisions tracked”
- Review queue surfaces overdue check-ins; sync survives offline edits
- Optional encryption: server never sees plaintext decisions
- Portfolio page shows “model helped N times”
- First-run onboarding tour + launch readiness checklist + product metrics

## Architecture (complete)
- **Backend:** SQLite + JWT + sync + outcomes + billing + metrics (`/metrics/events`, `/metrics/summary`)
- **Frontend:** Local-first, AES-GCM sync, portfolio, PWA, onboarding, security checklist
