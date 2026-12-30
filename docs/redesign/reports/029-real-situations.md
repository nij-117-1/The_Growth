# 029 Real situations (/communicate/real-situations)

Goal: practise a real moment (pick it, talk for up to 8 turns, get short AI feedback), keep the feedback, and use it next time. Status: partly achieved before this run. Practising worked; using the feedback next time did not.

Naming: the brief calls this a saved-plans list and a rehearsal panel. In the code the saved list is "Your saved feedback" and the rehearsal is "Practice". Both are kept.

## What was wrong
- On phones the saved feedback sat below twelve scenario cards, so in practice it was hidden.
- Nothing said where you left off, or let you act on the last feedback. Practising a moment again meant finding it again.
- The empty saved list was one line of text with no example.
- Errors were plain text with no retry. The loading line sat below the form, away from Send.
- Good feedback could not be taken away: no copy action.
- The title block was hand-written, not the shared PageHeader.

## What changed
- "Where you left off" card at the top when there is saved feedback: the newest record, its one thing to change, and "Practise this again". That opens the same moment, and the last change is shown in the brief ("Last time, one thing to change").
- Saved list: a count, an empty state with a real example, and a "Copy better line" button per record. Delete keeps its two taps.
- Feedback success: "Copy better line" next to "Practise again".
- Errors use the shared ErrorState with a retry that repeats the failed step (reply or feedback). The draft is kept.
- Loading uses the shared LoadingState under the Send row, naming the step. The input stays visible. The route's loading.tsx uses it too.
- PageHeader with the navigation's icon.
- Adopted-design comment at the top of Situations.tsx.
- New pure logic: `lib/resume.ts` (scenarioForSaved, latestSaved) with `resume.test.ts`.
- New components: ResumeCard.tsx, CopyLine.tsx.
- Kept: every scenario, the team scenarios, field chips, own situation, safety notes, the 8-turn limit, Finish, delete, and the stored format. Server actions are unchanged except the AI-failure text, which no longer repeats "Try again" (the button says it).
- Removed: nothing.

## Verified
- `npx tsc --noEmit -p .` from webui: no errors.
- `resume.test.ts` with node:test: 5 of 5 pass.
- Playwright `communicate-real-situations.spec.ts` on the QA server: 6 of 6 pass on the final code. One assertion changed: the empty-state text.
- Screenshots before and after, 1366 and 390, light and dark, empty and filled. No sideways overflow, no console errors.
- QA clicks on qa029 (fake saved data in the QA folder): "Practise this again" opens the matching moment with the last change. A reply fails on QA (dummy key), shows the error with its retry, and keeps the draft. "Copy better line" copies the right text (read back from the clipboard) and shows "Copied".

## Not verified
- A real AI reply and the feedback panel's layout. QA AI calls fail, so the feedback panel is from code reading only.
- Clicking Delete (two taps). Not exercised.
- The "Practise again" fallback for own situations and removed moments: only unit-tested, not seen on screen.
- Clipboard-blocked message: from code reading only.
- Keyboard walk-through, screen reader, and the focus ring by eye.
- Contrast of the primary-tint card in dark mode (not measured).

## Shared requests
- Phone navbar cuts the page title to "Communicate · Real situati…". This is shared layout, the same as 021.
- `bg-accent` is the "You" chat bubble colour in Practice. The 021 report says it renders as a bright cyan in the current theme. Left as it is here.

## Open decision for the owner
- Records store only the scenario title, so "Practise this again" works only while the title is unchanged. Should new feedback also store the scenario id? That is an optional new field, and old records would still work.
