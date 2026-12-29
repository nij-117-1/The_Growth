# Accessibility guide (EAA, EN 301 549, WCAG 2.2 AA)

## When it applies
- Target WCAG 2.2 AA. EN 301 549 V4.1.1 adopts WCAG 2.2, but the version currently cited in the Official Journal may still reference WCAG 2.1 (see "Time-sensitive facts" in `SKILL.md`). State which one was used in the report.
- The EAA has applied to covered consumer-facing products and services since 28 June 2025. Check whether this product is in scope (e-commerce, consumer banking, e-books, communications services, and similar) and whether the microenterprise exemption applies. If it is not, report findings as good practice, not legal gaps.

## Checks
Numbers are WCAG success criteria. This list covers what most often fails; it is not the whole standard.
- **Text alternatives and media:** images and icon buttons have names, decorative images are hidden (1.1.1); audio and video have captions or transcripts (1.2).
- **Structure:** real headings, lists, tables, and labels (1.3.1); sensible reading order (1.3.2); both orientations (1.3.4); autocomplete on personal fields (1.3.5).
- **Colour and size:** colour is not the only signal (1.4.1); text contrast 4.5:1, large text 3:1 (1.4.3); controls and focus indicators 3:1 (1.4.11); text resizes to 200% (1.4.4); no two-way scrolling at 320 CSS px (1.4.10); text spacing can be increased without loss (1.4.12); hover and focus popups can be dismissed and hovered (1.4.13).
- **Keyboard:** everything works by keyboard with no trap (2.1.1, 2.1.2); single-key shortcuts can be changed or turned off (2.1.4); skip to content (2.4.1); logical focus order (2.4.3); visible focus (2.4.7), not hidden behind sticky bars (2.4.11).
- **Time and motion:** time limits can be extended (2.2.1); moving content can be paused (2.2.2); nothing flashes more than three times a second (2.3.1).
- **Pointer and touch:** dragging has a simple alternative (2.5.7); targets are at least 24 by 24 CSS px or spaced (2.5.8); the accessible name includes the visible label (2.5.3).
- **Wayfinding:** page titles (2.4.2), clear link text and labels (2.4.4, 2.4.6), page language (3.1.1), consistent navigation, naming, and help (3.2.3, 3.2.4, 3.2.6).
- **Forms:** labels and instructions (3.3.2); errors named in text with a suggested fix (3.3.1, 3.3.3); confirm or undo for important submissions (3.3.4); no retyping the same information (3.3.7); login works with paste and password managers, without memory or puzzle tests (3.3.8).
- **Assistive technology:** custom controls expose name, role, and state (4.1.2); status messages, including streamed AI replies and save notices, are announced (4.1.3).
- **Also:** consent banner and privacy settings meet the same bar; a covered service has an accessibility statement.

## How to test
1. Run an automated checker (for example axe or Lighthouse) on each main page and state, including dialogs, errors, and empty states. It finds only part of the problems.
2. Complete each main journey with the keyboard only.
3. Check at 320 px width and at 200% zoom, in light and dark themes.
4. Try the main journey with a screen reader if one is available.

## What counts as a pass
- Pass: checked by hand on the running app, not only by a tool.
- A clean automated scan alone is Partial.
- Screen reader behaviour that was not tried is Not checked.

## Needs counsel
Whether the EAA applies, any exemption or disproportionate-burden claim, and the statement wording.
