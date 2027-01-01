# Challenges: design

This file describes how Challenges looks and behaves. The project rules are in `webui/AGENTS.md` (section "UI and UX rules").

## Layout on desktop

- **Form and result**: the shell shows the form first; once there is a result, the result page takes the screen. The shell is the explainer layout (`webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`).
- **Form**: one card, with the topic field, the "Tune the challenges" panel, the submit button, and the AI note.
- **Result**: a tab bar ("All challenges", "Kept (N)") across the full width, then the content of the chosen tab.
- **All challenges**: one card per challenge, stacked. Each card has a keep box and title at the top, the task, the answer panel, then the folded criteria and hints.
- **Kept**: a numbered list of cards, with the export buttons in a row above.

## Layout on a phone

- **Two pages**: the form, and the result. The submit button sticks to the bottom of the screen while the form is open.
- **Choice buttons**: arranged in a grid of two, three or four columns, one row each, with buttons at least 44 pixels tall.
- **Copy and check buttons**: full width on phones.
- **Tabs**: the tab bar is 48 pixels tall on phones.
- **Remove** on the Kept tab: shows only its icon; its text is hidden for screen readers only.

## Patterns and where they appear

- **Choice group**: a label and a row of rounded pill buttons. The selected one is filled. Used for type, level and time in the Tune panel.
- **Folded panel** ("Tune the challenges"): a native disclosure with a one-line summary of the current choice.
- **Count slider**: a labelled slider with the value shown as text ("N challenges").
- **Challenge card**: a card with a keep box (a circle that fills when kept), the title, badges (type, level, estimate), the task, and actions.
- **Badges**: small outline or secondary badges for type, level and estimated time.
- **Answer panel**: a text area, a check button and a hint line. The check result is a bordered, lightly tinted box with criteria, each with a check or cross icon.
- **Step-up offer**: a primary-tinted box with one line and a button, shown only after a pass.
- **Folded disclosures**: "Success criteria" and "Hints" (hints open only when stuck).
- **Kept card**: a card with a title, badges, the task, a done checkbox, and a minutes field. A done card has a muted background.
- **Two-tap confirm**: "Reset", "Tap again to reset".

## Colour roles

- **Primary action**: "Give challenges", "Check my answer", the selected choice pill, the kept circle, the passed icon. Tokens: primary.
- **Success or pass**: the "Passed" line uses the primary colour (the app uses the primary token for a pass, not the success token). The "Met" mark is also primary.
- **Not there yet**: the cross icons and the "Not there yet" line. Tokens: destructive.
- **Step-up offer**: primary border and primary tint.
- **Muted text**: hints, notes, the status line's secondary parts, the AI notes. Tokens: muted-foreground.
- **Done card**: a muted, translucent background.

## Type and spacing

- Field text is 16 pixels on phones and tablets.
- The topic field is 44 pixels tall on phones and tablets (`h-11`).
- Cards are spaced by a small gap (about 12 pixels).
- The challenge title is semibold at base size.

## Interaction rules

- **Keep**: a checkbox with a visible circle; the label "Keep [title]" is read by screen readers. The circle shows the focus ring through the peer selector.
- **Answer check**: "Check my answer" is disabled while the answer is empty or a check is running. Ctrl or Cmd with Enter submits from the answer box.
- **Status**: "Checking your answer" is announced in a hidden live line. The status line of the Kept tab is a live region.
- **Errors**: destructive alerts with `role="alert"` (for runs, saves and checks).
- **Pass is a step up, not a penalty**: a fail offers "Check again" and the hints; it never removes anything. The code comment in `AnswerPanel.tsx` states this intent.
- **Two-tap reset**: "Reset" asks for a second tap within 4 seconds (`RESET_CONFIRM_MS`) when there is content. The confirm label does not name what will be lost.
- **Hints**: folded so they do not give the answer away ("Open only when you are stuck").
- **Reduced motion**: the chevron and spinners respect `motion-reduce` and `motion-safe`.

## Exceptions to `webui/AGENTS.md`

The screen carries an "Adopted design (design-lab, 2026-12-30)" comment. Its stated differences:

- **Setup is a topic and one action**, with the other choices behind a "Tune" summary, so the main action is never far down the page. Reason in the code: keep the main action close.
- **A passed check offers a harder challenge** as the next step, and the result shows a progress line. Reason in the code: a step up after a pass.

Not an exception: the AI notes, the two-tap reset, and the 44-pixel touch targets follow `AGENTS.md`.
