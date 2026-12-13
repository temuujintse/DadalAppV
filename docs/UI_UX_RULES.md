# Family Habit — UI/UX Design Rules

Status: received from the project owner 2026-12-10. **Sections marked ⚠️ conflicted with earlier approved decisions and are owner decisions are recorded in §0; C1 (palette) is still open.**

## 0. Pending conflicts (owner must confirm)
| # | This document | Currently approved / implemented | Status |
|---|---|---|---|
| C1 | Sage-green palette (§2) | Violet palette #6C63FF… (ARCHITECTURE §12, owner decision 2026-11-25), implemented in `mobile/src/theme` | ✅ Decided 2026-12-10: **Variant C colour scheme** — neutral base (light #F5F5F5-like / true dark), colour comes from the darkened habit colours (≥4.5:1), brand violet #5A52E0 used sparingly (selected day, streak, primary button, XP); replaces §2 sage and ARCHITECTURE §12 |
| C2 | Tabs: Today · Habits · Pet · Family · Profile (§3) | Tabs: Нүүр · Дадал · Даалгавар · Гэр бүл · Шагнал (`mobile/app/(tabs)`); Pet and Profile are stack screens | ✅ Approved 2026-12-10: new 5 tabs. Quests move into Today + Pet, Rewards into Pet/Profile |
| C3 | Animated **3D** pet (§5) | 2D vector pet: `react-native-svg` + Reanimated, 9 animation states (`mobile/src/features/pets`) | ✅ Revised 2026-12-10 after Lottie research (no ready-made pack fits; custom commission $1.5–4k): **improve the current SVG fox to a 3D look** (gradients, rim light, soft shadow) with react-native-svg + Reanimated; keep the 9 states; no new library. Lottie/commission may be revisited later |
| C4 | Figma UI Kit before implementation (§10) | No Figma file exists in the project | ✅ Approved 2026-12-10: UI Kit is built as a claude.ai Design System + Design canvas instead of Figma |

## Product design direction
Mobile-first (iOS, Android). Minimal & clean, cute 3D pet, playful gamification, friendly family UX. Polished, calm, welcoming, easy. Must not look like a generic AI-generated dashboard.

## 1. Design principles
1. Usability over decoration. 2. Clean, balanced layouts. 3. Consistent spacing, type, colour, components. 4. Obvious primary actions. 5. No unnecessary gradients, shadows, borders, decorative icons. 6. Cute/expressive visuals mainly in Pet and Gamification. 7. Mongolian Cyrillic everywhere. 8. All mobile screen sizes.

## 2. Visual design system ⚠️ C1
Primary #7C9A83 · Secondary #A8BFA8 · Accent #F2B879 (pet, XP, reward) · Background #F7F6F0 · Surface #FFFFFF · Text #28332D.
Semantic: Success #75B798 · Warning #F0C36D · Error #DE8585 (errors/warnings only) · Info #82A9CF. Dark mode: later phase.
Typography: screen title 24–28 bold · section title 18–20 semibold · body 14–16 regular · caption 12–13 · button 14–16 semibold.
Spacing: base 4 · screen padding 20 · card padding 16 · card radius 20 · button height 52 · input height 52.
Use shared design tokens; never hardcode values.

## 3. Main navigation ⚠️ C2
Five bottom tabs: Today · Habits · Pet · Family · Profile. One consistent bottom navigation.

## 4. Main UI modules
- **Today:** greeting, daily completion progress, today's checklist, streak summary, pet preview, quick actions.
- **Habits:** list, create, edit, details, calendar (day/week/month), statistics.
- **Pet:** animated pet, mood & care, XP & level, accessories, customization, achievement feedback.
- **Family:** members, shared habits, family progress, activity feed, shared goals.
- **AI Coach:** recommendations, habit suggestions, daily/weekly plans, progress insights.

## 5. Pet & gamification visuals ⚠️ C3
Genuinely animated and expressive: idle, happy, sad/tired, feeding/care, level-up, reward. Consistent proportions, lighting, style. Interactions reflect real app state. No static illustrations in place of the animated pet.

## 6. Interaction rules
Minimal-tap completion · clear feedback after actions · skeleton loading · empty states with an action · error states with retry · offline states · respect reduced motion · avoid unnecessary modals.

## 7. Engineering rules
Inspect the codebase first · reuse components · build reusable ones for common patterns · modular screens · separate UI / business logic / data access · consistent naming · **no new UI library without approval** · no backend contract changes without coordination · test screen sizes and navigation states.

## 8. Reference policy
Priority: 1) approved owner design decisions, 2) approved Family Habit Design System (`docs/DESIGN_SYSTEM.md`), 3) approved Figma/UI references, 4) existing components, 5) own recommendations. Do not copy other apps. Report conflicts with approved requirements before implementing.
Reference directions (guidance only, not to copy): A Dashboard minimal · B Habit calendar · C Virtual pet 3D cute · D Family shared progress · E Gamification (XP, badges, daily reward, level-up, streak milestones).

## 9. Completion requirements (every UI task)
Explain screens/components changed · follow the design system · check loading/empty/error/success · responsive layouts · accessibility basics · run tests · report remaining inconsistencies. Never call a screen complete if it has placeholder content.

## 10. Process
UI Kit first (5 tabs hi-fi, 20+ reusable components, tokens, pet visual direction, interaction prototype, component library) → FH-Mobile / FH-AI-Game implementation → FH-QA-Reviewer.

## 11. Owner decisions 2026-12-10 (after UI research)
- Direction: Variant C (neutral base + habit-colour pills, Grit-like patterns adapted, not copied).
- ~~Brand colour: a new colour~~ → superseded the same day: owner chose the **Variant C colour scheme** (neutral + habit colours, violet #5A52E0 accent). Variant D's brand candidates (Нуур/Нэрс/Зээрд) are not used; D's screen layouts are kept, recoloured to C.
- Pet on Today: compact card with Lottie pet + speech bubble (not a hero).
- Dark mode: build now, together with Variant C.
- Typography: system font stack (SF Pro / Roboto), replacing Nunito.
- Pending pipeline: FH-UI-Feasibility (stopped by usage limit, re-run) → FH-Designer. Research report: scratchpad ui-research-report.md (24 patterns).
