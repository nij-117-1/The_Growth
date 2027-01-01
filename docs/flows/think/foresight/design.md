# Foresight Trainer: design

## Layout

Desktop
- Set-up view: a narrow column (about 2xl) for the steps and the set-up card. From the large breakpoint, the progress panel sits beside it when there is finished work.
- Scene view: a wide column (about 6xl). The scene board has the scene rail and scene text, the options and draft, and the feedback area. "Story so far" is a collapsed disclosure at the bottom.

Phone
- Steps stack one above another. The set-up card is full width. The scene board stacks: scene, options, draft, then feedback.
- Touch targets in the header and the progress list are at least 44 pixels tall on phones (`h-11`), and shrink to 36 or 32 pixels from the small breakpoint.

## Patterns

- **Step list** (`ol` with three items): "How a scene works" on the set-up view. Numbered circles with the step text.
- **Form card** (`Card` with padding): the set-up card, with the "Options" disclosure inside.
- **Options panel** (disclosure "Options"): skill, role, setting, difficulty, length, and stakes. Closed by default, so the form is one press to start.
- **Example buttons**: "Or try one:" followed by three buttons that fill the situation field.
- **Option cards**: the scene's options, each selectable. One option is selected at a time, and "Something else" opens the own-option field.
- **Scene rail** (`SceneRail.tsx`): a row of scene numbers. The current scene and past scenes are marked.
- **Feedback panel** (card with `aria-label` "Coach feedback"): scores, then sections, then "Go deeper" as a disclosure.
- **Progress panel**: counts and averages in small stat boxes, then the "Recent" list with "View {title}" buttons.
- **Two-step confirm**: "Commit decision" and the "Clear" control (via the shared draft bar) need a second tap.

Where each appears
- Set-up form and "Options": the set-up view only.
- Scene board, feedback, and "Story so far": the scene view only.
- Reality check: after a commit.
- Report: after the last commit.
- Progress panel: the set-up view, when finished scenarios exist.

## Colour roles

- **Primary action**: the filled primary button ("Start scenario", "Commit decision").
- **Selected option**: a primary-tinted ring and border, with a light primary background on the selected option.
- **Warning**: the offline notice uses a warning border and a warning-tinted background.
- **Error**: the destructive text colour in a paragraph with role "alert".
- **Muted text**: captions, hints, and the "Seen coming" caption.
- **Stat emphasis**: the value in the progress panel uses the normal text colour; the labels use muted text.

## Type and spacing

- Title: about 20px on phones, 24px from the small breakpoint, bold.
- Field text: 16px on touch sizes (the shared Think layout sets this).
- Step list and notes: 14px (`text-sm`).
- Spacing: 4 units between sections; 2 units inside the step list.

## Interaction rules

- **Confirm or undo**: "Commit decision" needs a second tap and names the result ("This cannot be undone."). "New scenario" asks the browser to confirm when an unfinished scenario has work in it. "Clear finished scenarios" asks for a confirmation that names the count.
- **Progressive disclosure**: the options panel and "Story so far" and "Go deeper" are folded by default.
- **Keyboard and screen readers**: status texts use `role="status"`, errors use `role="alert"`; the feedback panel is a labelled region; the progress stat "No ticks yet" has an `aria-label`.
- **Reduced motion**: not checked in the code read for this page.
- **Stale replies**: a review or commit that finishes after the learner moved on is dropped (the page compares the scene number).

## Exceptions to webui/AGENTS.md

- The page uses a set-up card with a folded options panel, where AGENTS.md asks for one primary action per view. The primary action is still "Start scenario"; the options are folded so it is the only large action.
- The warning colour role is used for the offline notice; this is the theme's warning token, not a raw colour code.
- Layout at phone widths, the reveal of effects, and contrast were not checked in a browser.
