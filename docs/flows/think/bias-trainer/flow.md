# Bias Trainer: flow

## Order of pages

1. `/think/bias`: the only page. It moves through stages on one screen:
   - **Set up**: the field of interest and the bias choice. Two start buttons.
   - **Answer**: the situation is shown, with the gut answer box. The trap is not yet shown.
   - **Revealed**: the bias name, the answer, the trap, the rational path, the tip, and the verdict buttons.
   - **Review**: a past round, opened from the record. Shows the revealed view.

Branches:

- "Reveal without answering": goes to the revealed view without a gut answer. Nothing is saved.
- "Play a written example": goes to the answer stage with a fixed scenario. No model call.
- A scenario request fails: the alert offers "Play a written example instead".
- A save fails: the alert shows "Your round was not saved. Try again." (or the server's message), and "Try saving again" appears on the revealed view.
- The record cannot be read: the record panel shows "Your record could not be loaded. Nothing was changed." when there are no rounds.

---

## Page: Bias Trainer

**Identity**

- Route: `/think/bias`.
- Source: `webui/src/app/(authenticated)/think/bias/page.tsx`, with `webui/src/features/practice/bias-inoculator/components/pages/BiasInoculatorPage.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think/bias`.
- Server component for the route; the page component is a client component.

**Purpose**

- Train the person to notice a bias in a situation, by committing to a gut answer before the explanation.

**Layout regions**

1. Header: title and a one-line description.
2. Draft status line (shared control).
3. Stage (left, wide): the set-up form, the answer form, or the revealed round.
4. Record panel (right, narrower): the person's tally and past rounds.

**On-screen text**

Source: `BiasInoculatorPage.tsx` unless noted.

- Page title: "Bias Trainer". Back link: "← Think" (from the route page).
- Description: "Read a situation, commit to your gut answer, then see the trap. You judge whether it got you."
- Set-up form:
  - Field label: "Your field of interest". Placeholder: "e.g. Trading, Dating, Engineering". Error: "Field of interest is required" (from the schema).
  - Legend: "Which bias?". Chips: "Surprise me", then "Anchoring", "Availability", "Confirmation", "Sunk cost", "Framing".
  - Hint: "With Surprise me the bias stays hidden, and you can try to name it." and, when a bias is suggested, " Worth practising next: {bias}."
  - Buttons: "Give me a scenario" and "Play a written example".
  - Note: "AI scenarios send your field of interest and the chosen bias to the AI model, and can be wrong. Written examples send nothing. Your answers are saved to your account and are not sent to the model."
- Busy (while writing): "Setting the trap: the AI is writing a scenario for your field…". Button: "Stop waiting".
- Failure: the message from the action. Button: "Play a written example instead".
- Answer stage:
  - Situation heading: "The situation". Caption: "Written example" or "AI-generated", followed by " · Training: {bias}" when the bias is not hidden.
  - Gut answer label: "Your gut answer". Placeholder: "The first thing you would do or say, and why".
  - Error: "Write your answer first, even a few words."
  - Legend: "How sure are you? (optional)". Chips: "A guess", "Fairly sure", "Certain".
  - Legend (hidden bias only): "Which bias is at play? (optional)". Chips: the five bias names.
  - Button: "Lock in and reveal".
  - Buttons: "Reveal without answering", "Change field or bias".
- Revealed view (`BiasInoculatorResult.tsx`):
  - Caption: "Written example" or "AI-generated, so check the reasoning.".
  - Heading: "The bias: {name}".
  - Guess line (when a guess was made): "You named it correctly." or "You guessed {name}.".
  - Disclosure: "The situation".
  - Answer box: heading "Your answer", with the sureness after a dot.
  - Trap box: heading "The pull of the trap".
  - Sections: "The rational path", "Use it next time".
  - Verdict (only when a gut answer exists): "Did the trap pull your answer?" Buttons: "Yes, it got me" and "No, I saw through it". Status: "Saving…" or "Added to your record.".
  - Retry (after a failed save): "Try saving again".
  - Next button: "Next scenario" (AI), "Another example" (written), or "Back to training" (review).
  - "Change field or bias" (not in review).
  - Copy and Download controls: "Copy", "Copied", "Download", "Copied to clipboard", "Could not copy. Use Download instead." (shared).
- Record panel (`BiasRecord.tsx`):
  - Heading: "Your record".
  - Alert (when the record cannot be read): "Your record could not be loaded. Nothing was changed."
  - Per bias: the name, then "saw through {n} of {m}", "not judged", or "not tried".
  - Empty text: "Answer a scenario and it is kept here, so you can see which traps still get you."
  - Disclosure: "Past rounds ({n})". Each row: "{bias} · Got me", "{bias} · Saw through", or "{bias} · Not judged", with the date and the field.
  - Delete button: a trash icon. First tap shows "Delete?" in a red style. Second tap deletes. Labels: "Delete {summary}", and "Confirm delete: {summary}" after the first tap.

**States**

- Empty (new person): the set-up form, with the hint and no record rows. The record says "Answer a scenario and it is kept here...".
- Loading (AI scenario): the busy line "Setting the trap…" with "Stop waiting". The field stays filled in.
- Loading (saving a verdict): "Saving…" on the verdict line. The buttons are disabled.
- Error (scenario failed): the alert with the message and "Play a written example instead". The set-up form is kept.
- Error (save failed): the alert "Your round was not saved. Try again." (or the message returned). "Try saving again" appears on the revealed view.
- Error (record not readable): the record panel's alert.
- Success (revealed): the revealed view, with a verdict line and "Added to your record.".

**Actions**

- "Give me a scenario": validates the field, then writes a scenario (AI). With "Surprise me" the bias is hidden.
- "Play a written example": opens a written example. The bias is taken from the chosen chip, or chosen for the person when "Surprise me" is on.
- "Stop waiting": stops the wait in the browser. The server may still finish.
- "Lock in and reveal": requires a gut answer. Saves the round with the answer, sureness, and guess, and opens the revealed view.
- "Reveal without answering": opens the revealed view without an answer. No verdict buttons show, and nothing is saved.
- "Change field or bias": returns to the set-up form. The open round is dropped, not saved.
- "Yes, it got me" / "No, I saw through it": records the verdict and saves the round.
- "Next scenario" / "Another example": writes or opens the next one. For "Another example", an untried bias is chosen first.
- Past round (record row): opens the round for review. The review view has "Back to training".
- Delete (two taps): deletes a past round.

**Data on this page**

- The draft of the form and the open round (kept in this browser), the record (kept on the server). See `data.md`.
