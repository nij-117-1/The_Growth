# Trends & Latest News: design

## Layout

### Desktop (1366 by 768 and wider)

- One column of content inside the shared explainer shell. The form sits in one short column that fits a 1366 by 768 window, and the result appears beside or below it, as the shell decides.
- Time window buttons: four across.
- Topic chips: wrap in a row; on large screens they use a smaller height.

### Phone

- Time window buttons: two across.
- Chips wrap onto new lines; they do not scroll sideways.
- Buttons and inputs are at least 44 pixels tall. The shared Learn layout raises text size to 16 pixels on tablets and landscape phones to stop iOS zoom on focus.
- The shell offers "View last result" and "New query" buttons to move between the form and the result.

## Patterns

- **Form card:** topic field, chip group, segmented choice buttons (time window), a checkbox card (Latest news only), and a submit row with the data note. Used here only.
- **Chip:** one-tap topic choice. Used here for recent topics or examples.
- **Segmented buttons with `aria-pressed`:** time window, one selected at a time.
- **Result card:** the summary card and a list of story cards.
- **Empty state:** icon, title, explanation, and one example button.
- **History list:** shared control (`ResultHistory`).

## Colour roles

- **Primary action:** the submit button, and the border and light fill of the selected time window.
- **Secondary surface:** card and border colours for chips, checkboxes, and story cards.
- **Muted text:** hints, dates, and the note line under the form.
- **Note box:** a muted background with a normal border (the note for no stories or a failed summary).
- **Disabled:** the reduced-opacity state while a search runs.

## Type and spacing

- Headings for the result: 18 pixels semibold (`text-lg`); section headings 14 pixels semibold.
- Small captions: 12 pixels in the muted colour.
- Vertical rhythm: 12 to 16 pixels between blocks.

## Interaction rules

- Searching is one tap on Find latest news, or one tap on the example button. No search runs on typing alone.
- Time window and chip taps do not search, so the learner can set up several options before running.
- Clear history uses a two-tap confirm ("Tap again to clear all").
- Story links open in a new tab (`target="_blank"`). The code does not add extra text to say so; this was not checked with a screen reader.
- The time window buttons use `aria-pressed`; the chip and window groups have a group role and a label.
- Focus rings are visible on buttons, chips, and links.
- Motion: the selected-state colours use a colour transition. Reduced-motion handling was not verified in the code read.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Single narrow form column, not a two-column screen.** The source comment says this is the "adopted design (design-lab, 2026-12-30)" and that the form "fits a 1366x768 screen". The reason given is that the form fits one short column on a small laptop screen.
- **Chips are smaller on large screens.** The chip height is 44 pixels on phones and 32 pixels from the large breakpoint up. The reason is not given in the code; the touch target rule of 44 pixels still applies on phones.
- **Example button on the empty state** is a one-tap search. AGENTS.md asks for "one primary action per view", and this empty state has the example button as its only action, so it complies.
