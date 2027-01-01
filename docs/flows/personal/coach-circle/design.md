# Coach circle: design

## Layout

**Desktop (1366 × 768 and wider).** Page capped at `max-w-6xl`. With an active path, two columns from `lg`: main column (people you coach, my coaches) on the left; side column of about 22 rem (invite form, report) on the right. The coach view uses the same split: shared path on the left, a sticky comment box on the right (`lg:sticky`, scrolls inside the panel).

**Phone.** One column in this order: title, banner, people you coach, my coaches, invite form (folded), report. The coach view shows the header, the phone-only "Write a comment" link (which jumps to the comment box), the shared path, then the comment box.

## Patterns

- **Panel**: bordered card (`rounded-xl border bg-card p-4`). Used for every block.
- **Row card**: one invitation or coach, with a name, a badge, a short state line and actions.
- **Collapsible**: the invite form folds away behind "Invite another coach" once the person has a coach; comments and confirmed steps are in native `<details>`.
- **Two-tap button**: every destructive action.
- **Notice line**: a tinted status line under the panel title after each action.
- **Progress bar**: for confirmed steps, with an accessible label.

## Colour roles

- **Primary action**: "Invite coach", "Accept", "Send comment", "Open path" (outline).
- **Invitation or new item**: primary border and primary tint on the banner and notice lines.
- **Errors**: destructive text and border (`text-destructive`, `border-destructive/40`).
- **Coach confirmed**: secondary fill on the "Confirmed" button; the check mark.
- **Muted text**: hints, dates and the "Before you invite" intro.
- **Surfaces**: `bg-card` panels; the banner uses a primary tint.

## Type and spacing

- Page title: 2xl bold. Section headings: base or lg semibold.
- Long names and goals break with `break-words`; comments keep line breaks (`whitespace-pre-wrap`).
- Space: `space-y-4` between panels, `space-y-3` inside.

## Interaction rules

- **Destructive actions**: two taps. The armed label names what will go ("Yes, end coaching with {coach}", "Remove {coach} and their {n} comments?"). Soft outline on idle two-tap buttons so they are findable on desktop.
- **Confirmation by the coach** is a toggle; the notice says what changed.
- **Invite check**: an acknowledgement box must be ticked before the invite is sent; the box lists what the coach will see.
- **Keyboard and screen readers**: status lines use `role="status"`; errors use `role="alert"`; progress uses `role="img"` with a full label; the banner link jumps to the coaching panel (`#coaching`); the comment jump uses `#your-comment`.
- **Touch targets**: 44 px on phones (`min-h-11`).
- **Reduced motion**: none needed; there is no animation on these pages.

## Exceptions to webui/AGENTS.md

- `path/coach/page.tsx` and `path/coach/view/page.tsx` each have an "Adopted design" comment (design-lab, 2026-12-30). They differ on purpose: status comes first (the invitations and each coach's progress come before the invite form); the invite form folds away once there is a coach; each coach has a progress bar and a count of new comments; phones show the same order as the desktop columns. The view adds a progress line under the title, a phone jump to the comment box, and a comment box that stays in view on desktop.
- The invite form's "Before you invite" list is a long list of warnings. It is in the form because the person must see it before they invite; this is a deliberate consent step, not a progressive-disclosure miss.
- Not checked: layout at phone widths, contrast and dark mode (reading only).
