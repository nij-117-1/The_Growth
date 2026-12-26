---
name: app-validation
description: Validates the Growth app and confirms Yes, Partly, or No, with file evidence, for three things - the Solo Leveling style scoring system (XP, levels, stats, daily quests), whether pages that use an LLM show which model is used, and mobile UI/UX support. Use when the user asks to validate or confirm the app, run an app check or release check, or asks "does it support leveling", "does the page show which LLM or model is used", "does it work on mobile", even if they ask about only one of these. It only checks and reports; it does not fix.
---

# App validation and confirmation

Answer three yes-or-no questions from what the code does, not from file names, comments, or READMEs:

1. Is there a Solo Leveling style scoring system?
2. When a page uses an LLM, does it show which one?
3. Does the app support a phone UI/UX?

If the user asks about only one, run only that section. Change no code unless the user then asks. Never open `.env` files or real user data, and never print keys or model base URLs.

All commands run from `webui/`.

## Status and verdict
Give each requirement one status:
- **Pass:** the behaviour is there, shown by a `file:line`, a passing command, or something seen in the running app.
- **Partial:** some of it is there; say exactly which part or which pages are not.
- **Missing:** not found; say what you searched.
- **Not checked:** could not be verified; say why.

Verdict for each question:
- **Yes:** every requirement is Pass.
- **Partly:** something works, but at least one requirement is Partial or Missing.
- **No:** the core behaviour is absent.
- **Not confirmed:** nothing failed, but at least one requirement is Not checked.

"Confirmed" has to mean someone could rely on it, so never round Partly or Not confirmed up to Yes.

## 1. Scoring system
The definition already exists, so do not invent a second one. Read `.opencode/skills/activity-log-dashboard/references/requirements.md` and follow the steps in `.opencode/skills/activity-log-validation/SKILL.md`. Check the Q, L, and T items. Scoring is only real if completions reach it: a correct XP formula over a log that a source never writes to is Partial, so name each unconnected source.

```bash
for f in src/features/activity-log/lib/*.test.ts; do node -e "require('jiti')(process.cwd())('./$f')"; done
npx tsc --noEmit -p .
```

"Solo Leveling style" means the mechanics only. Third-party names or art would fail Q9, not pass this check.

## 2. Model shown on the page
Start points: `features/ai/lib/llm.ts` (how the model is chosen), `features/ai/components/model-profile-switcher.tsx` (the navbar pickers), `features/navigation/components/Navbar.tsx` (where they appear).

A picker in the navbar is not proof. It shows what is selected, which can differ from what a feature actually calls. Find every caller and compare:

```bash
grep -rlE "runStructured|chat\.completions\.create|new Agent\(" src --include=*.ts --include=*.tsx | grep -v test
grep -rn "getLlmForCurrentUser\|llmClientForUsername\|resolveProfileById" src
```

Group callers by feature folder, trace each group to the page that triggers it, and check:

- **M1** Every page that calls a model shows which one, on desktop and on phone (inside the phone menu counts; say that it takes a tap to see).
- **M2** The name shown identifies the model. A profile name alone ("Default", "Fast one") may not say which LLM it is.
- **M3** What is shown is what is used. Watch for calls that ignore the page choice (`llmClientForUsername`), agents with their own model, route handlers, and light versus complex tier: with two pickers, can the user tell which one ran?
- **M4** The result itself (answer, generated item, saved history) is labelled with the model that made it, so it stays true after the picker changes.
- **M5** No API key or base URL reaches the browser.

Report the features that fall short by name, with a count of checked versus total. If you sampled, say so and mark the rest Not checked.

## 3. Phone UI/UX
Read `.opencode/skills/mobile-responsive-audit/SKILL.md` for how to judge each item. Audit only; skip its fixing steps. Check at 390px wide, plus 320px for overflow.

- **R1** Viewport is set and safe areas are respected.
- **R2** No sideways page scroll, cut-off or overlapping content.
- **R3** Touch targets are at least 44px.
- **R4** Navigation reaches every area of the app on a phone.
- **R5** Forms and chat inputs work with the on-screen keyboard open, with no zoom on focus.
- **R6** Tables, dialogs, and charts are usable, and no feature is desktop only.

Code reading can find fixed widths, hover-only actions, small controls, and `hidden md:block` with no phone replacement. It cannot prove a layout. R2 to R6 stay Not checked unless seen in a browser. Ask before starting the dev server (`npm run dev`, port 8010), and use a test account. List which pages you opened; do not claim the whole app from a few.

## Report
Use this template. Put the answer first.

```
# App validation

| Question | Verdict | In one line |
|---|---|---|
| Solo Leveling style scoring | Yes / Partly / No / Not confirmed | |
| LLM shown on page | | |
| Phone UI/UX | | |

## Findings
| ID | Requirement | Status | Evidence or what is wrong |

## Not checked
<what, why, and how to check it>

## Fix next
<the smallest set of fixes that would turn a verdict into Yes, most important first>
```
