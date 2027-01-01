# Subskills

The parts of one skill, each with its own stage (Easy, Normal, Hard, Expert). Rules: `docs/leveling/GAME_RULES.md`, section "Subskills".

- `lib/stage.ts`: stage moves, start stage, refresher. Pure.
- `lib/subskill-list.ts`: add, rename, reorder, archive, focus, merge, remove, set by hand, record a result. Pure. Ids never change.
- `lib/skill-access.ts`: which skill belongs to the user. Pure.
- `lib/store.ts`: saves one user's lists in the `subskills` user-data namespace, keyed by skill id. Server-only. Checks ownership first; a failed rule writes nothing.
- `actions.ts`: server actions for the page. Return `ActionResult`.
- `components/subskills-page.tsx`: the page. Route: `app/(authenticated)/skills/[id]/subskills/`.

Not yet: the result recorder is `recordSubskillResultAction` (F3 calls it). The "Practise" and "Test" buttons link to `/test-yourself/mcq?skill=<id>&sub=<id>` (and `&mode=test`); F3 reads those. Suggestions come from the roadmap only, with no AI call.

Tests (plain Node via jiti): `lib/stage.test.ts`, `lib/subskill-list.test.ts`, `lib/skill-access.test.ts`.
