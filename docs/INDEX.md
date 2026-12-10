# Docs index — Family Habit

Read `AGENTS.md` (root) first. Status: ✅ exists · ⏳ not written yet (until it exists, use the listed fallback and the source code).

| Doc | Purpose | Used by | Status / fallback |
|---|---|---|---|
| [PRD.md](PRD.md) | Product requirements: users, roles, features, rules | Manager, Mobile, QA | ✅ |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Structure, key decisions (§3), open questions (§7), AI (§9–10), palette (§12), streak protection (§13) | Manager, Backend, QA | ✅ |
| [ROADMAP.md](ROADMAP.md) | Phases, sprints, priorities | Manager | ✅ |
| [ERD.md](ERD.md) | Data model, relations, constraints | Manager, Backend, AI-Game | ✅ |
| [API.md](API.md) | REST contracts (routes, DTOs, errors) | All | ✅ |
| [SECURITY.md](SECURITY.md) | Auth, authz, rate limits, secrets, PII, kids' data | Backend, QA | ✅ |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Tokens, components, a11y, copy | Mobile | ✅ |
| [UI_UX_RULES.md](UI_UX_RULES.md) | UI/UX design rules from the owner (principles, nav, modules, pet, interaction, completion) — §0 conflicts pending | Mobile, AI-Game, QA | ✅ (⚠️ C1–C4 pending) |
| [OFFLINE_SYNC.md](OFFLINE_SYNC.md) | Outbox, persistence, conflict rules, 3-day window | Mobile | ✅ |
| [AI_SYSTEM.md](AI_SYSTEM.md) | Coach, planner, insights, prompts, quotas, safety | AI-Game | ✅ |
| [PET_SYSTEM.md](PET_SYSTEM.md) | Pet states (9), mood, accessories, AI mapping | AI-Game | ✅ |
| [GAMIFICATION.md](GAMIFICATION.md) | XP ledger, levels, streaks, quests, achievements, rewards | AI-Game | ✅ |
| [TESTING_STRATEGY.md](TESTING_STRATEGY.md) | Unit / e2e / mobile tests, CI, manual checks | QA | ✅ |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Render, Docker, EAS build/submit | Manager, Backend | ✅ |
