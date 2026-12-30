# 027 Flattery trainer (/communicate/flattery-trainer)

Goal: a person practises a compliment that is believed, gets honest coaching on it, and tries the same moment again with a better line. Achieved: partly. Setup was clear on desktop, but on phones the praise hooks and the coaching sat below the whole chat, the retry started with an empty box, and the flow was never stated.

## What was wrong
- Phone: "What you noticed" (the praise hooks) came after the full conversation, so the person scrolled past the chat before seeing what to praise.
- Phone: after "Finish and get coaching" the report appeared below the transcript, and focus did not move to it.
- "Try this moment again" started an empty box, so the stronger line the coach wrote was not used.
- Setup did not say what happens next (up to six lines, then coaching).
- Disabled "Finish" gave no reason.
- Loading and errors were plain text; errors had no retry (the typed line was kept, but the person had to find Send again).

## What changed
- One column on phone: praise hooks above the chat, coaching right after the last line. Desktop keeps the chat beside the side panel (the side panel is now placed with explicit grid positions).
- Focus moves to the coaching when it arrives.
- Report: "Try again with this line" starts a retry with the coach's stronger line in the box, editable, capped at the chat's 600 characters. "Start the moment fresh" is the old empty retry. Both buttons sit at the top of the report.
- Setup: one line of flow ("Pick who and how hard, chat for up to 6 lines, then get coaching and try the moment again").
- Shared `LoadingState` and `ErrorState`. Reply and coaching errors keep the typed line and offer "Try again". Setup start errors keep the choices.
- Hint under a disabled "Finish": "Send a line first, then finish for coaching."
- New `lib/retry.ts` (`suggestedLine`) with `lib/retry.test.ts`.
- Spec: one assertion for the flow line.
- Kept: `SESSION_KEY`, the stored `Session` shape, server actions, prompts, schemas, scoring, and the AI disclosure text.
- Adopted-design comment added above `FlatteryTrainerPage`.

## Verified
- `npx tsc --noEmit -p .` in webui: no errors.
- `node:test`: retry 2/2, score 2/2, schemas 24/24.
- Playwright `communicate-flattery-trainer.spec.ts` on the QA server: 5/5.
- Screenshots at 1366 and 390 (setup in light and dark; report and chat error in light, with dark chat error on phone). No sideways overflow in any shot.
- Filled states, using hand-written QA sessions ("Fake chat", "Fake report") in qa027's own QA data:
  - chat with the model error: typed line kept, "Try again" shown;
  - report on desktop and phone;
  - "Try again with this line" pre-fills the box and focuses it (phone).

## Not verified
- Dark mode for the report and the retry view.
- The setup start error on screen (same `ErrorState` as the chat error, not seen).
- Real model replies and coaching: the fake data is hand-written, and QA has no model.
- Keyboard walk-through and screen reader.
- Tablet widths.
- Contrast of white text on the primary green (see open decision).

## Shared requests
None.

## Open decisions for the owner
- The retry starts with the coach's line already in the box. It is editable and labelled as the coach's line, but some people may see it as handing over the answer. The alternative is a suggestion they copy themselves; say if you want that.
- White text on the primary green (inherited from 001): the user's chat bubbles use it too. Not changed.
- The QA account qa027 now has the two fake sessions in its QA data folder. They are not real user data.
