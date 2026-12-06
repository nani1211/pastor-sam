# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pastor Sam alone — one pastor using his own personal ministry desk on phone first, then desktop. Not church staff, not a congregation, not a shared team workspace.

## Product Purpose

Help Pastor Sam see who needs care, what’s due, what he’s preaching, and keep private notes for pastoral work across a day and week. Success means he can open it on his phone in the morning and act without digging through other tools.

## Positioning

A personal desk for one pastor — not a church website, not a CMS, not congregational analytics or a shared church database.

## Operating Context

Mobile-first web app used alone: Today / morning brief, sermon prep, pastoral care, week calendar, prayer & reading, tasks, settings. Cloud sync of his own desk when signed in; local cache on device. Digests, personal rhythm metrics, optional webhooks and AI helpers stay secondary to the desk.

## Capabilities and Constraints

- Personal data only (care notes, sermons, prayers, tasks) tied to his signed-in desk
- Must stay mobile-first
- Must not become a church-wide product, public site, or multi-pastor admin tool
- Optional helpers (email draft of morning brief, outbound webhooks, AI outline/care summary) never auto-take over writing

## Brand Commitments

Product name: Pastor Sam. Voice: warm, human, pastoral — not corporate SaaS or “AI church software.”

## Evidence on Hand

Runnable Next.js app under `pastor-sam/` with sample week data, walkthrough media under the agent store, and shipped slices for auth/sync, digests, personal metrics, and optional webhooks/AI.

## Product Principles

1. Personal desk first — every feature serves one pastor alone.
2. Mobile morning clarity over feature sprawl.
3. Human pastoral tone; never CMS or analytics theater.
4. Optional automation stays opt-in and secondary.
5. Do not invent church-wide or multi-user scope.

## Accessibility & Inclusion

Mobile-first; usable one-handed on a phone. No separate product-specific accessibility standard was confirmed beyond that.
