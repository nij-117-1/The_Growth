# Job board: design

## Layout

**Desktop (1366 by 768 and wider).** The page is capped at a comfortable width. The Next step card spans the top. Below it, a wide left column holds the jobs and the applications, and a narrow right column holds the practise links and the advice. Both columns start at the top.

**Phone.** One column. The Next step card comes first, with its button beside the text on wide phones and below it on narrow ones. Then the jobs, the applications, and the right-column cards in that order. Stage counts show as a row of three, then five on wider screens.

Tabs at the top wrap onto two lines on narrow phones. Each tab is at least 44 pixels high.

## Patterns and where they appear

- **Card**: each job, the Next step, the practise and advice cards. Same border and surface everywhere.
- **Stage counts strip**: the applications list header only.
- **Folded list (details)**: "All N things left to do", "Get skills from a job advert", "After a real interview", each application's own body.
- **Form row**: the add-job form and the add-skill row (field then button). Wraps to a column on phones.
- **Two-tap button**: "Delete this job" and application "Delete".
- **Example buttons**: inside the empty state of the jobs area.
- **Summary line with a count**: the skill progress line on each job.

## Colour roles

- Primary action: the Next step button and "Save" / "Add job".
- Next step emphasis: the Next step card border uses the primary accent at reduced strength.
- Muted text: hints, counts, the privacy note and the advice text.
- Error text: save errors and load errors.
- Status text: "Saved.", "Added …", follow-up counts.
- Surface: cards and the stage counts use the card surface.

Raw colour values are not used in this app's own code.

## Type and spacing

- Page title large and bold. Section titles semibold. Body text small.
- Field text is 16 pixels on tablets in the Work area (set in `work/layout.tsx`), so phones do not zoom when a field is focused.
- Touch targets: 44 pixels for buttons, status menus, folded summaries and links.
- Vertical rhythm: space between sections is 16 to 24 pixels.

## Interaction rules

- Destructive actions use the two-tap pattern: the first tap changes the label to name the object, the second confirms. Removing a single skill has no confirm.
- Progressive disclosure: folded details for the list of open items, the advert helper, the real-interview notes and the long explanations.
- Keyboard and screen reader: every control has a visible focus ring; the status menu and the remove button have labels that name the skill; errors use the alert role; progress and saved messages use the status role.
- The Next step link is a plain link. When it names a place on this page (for example `#job-title`), it is an anchor on the same page.
- Reduced motion: the chevron in the folded list does not animate when motion is reduced.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The page carries an "Adopted design" note (design-lab, 2026-12-30). It differs on purpose from the usual rules in these ways:
  - One "Next step" card sits first on every width, with the full checklist folded under it. The reason given in the code: one clear action first.
  - Applications show a count per stage.
  - Empty states give real examples to tap.
  - Each job shows how many of its skills you can show.
  - Tabs and the other career pages are unchanged.
- Removing a single skill does not ask for a confirm, while deleting a whole job does (two taps). The code gives no reason for the difference.
