---
disable-model-invocation: true
name: app-validation
description: Evaluates the Growth app (the whole app, one area, or a newly added sub-app), decides which checks apply to it, and confirms Yes, Partly, or No with file evidence for data isolation between users and between skills (master subjects such as Python), Solo Leveling style scoring (XP, levels, stats, quests) where it makes sense, whether AI pages show which LLM is used, and UI/UX on phone and desktop. Then reviews capabilities and product design. Use when the user asks to validate, confirm, evaluate, or release-check an app, after adding a new app, sub-app, or skill to the product, or asks "is it isolated", "is it multi-tenant", "can users see each other's data", "is each skill's data separate", "does it support leveling", "which model is used", or "does it work on mobile". It checks and reports; it does not fix.
---

# App validation and confirmation

Work out what each app is for, decide which checks apply to it, then confirm from what the code does, not from file names, comments, or READMEs. Change no code unless the user then asks. Never open `.env` files or real user data, and never print keys or model base URLs.

"App" means a product area or sub-app (routes under `webui/src/app/(authenticated)/`), not the agent skills in `.opencode/skills/`. All commands run from `webui/`.

If the user asks about only one question, do step 1 for the target, then only that check.

## Status and verdict
Status per requirement: **Pass** (shown by a `file:line`, a passing command, or something seen running), **Partial** (say which part or page is not), **Missing** (say what you searched), **Not checked** (say why), **N/A** (the app does not need it; say why).

Verdict per question, ignoring N/A rows:
- **Yes:** every requirement is Pass.
- **Partly:** something works, but at least one is Partial or Missing.
- **No:** the core behaviour is absent.
- **Not confirmed:** nothing failed, but at least one is Not checked.
- **N/A:** nothing applies.

"Confirmed" has to mean someone could rely on it, so never round Partly or Not confirmed up to Yes.

## 1. Profile the app first
Find the targets in `src/app/(authenticated)/`, `src/lib/apps.ts`, and `src/features/navigation/lib/nav-index.ts`. A newly added app may be in the folders but not yet in the lists. For each target, read its pages and actions and write one row:

| App | What the person does there | Stores user data? | Calls an LLM? | Scoring: needed / not needed, why |

Scoring is **needed** only when the person does real work there that shows effort or progress (practice, training, study, habits, tasks). Reading, lookup, settings, admin, and utility tools usually do not need it, and adding XP there would reward browsing, which Q8 forbids. Mark those N/A; that is not a failure. If it could go either way, say so and ask the user instead of guessing.

For a whole-app run, list every area in this table. If you go deep on only some, mark the others Not checked.

## 2. Isolation (every app that stores data)
There are two walls, and both must hold. A record belongs to one user and, inside that user, to one skill:

- **User wall:** one user never sees or changes another user's data.
- **Skill wall:** each skill (a "master subject" in the code, such as Python) is its own tenant. What is saved under Python never appears in, changes, or feeds the AI for another skill of the same user.

Report them separately, because passing one says nothing about the other.

### 2a. User from user
For each app, follow every read, write, list, and delete:

- **I1** Server actions and route handlers get the owner from `validateIdentity()` (or a helper that calls it), never from the client.
- **I2** Every query or file path is scoped to that owner. Watch for shared JSON files (`dataPath("x.json")`) where records are filtered by owner: check read, update, and delete by ID, not just the list.
- **I3** IDs and usernames used in file paths are validated, so one user cannot reach another's folder.
- **I4** Caches, module-level variables, agent memory, and background jobs are keyed by user. So is browser storage, which the next user of the same browser would otherwise see.
- **I5** Sharing (chat rooms, shared agents, announcements, the shared model key, admin tools) is deliberate and checks membership or role on the server.
- **I6** A two-user test: user B tries to read, change, and delete user A's record by ID and is refused.

```bash
grep -rn "dataPath(\|dataLocationFromEnv(" src/features src/app src/lib
grep -rn "validateIdentity\|getCurrentIdentity" src/features/<app> src/app/api
```

Outside production, a request with no session is treated as a dev admin user (`features/identity/lib/auth-guard.ts`), so I6 needs two real signed-in test accounts to mean anything. I6 stays Not checked until it has been run. Use `security-code-review` when a finding needs a deeper look.

### 2b. Skill from skill
Start points in `features/master-subject/lib/`: `scope.ts` (`inMasterSubjectScope`), `storage-key.ts` (`subjectStorageKey`), and `context.ts` (`getMasterSubjectScope`, `currentMasterSubject`).

```bash
grep -rn "inMasterSubjectScope\|subjectStorageKey\|getMasterSubjectScope\|masterSubjectId" src/features src/app
```

An app that stores data but has no hit is the first suspect, not proof of a leak: it may keep data another way, or be meant to be shared by all skills.

- **S1** New records are tagged with the active skill, decided on the server.
- **S2** Lists, counts, search, review queues, and history show only the active skill.
- **S3** Read, update, and delete by ID also check the skill, so an old link or open tab cannot act on another skill's record.
- **S4** Browser storage, caches, and saved drafts use a per-skill key.
- **S5** AI calls receive only the active skill's context: prompt block, history, agent memory, and documents.
- **S6** A two-skill test: save something under skill A, switch to skill B, and confirm it is absent from screens, direct links, and AI answers. Switch back and confirm it is still there.

Records saved before skills existed have no tag and belong to the oldest skill. That is intended.

Some data may be meant to be shared across skills, such as the account, model profiles, and theme. List each shared item with the reason. If it is not clearly intended, ask the user instead of passing it. The activity log is one known case: requirement L12 makes totals count every skill, so XP and level are combined. Report that as a shared item and say it differs from full skill isolation.

`npm run new:subapp` creates pages only, with no data layer. A new app passes isolation when whatever it stores follows I1 to I5 and S1 to S5, not because it came from the scaffold.

## 3. Scoring system (only apps marked "needed")
Reuse the existing definition: `.opencode/skills/activity-log-build/references/requirements.md`, with the steps in `.opencode/skills/activity-log-check/SKILL.md`. Check the Q, L, and T items. Shared items (XP rules, view switch, store) are checked once; per app, check that finishing and undoing real work calls `recordActivity` and `removeActivity`, directly or through a helper.

```bash
for f in src/features/activity-log/lib/*.test.ts; do node -e "require('jiti')(process.cwd())('./$f')"; done
npx tsc --noEmit -p .
```

"Solo Leveling style" means the mechanics only. Third-party names or art fail Q9.

## 4. Model shown on the page (apps that call an LLM)
Start points: `features/ai/lib/llm.ts`, `features/ai/components/model-profile-switcher.tsx`, `features/navigation/components/Navbar.tsx`.

A picker in the navbar is not proof: it shows what is selected, which can differ from what a feature calls. Trace each caller of `runStructured`, `chat.completions.create`, `new Agent(`, `getLlmForCurrentUser`, `llmClientForUsername`, and `resolveProfileById` to its page.

- **M1** The page shows the model, on desktop and phone (inside the phone menu counts; say it takes a tap).
- **M2** What is shown identifies the model. A profile name alone may not.
- **M3** What is shown is what is used. Watch for calls that ignore the page choice, agents with their own model, and light versus complex tier.
- **M4** The result and saved history are labelled with the model that made them.
- **M5** No API key or base URL reaches the browser.

## 5. UI/UX, phone and desktop
Load `screen-fix` and review each app with its desktop and mobile templates, as an audit (sections 7 and 8), with no redesign. Use `mobile-fix` for how to judge phone items, without its fixing steps.

A page marked `Adopted design` is not failed or changed back for differing from house style; accessibility, keeping input and data, and not misleading the user still apply. For such a page, judge U2 by 24x24 or enough spacing.

- **U1** Viewport and safe areas; no sideways scroll, clipping, or overlap at 320, 390, and 1366px wide.
- **U2** Touch targets at least 44px on phones.
- **U3** Navigation reaches the app on phone and desktop.
- **U4** Forms and chat inputs work with the on-screen keyboard, with no zoom on focus.
- **U5** Empty, loading, error, and success states exist.
- **U6** Accessibility basics (WCAG 2.2 AA), light and dark mode, and no desktop-only feature.

Code reading cannot prove a layout. Anything visual stays Not checked until seen in a browser. Ask before starting the dev server (`npm run dev`, port 8010), and use test accounts.

## 6. Capability and product design review
Do this after the checks, so advice rests on what you confirmed. If the user asked for product advice or named `full-product-review`, load it; it loads `feature-check` and the other specialists as it needs them. Use capability design to say what each app can do today and what is missing for its real purpose, and product design to say what to improve and in what order. Do not load them again for work already done in step 5.

These are recommendations. They never change a Pass or a verdict. For a whole-app run, review every area briefly and go deep on at most three, agreed with the user.

## Report
One report, answer first. Replace the separate report formats of the loaded skills with this.

```
# App validation: <target>

## Verdicts
| App | Users isolated | Skills isolated | Scoring | Model shown | UI/UX |

## App profile
<the step 1 table>

## Findings
| App | ID | Status | Evidence or what is wrong |

## Capability and design
<per app: what it does well, what is missing, what to change>

## Not checked
<what, why, how to check it>

## Fix next
<smallest set of fixes, most important first: data isolation problems before anything else>
```
