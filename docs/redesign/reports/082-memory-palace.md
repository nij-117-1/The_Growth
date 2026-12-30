# 082 Memory palace (/remember/memory/palace)

Goal: a person sets up a route they know, places items at each stop, then walks it back in order. Today: Partly. The first palace took only text, the route was one arrow line, a result had no next step, and a palace showed no history.

## What was wrong
- Empty state was text only, with the example written out in a sentence.
- Each route showed as "Front door → Shoe rack → …", hard to scan on a phone.
- The technique box took space above the list on every visit.
- The form's places counter did not say what was still needed to save.
- The stop screen had no progress and no way back one stop.
- The result used the shared Result view with "Again" only: no next action beyond that, and no record on the palace.
- A palace kept no history, so the person could not see whether it was getting easier.

## What changed
- Empty state: a real example route ("My flat", 5 numbered stops) with "Start with My flat" (opens the form pre-filled, saves nothing until Save) and "New palace".
- Palace cards: numbered stops, "N stops · Last walk: x of y in the right place" (or "Not walked yet"), Train / Edit / Delete as before.
- Each palace keeps its last walk (optional field `last` on the stored palace). Old data without it still loads. A rename keeps it; a changed route clears it.
- Header shows the level and walk size ("Level 1 · walks up to 3 items").
- Technique box is a native `<details>`, open only while there are no palaces.
- Form hint under the places box: "2 so far. Add 1 more to save." / "5 places. Ready to save."
- Walk: progress bar (role progressbar), "Previous stop", Next/Recall as before.
- Result: its own view (in-order marks with stop names, level change, "Walk again", "Edit this palace"). Save status line; a failed round or failed last-walk save shows its own retry.
- New server action `recordPalaceResultAction` (owner from validateIdentity, zod, updatePalaces).
- New `loading.tsx` for the palace route.
- Unchanged: stored formats, scoping, validation rules, the two-tap delete, practice logging.

## Verified
- `npx tsc --noEmit -p .` from webui: no errors (whole app at the time of the run).
- `palace-rules.test.ts` 10/10, `palace-walk-rules.test.ts` 10/10 (plain jiti command).
- `actions.test.ts` 9/9, with an explicit jiti alias for `@` and a `server-only` stub kept in /tmp/opencode/082 (the plain command cannot resolve `@/`).
- Playwright `remember-memory-palace.spec.ts`: 5/5 against the QA server. Spec updated for the new copy, heading levels and Train label; the notice locator targets `p[role=status]` because the Next dev "Rendering" indicator also has role=status.
- QA account qa082, full flow (starter, save, walk with one deliberate miss, result, history on the card, edit, route change clears history): desktop and phone, light and dark. No sideways overflow, no console errors.
- Screenshots looked at: empty (both widths), list, stop screen, result (phone light, desktop dark), edit hint (phone).

## Not verified
- Save-failure paths (form error and palace-result retry) were not triggered on screen.
- "Edit this palace" from the result was not clicked in the flow (same handler as list Edit, which was).
- Keyboard walk-through, screen reader, contrast of the technique box (not measured).
- Memory Drills (081) shares `shared.tsx`, `actions.ts` and `actions.test.ts`. I changed only the palace parts of `actions.ts` and `actions.test.ts`; please check 081 does not clash.
- Git: another commit (ced4ce1 "fgr") already contains my palace files. I did not run any git write command.

## Shared requests
- `components/shared.tsx` `Result` is shared with Memory Drills. The palace uses its own result view instead. If 081 wants the same next actions, it could reuse that view's pattern.
- `webui/AGENTS.md`: the plain jiti command cannot resolve `@/` or `server-only`. Some palace and drill tests need an alias. A documented alias command would help everyone.

## Open decisions for the owner
- Palace results are kept as the last walk only (not a full history). A short list of the last few walks per palace would need a larger stored shape; not built.
- The starter route name "My flat" and its five stops are a fixed example. Say if you want a different one.
