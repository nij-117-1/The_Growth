# 028 Everyday Conversations (/communicate/everyday-talk)

Status: done, with the chat and feedback steps not seen on screen (see Not verified).

## Goal
Practise what to say in an everyday conversation with an AI playing the other person, get short feedback, and keep the useful line or a follow-up. Before: partly achieved. Setup was a long form with no example in the empty chat, and one tap cleared the whole conversation.

## What was wrong
- One long column: person, situation, example button, push option, opening words, start. The start button gave no reason when disabled.
- The empty conversation area was blank apart from the textarea placeholder.
- "Clear and start over" wiped the chat in one tap, with no confirm.
- After feedback the only next steps were save and "ask me in two days". Nothing turned the feedback into another try.
- Turn count was shown only under the composer, with no progress bar.
- The "I need help now" box spanned the full width above the form on desktop.

## What changed (Talk.tsx, the only page component)
- Desktop: two columns. "Set the scene" (person, situation, push option, then the scene summary and turn bar once started) stays beside the conversation. Phones stack the same parts in one column.
- Empty conversation: a labelled example exchange ("Example, not from the AI").
- Disabled start button: a line says what is missing, linked by aria-describedby.
- Turn progress bar (native progress element) and "Turn n of 8".
- Clear: two-tap confirm that names the loss ("Clear this conversation? Its messages are lost, and any feedback you have not saved.").
- After feedback: "Run it again with this line" keeps the same person and scene and puts the "You could say" line in the opening words, focused, not sent.
- Loading uses the shared LoadingState (named step, input kept). Errors use the shared ErrorState (role alert, text kept).
- Page title block uses PageHeader; the back link and HelpNow are local, with the same links and text.
- New pure helper `lib/talk-flow.ts` (canStart, startHint, turnProgress) with `talk-flow.test.ts` (3 tests, node:test).
- Spec: one test added for the example and start hint. Six existing tests unchanged.

Removed or merged: none. Behaviour change: clearing mid-conversation now asks first. BackToFeel is no longer used on this page (the component is unchanged for its other users).

## What I verified
- tsc: no errors in the whole webui project (exit 0).
- Unit: talk-flow.test.ts, 3 of 3 pass.
- Playwright (communicate-everyday-talk.spec.ts, QA server): 7 of 7 pass.
- Screenshots at 1366 and 390, light and dark: no sideways overflow, no console errors. Read the images and fixed the setup column width (wider, so people chips wrap less).
- Start flow in QA: the loading state appears with the input kept; the AI call fails in QA with "Add a model profile in Settings > AI", shown in the error alert with the input kept, at both widths.
- Saved feedback (seeded in QA data for qa028): shown below the composer at both widths.

## What I did not verify
- Filled chat, AI replies, feedback, "Run it again", and the clear confirm. QA has no working model and chat is not stored, so these run only from code reading.
- Screen reader and full keyboard walk-through; contrast was not measured.
- Phone layout with a long conversation (8 turns) and the feedback block.
- The hard-talk plan link (`?plan=`) prefilled path, which the spec does not cover.

## Shared requests
- FeaturePage: on phones it stacks `children` before `aside`, so a page that needs setup first cannot use it. I used my own two-column grid instead. A prop or an order option would help apps like this one.
- Nothing else needed; I did not edit any shared file.

## Ideas considered (not built)
- Voice practice and a live coach hint per turn: the second needs a model call on every turn, and voice needs new infrastructure. Parked.
- Chosen instead: the run-again loop (cheap, no new AI call, uses feedback the person already has).

## Open decision for the owner
- Saved feedback is only kept if the person presses Save. Should the conversation be offered for saving too? That touches stored data, so I did not change it.
