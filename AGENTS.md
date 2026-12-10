# AGENTS.md — Family Habit (Dadal)

Every AI agent (Claude Code, Codex, Orca workers) reads this file first.
Product: family habit tracker — habits, XP, streaks, quests, rewards, pet companion, AI coach.
Stack: `backend/` NestJS 11 + Prisma 7 + PostgreSQL (Render) · `mobile/` Expo SDK 58 + React Native + expo-router.
Docs map: [`docs/INDEX.md`](docs/INDEX.md). Product spec: `family_habit_spec.tex` (v1.2).

## Agent team

| # | Agent | Tool | Owns | Reference docs |
|---|---|---|---|---|
| 01 | **FH-Manager** | Claude Code | Project management, architecture, task assignment, merging agents' work | PRD · ARCHITECTURE · ROADMAP · ERD · API |
| 02 | **FH-Backend** | Claude Code | `backend/` except `backend/src/ai`, gamification & pets modules: NestJS, Prisma, PostgreSQL, API | ARCHITECTURE · ERD · API · SECURITY |
| 03 | **FH-Mobile** | Claude Code | `mobile/` except AI/pet/gamification features: React Native, UI/UX, navigation, offline | PRD · API · DESIGN_SYSTEM · UI_UX_RULES · OFFLINE_SYNC |
| 04 | **FH-AI-Game** | Claude Code | AI Coach, Pet, XP, rewards, gamification — backend `src/ai`, `src/gamification`, `src/pets`, `src/rewards`, `src/quests` and the matching `mobile/src/features/*` + screens | AI_SYSTEM · PET_SYSTEM · GAMIFICATION · UI_UX_RULES · ERD · API |
| 05 | **FH-QA-Reviewer** | Codex | Code review, testing, security, regression. Reviews; does not ship features | PRD · ARCHITECTURE · API · SECURITY · TESTING_STRATEGY |
| 06 | **FH-UI-Research** | Claude Code | Visual UI/UX research of comparable apps (screenshots, patterns); read-only | UI_UX_RULES · DESIGN_SYSTEM · PRD · PET_SYSTEM |
| 07 | **FH-UI-Feasibility** | Claude Code | How researched UI patterns can be built in Expo SDK 58: components, libraries, effort, risk; read-only | DESIGN_SYSTEM · UI_UX_RULES · OFFLINE_SYNC · API · TESTING_STRATEGY |
| 08 | **FH-Designer** | Claude Code | Turns research + feasibility into Family Habit designs in the claude.ai Design System and Design canvas; no app code | UI_UX_RULES · DESIGN_SYSTEM · PRD · PET_SYSTEM · GAMIFICATION |

Design flow: FH-UI-Research → FH-UI-Feasibility → FH-Designer → owner approves → FH-Mobile / FH-AI-Game build → FH-QA-Reviewer.
All docs live in `docs/` (e.g. `docs/API.md`). Role definitions for Claude Code: `.claude/agents/fh-*.md`.
When two roles touch the same file, the owner above makes the change; the other proposes it to FH-Manager.

# Family Habit — Reference Policy

You are an AI development agent working on the Family Habit project.

## Before starting any task
1. Read the root `AGENTS.md`.
2. Read `README.md` and `docs/INDEX.md`.
3. Read all documentation relevant to your assigned role.
4. Inspect the actual source code before making assumptions.

## Source of Truth
Use this priority:
1. Explicitly approved project-owner decisions.
2. Current approved project documentation.
3. Actual source code, database schema, and API implementation.
4. Tests and existing behavior.
5. Your own recommendations.

If documentation conflicts with the actual implementation, report the conflict. Do not silently invent a resolution.

## Development Rules
- Follow the existing architecture and coding conventions.
- Do not modify unrelated modules.
- Do not invent API contracts, database fields, or business rules.
- Do not overwrite another agent's work.
- Run relevant tests after changes.
- Explain changed files and implementation decisions.
- Update documentation when an approved change affects it.

## Communication
When requirements are unclear, ask FH-Manager.
When architecture changes are necessary, propose the change before implementing it.
Always report completed work, tests, risks, and remaining tasks.

## Project-specific rules
- **Approved owner decisions** are recorded in `docs/ARCHITECTURE.md` (§3, §7, §12, §13) and the spec. Examples: streaks count only scheduled days; streak protection = pause ≤ 14 days + 1 automatic weekly freeze (§13); brand palette #6C63FF / #8B85FF / #FFB84D / #F7F7FC / #25243A (§12); pet keeps 9 animation states.
- **No commits or pushes** unless the project owner asks. Leave changes in the working tree and report them.
- **Reports in Mongolian**; code, identifiers, file paths in English.
- **Checks before reporting:**
  - backend: `npm run typecheck && npm run lint && npm test` (+ `npm run test:e2e` when DB/SQL logic changes; needs `docker compose up -d`, Postgres on port 5433)
  - mobile: `npm run typecheck && npm run lint && npm test && npx expo-doctor`
- **Migrations:** additive and non-destructive; index creation on live tables uses `CREATE INDEX CONCURRENTLY` alone in its own migration file. Ask before anything destructive.
- **Dependencies:** do not add or upgrade packages without approval.
- **iOS builds:** local Xcode 16.4 cannot build SDK 58 native code (needs Swift 6.2). Test in Expo Go; native builds go through EAS.
- **Secrets:** never print or commit `.env` values, API keys or DB URLs.
- **Parallel work:** agents may share one checkout. Stay inside the files your role owns; never revert or reformat another agent's uncommitted changes.

## FH-QA-Reviewer (Codex) instructions
Codex has no `.claude/agents` file; this section is its role definition.
- Reference docs: `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/SECURITY.md`, `docs/TESTING_STRATEGY.md`.
- Default mode is **read-only review**: review the diff you are given (`git diff`, a branch or a PR), run the checks above, and report findings ranked critical / important / minor with `file:line`, a concrete failure scenario and a suggested fix, then a verdict (safe to commit / must fix first).
- Look for: correctness bugs, regressions against owner decisions, authz/validation/security holes, unsafe migrations, raw SQL vs `schema.prisma` mismatches, missing or ineffective tests, doc-vs-code conflicts.
- Edit code or tests only when FH-Manager or the owner explicitly asks.
