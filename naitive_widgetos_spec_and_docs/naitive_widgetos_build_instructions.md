# NAITIVE WidgetOS Build Instructions

## Purpose
This document gives direct implementation instructions for autonomous execution of NAITIVE WidgetOS build layer 2.

## Source of Truth
Use these artifacts together:
- `naitive_widget_platform_prd.docx`
- `naitive_widget_platform_backlog.xlsx`
- `naitive_widget_platform_build_brief.json`
- `naitive_widgetos_architecture_pack.json`
- `naitive_widgetos_milestone1_plan.xlsx`

## Repo Structure
- `apps/web` — Main product app with builder, library, analytics, workspace shell, and hosted widget pages.
- `apps/docs` — Internal product docs and architecture site if needed.
- `packages/ui` — Shared UI components, theme tokens, form primitives, charts, cards, and shell elements.
- `packages/widget-runtime` — Embeddable widget runtime and rendering engine.
- `packages/widget-schema` — Shared types, Zod schemas, and config contracts for widget specs and outputs.
- `packages/ai` — Prompt orchestration, structured generation helpers, evaluators, and model routing.
- `packages/branding` — Brand extraction, theme normalization, logo helpers, and accessibility-safe token mapping.
- `packages/analytics` — Event capture helpers, funnel metrics, and reporting query utilities.
- `packages/database` — Prisma schema, migrations, seed data, and DB client wrapper.
- `packages/integrations` — Email, webhooks, CRM payload builders, and future third-party connectors.
- `packages/config` — ESLint, TypeScript, Tailwind, and shared environment configuration.
- `scripts` — Seeding, one-off migrations, codegen, evaluation runs, and dev utilities.
- `docs/source-of-truth` — Versioned PRDs, architecture packs, JSON build briefs, and milestone plans.

## Core Build Rules
- Treat the PRD, architecture pack JSON, and milestone workbook as the authoritative build contract.
- Implement Milestone 1 fully before starting builder AI flows.
- Do not invent extra systems outside the documented module boundaries unless required to satisfy an acceptance criterion.
- Prefer thin vertical slices that are demoable end to end.
- Use strongly typed schemas for every request, response, widget config, and persisted JSON field.
- Every route and service must fail clearly with typed errors and user-safe messages.
- Every persisted entity should have create, list, get, and update paths defined before dependent flows are built.
- Instrument events from the start so later optimization layers have usable data.
- Keep the default visual direction dark, minimal, and premium; avoid ornamental styling.
- After each completed task, update milestone notes with status, files touched, and follow-on risks.

## Milestone 1 Ordered Plan
1. Initialize monorepo and workspace packages
   - Output: apps/web, packages/ui, packages/widget-schema, packages/database, packages/config, scripts
2. Install core dependencies and shared tooling
   - Output: Next.js, Tailwind, shadcn/ui, Prisma, Zod, ESLint, Prettier, Vitest
3. Create environment configuration system
   - Output: .env.example, runtime env validator, deployment variable checklist
4. Implement auth scaffold and protected app shell
   - Output: login flow, app layout, workspace gate
5. Create Prisma schema and initial migration
   - Output: all core tables for users, workspaces, brands, projects, specs, published assets, leads, events
6. Generate Prisma client and seed script
   - Output: seeded demo workspace, demo project, demo brand
7. Build design token system and dark-mode theme
   - Output: global tokens, typography scale, shell cards, buttons, form inputs
8. Build workspace dashboard shell
   - Output: left nav, project list, header command bar, empty states
9. Create project creation flow
   - Output: new project modal/page tied to workspace and default status
10. Implement event ingestion endpoint
   - Output: POST /api/events, DB persistence, typed event helpers
11. Add local analytics query helpers
   - Output: basic counts for views, starts, and submits
12. Write smoke tests and Playwright app-shell tests
   - Output: working CI gate for milestone 1
13. Document milestone outputs and known gaps
   - Output: milestone completion note in docs/source-of-truth

## Initial API Endpoints
- `POST /api/builder/interpret`
- `POST /api/builder/concepts`
- `POST /api/specs`
- `POST /api/generate/preview`
- `POST /api/publish`
- `POST /api/brand/import`
- `POST /api/leads/capture`
- `POST /api/events`
- `GET /api/analytics/projects/:projectId`
- `POST /api/research/opportunities`

## Initial Definition of Done
- Protected app shell works
- Core schema is migrated
- Demo workspace loads
- Event ingestion works
- Milestone 1 smoke tests pass
