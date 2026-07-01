# Plan: Free Tier Limits + Stripe Webhook Verification

**Date:** 2026-06-30  
**Board:** G3

## Goal

- Enforce **3 decision workspaces** on Free (frontend + sync API)
- **Verify Stripe webhook signatures** in production; attach `user_id` + `plan` to checkout metadata

## Tasks

- [x] Default new users to `free` plan
- [x] `plan_limits` service + sync push validation
- [x] `GET /billing/limits` + frontend gating
- [x] Stripe signature verification + checkout metadata
- [x] Tests
