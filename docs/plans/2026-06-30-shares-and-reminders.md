# Plan: Server Shares + Email Review Reminders

**Date:** 2026-06-30  
**Board:** G2

## Goal

Close the two biggest accountability gaps:
1. **Share links that work cross-device** for coaches/partners
2. **Email nudges** when reviews or outcome check-ins are due

## Tasks

- [x] `ShareLink` model + CRUD API + public read endpoint
- [x] Frontend share flow uses API when signed in; SharedView fetches server
- [x] `ReminderLog` + due-item logic (mirrors review queue)
- [x] SMTP email service (logs in DEV_MODE)
- [x] `POST /reminders/process` on dashboard sync
- [x] Settings toggle for email reminders (server-persisted)
- [x] Tests

## API

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/v1/shares` | Yes | Create share link |
| GET | `/api/v1/shares` | Yes | List user's links |
| GET | `/api/v1/shares/{token}` | No | Public read-only view |
| DELETE | `/api/v1/shares/{token}` | Yes | Revoke |
| POST | `/api/v1/reminders/process` | Yes | Send due reminder emails |
| PATCH | `/api/v1/auth/preferences` | Yes | Email reminder opt-in |
