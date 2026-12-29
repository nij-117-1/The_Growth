# AGENTS.md: webui

Guidance for agents (and people) changing the web UI. Read the UI and markdown sections before you touch any result or tool screen.

## Project layout
- `src/app/`: App Router routes. Authenticated pages live under `(authenticated)/`. Pages read data in server components and pass it to client components.
- `src/features/<area>/<tool>/`: one folder per tool,layout="auto"` (default) switches to cards when the content has several sections or any `###` item, unless `components` or `urlTransform` is passed. `layout="prose"` always renders one document. Use it for short answers.
- `layout="cards"` splits the content into cards:
  - `## Heading` or a `---` line starts a section card.
  - `### Item` inside a section becomes a collapsible item card. Items start collapsed (pass `defaultOpen` to open them on first paint), so a long result fits on screen and the user opens what they need.
  - Lines inside fenced code blocks are never split. The splitter is `src/lib/markdown-cards.ts`. It is pure, so test it in plain Node.
- Keep the `listen`, `enableMath`, and `variant` props working. Other tools depend on them.
- When you write a prompt for a result with several parts, ask the model for `##` sections and `###` items. For a plan, return structured steps from the schema, not one text block (see `retention_plan` in `features/learning/memory-helper/types`). `toRetentionSteps` (`features/learning/memory-helper/lib/plan.ts`) converts older text plans.
- Use `layout="cards"` when a result has several sections or many items. Keep prose for short replies.

## UI and UX rules
These rules apply to fixes and finished screens. Design experiments with `design-lab` or `inventor` may ignore the layout, density, and style conventions here (for example desktop first, one primary action, progressive disclosure, theme tokens, the two-tap pattern). `design-lab` may edit the page directly when the user asks, or use a separate route, flag, or mockup to compare options. When the user adopts a design, mark its file with an `Adopted design` comment and tell the user where it differs from these rules. An adopted design is not failed or changed back for those differences; accessibility, keeping input and data, and not misleading the user still apply.

- **Design desktop first, then adapt to the phone.** Lay out the screen for a 1366 by 768 window and a 1920 wide monitor first: the main content in a capped width, the primary action in a predictable place, and the secondary panels beside it. Then bring it down to phone widths.
- Touch targets are at least 44px on phones (24px is the WCAG minimum). Keep one primary action per view.
- Show every state: empty (with a real example), loading (name the step, keep the input visible), error (plain message, input kept), and success (next actions: copy, download, regenerate, save).
- Use progressive disclosure. Collapse long secondary content instead of making the user scroll. Use native `<details>` for expandable parts.
- Use theme tokens (`bg-card`, `text-muted-foreground`, `border-border`, `ring-ring`). No hard-coded colours in new code (some older code has them; do not copy it or clean it up unasked). Check light and dark mode.
- Destructive actions need a confirm that names the object, or an undo. The two-tap pattern in `DraftStatus` is the house style.
- AI features: label output as AI-generated, say what data goes to the model, and let the user regenerate or correct it. Do not present uncertain output as fact.
- Accessibility: every control keyboard-reachable with a visible focus ring. Icon-only buttons have an `aria-label`. Errors use `role="alert"`. Progress uses `role="status"`. Respect `prefers-reduced-motion`.

## React rules that lint enforces
- Do not call `setState` synchronously inside an effect. Use `startTransition` for async work.
- Do not call `Date.now()` during render. Read the clock in a Server Action or server page and pass it down as a prop (`asOf`). That keeps server and client markup identical.
- `"use server"` files export only async functions. Types are fine.

## Data and AI calls
- Per-user data is stored as JSON under `DATA_DIR` (`lib/data-dir`). Follow the roadmap store pattern (`features/learning/roadmap/lib/db.ts`): run every read-modify-write inside `withFileLock` and write with `writeJsonAtomic` (`features/user-data/lib/json-file.ts`). Not every older store does this. Users can also be stored in MongoDB (`USER_DB_TYPE=mongo`). JSON files are fine for a small number of users. Before the data grows, plan a move to a database (see the skills below).
- The owner always comes from `validateIdentity()` in the server action, never from the client. Scope records to the active master subject with `inMasterSubjectScope`.
- AI calls stay on the server: import `"server-only"` in the module and use `runStructured` (`features/ai/lib/structured.ts`) with a zod schema. Do not call the model from the client. Chat-style text replies (chatbot, debate, negotiation, reader ask) call `chat.completions.create` on the client from `getLlmForCurrentUser`.

## Verification
- Default check after a change: the TypeScript check, `npx tsc --noEmit -p .`, from `webui/`.
- There is no `test` script. Pure logic has `*.test.ts` files next to it that use `node:test`. Run one from `webui/` with `node -e "require('jiti')(process.cwd())('./src/path/to/file.test.ts')"`. Run the matching test when you change that logic, and write new tests the same way.
- Do not run `next build` or the dev server unless the user asks. A full build is slow and can fail for unrelated work in progress.
- Run lint on the files you changed only when asked.
- When you cannot run the app, say the result is from code reading, and name what you did not check (layout at sizes, contrast, real data).

## Skills to use
Skills live in `.opencode/skills/` at the repository root. Load a skill with its folder name only when the task needs it. Do not load skills that are not relevant to the request. For a small fix, no skill is usually needed. Skip loading a skill if you already have what it covers from this file.

Design and product
- `inventor`: new ideas, or a fresh way to make something better.
- `design-lab`: new screens, redesigns, experiments, variants, and prototypes, with no fixed templates.
- `screen-fix`: fixing, polishing, or reviewing an existing screen.
- `full-product-review`: a request that spans features, user experience and screens together, or a full product review.
- `mobile-fix`: a phone and tablet audit with fixes, after the desktop layout is done.
- `mobile-redesign`: rebuilding a page's phone layout when rearranging it is not enough.
- `project-planning`: turning a new idea into features, architecture, and steps before building.

Building
- `nextjs-development`: pages, Server Actions, route handlers, and caching in this App Router app.
- `typescript-development`: strict types, zod validation at boundaries, and tests for pure logic (use `node:test` as above, not Vitest).
- `mastra-agents`: only for `features/agent-builder`; other AI features call the model as described under Data and AI calls.
- `api-design`: the shape of Server Actions and route handlers that other clients may call.
- `llm-form-structured-output`: the form-to-model pattern (labelled sections, one forced tool call, reasoning before numbers). Use it for any new AI generator.
- `code-split-and-standardise`: when a file grows past a few hundred lines or mixes concerns.
- `shell-scripting`: scripts under `scripts/`.
- `test-automation`: tests for the pure logic in `features/learning/memory-questions/lib/review.ts`, `markdown-cards.ts`, and `plan.ts`, and UI flows with Playwright.

Safety, privacy, and review
- `security-code-review`: auth, owner scoping, and any code that stores user content or calls a model.
- `eu-compliance-review`: consent, personal data, retention, and AI transparency for features that send user text to a model.
- `code-review-feedback`: reviewing a diff before merge.
- `git-workflow-and-pr`: commits, branches, and pull requests.

Documentation
- `codebase-documentation`: module READMEs for the learning features, a map of where changes belong, and `dependency.md` and `setup.md` in the app folder.

### Only when the user asks
These are hidden from the skill list (`disable-model-invocation: true`). Do not load one unless the user names it, asks for exactly that job, or a skill the user asked for calls for it. You may suggest one.
- `feature-check`, `feature-audit`, `user-feelings`: capability review, feature critique, and user feelings.
- `app-validation`: release check across isolation, scoring, model labels, and UI.
- `activity-log-build`, `activity-log-check`: building or checking the activity log, dashboard, and Quest view.
- `database-design-and-migrations`: relational schema and migrations (the guidance is not written for MongoDB).
- `scalability-reliability-testing`, `pentest-self-assessment`: load tests and penetration tests.
- `system-architecture-design`, `enterprise-solution-design`: large-scale and enterprise design.
- Other stacks, not used in this app: `ax-llm-signatures`, `dspy-modules`, `rust-development`, `react-native`, `kubernetes-image-build`, `python-development`, `python-fastapi-modules`.

## Token economy
- Search before you read. Use grep or glob to find the right file and line, then read only that range with offset and limit. Do not read whole large files.
- Do not re-read a file that is already in the conversation unless it changed.
- Batch independent reads, searches, and checks into one step.
- Keep command output short. Pipe logs to a file and read the tail, or only the error lines (for example `tail -30` on tsc output).
- Load skills only when needed (see Skills to use). Load each skill at most once per task.
- Do not run full builds or the dev server unless asked (see Verification).
- Keep final reports short: what changed, what was verified, what was not. Do not repeat file contents back to the user.

## Git
- Do not delete, restore, or rewrite tracked files unless the user asks. Check `git status` first.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
