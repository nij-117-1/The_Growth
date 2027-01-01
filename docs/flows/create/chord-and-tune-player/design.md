# Chord and tune player: design

## Layout on desktop

- **Column**: one standard column, capped at 48 rem, centred.
- **Top to bottom**: back link, heading and blurb, the playback card, then the "Your music" card.
- **Playback card**: the block row across the card, the speed choice and the Play or Stop button with the Repeat checkbox beside it, then any error line.
- **"Your music" card**: the tab choice, the typing field across the full width, the key buttons in a row that wraps, the skipped line, the examples (when the line is empty), and Clear and Put back.
- **Fit at 1366 by 768**: not measured. The two cards are in one column and may need scrolling on a short window.

## Layout on a phone

- **Column**: full width.
- **Blocks**: wrap onto more lines. Each block is at least 56 pixels high.
- **Examples**: wrap onto more lines, and their text can run to two lines.
- **Key buttons**: wrap onto more lines, each at least 44 pixels square.
- **Typing field**: 44 pixels high, with text at 16 pixels so the phone does not zoom when it is focused.

## Patterns

- **Block**: a small bordered button with two lines: the name (bold) and the note names (small). The sounding block has a primary background and primary-foreground text. It highlights on hover and on keyboard focus.
- **Blocks list**: an ordered list, so the order is read out.
- **Segmented choice**: the shared `Choices` control for the tab and the speed.
- **Checkbox**: a native checkbox for Repeat, with a label beside it.
- **Typing field**: a single-line text field with a visible label above it.
- **Key buttons**: outlined buttons in a named group.
- **Example buttons**: outlined buttons with the label in normal text and the line in a monospaced font.
- **Empty state**: a short muted sentence under the card heading, with the example buttons.
- **Alert**: destructive text with the alert role.

## Colour roles

- **Primary action**: Play (or Stop while playing), and the selected tab or speed chip.
- **Current block**: the primary background with primary-foreground text.
- **Secondary action**: the outlined key buttons, examples, and Put back.
- **Clear**: a ghost button, so it is available but quiet.
- **Error**: destructive text for the sound message and the skipped line.
- **Muted text**: the note line, the block note names, and the empty-state sentence.

All colours are theme tokens.

## Type and spacing rules

- **Heading of the playback card**: base size, semibold.
- **Block name**: large semibold text. **Block note names**: extra small text.
- **Example line**: monospaced, extra small.
- **Field text**: 16 pixels (`text-base`), with a 44-pixel height (`h-11`).
- **Buttons**: 44 pixels high (`h-11`) on Play, the key buttons, the example buttons, and Clear.
- **Spacing**: gaps of 2, 3, and 4 units in the cards.

## Interaction rules

- **Destructive actions**: none. Clear is not confirmed because it can be undone at once with Put back, and nothing is deleted from storage.
- **Stop on change**: changing the text, the tab, the speed, Repeat, or using an example stops playback first, so the sound always matches the screen.
- **Keyboard**: Enter in the typing field plays the line. Every other control is a native button, checkbox, or radio, so Tab and Enter or Space work. The tool adds no shortcuts.
- **Screen readers**: each block's name is "Hear NAME"; the sounding block is marked as the current step. The skipped line is a status region. The field has a label.
- **Reduced motion**: the tool has no animation of its own.
- **Focus**: every control shows a visible focus ring from the shared styles.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Adopted design**: the file header says "Adopted design (design-lab, 2026-12-30)". It differs on purpose, and the code gives these reasons:
  - The typed line is shown as a progression strip of chord blocks with their note names.
  - The block that is sounding lights up.
  - A block can be tapped to hear that chord alone.
  - Repeat loops the progression for practice along.
  - Put back undoes Clear.
  - Examples fill the empty line, and Enter plays.
  - The typed input, the chord pad, and Play and Stop are unchanged.
- **No other exceptions**: no hard-coded colours are used in this file.
