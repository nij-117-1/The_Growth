# Mobile template (phones 320-639 px, tablet notes in section 9)

Use this when designing, building, or reviewing a screen for phones. Its desktop twin is `template-desktop.md`; the section numbers match so the two can be compared side by side.

How to use it:
1. Copy section 1 into the design brief and fill it in.
2. Treat the numbers, rules, and component patterns below as defaults. Depart from them with a reason; accessibility requirements (WCAG) stay firm.
3. Project rules (`AGENTS.md`, design standard, existing components) win over any default here. Keep the cheat sheet and sections 3 to 6 open while building.
4. Run section 7 before calling the work done. Use section 8 for a review.

Contents: 0 Cheat sheet, 1 Screen brief, 2 Layout, 3 Rules, 4 Component patterns, 5 States, 6 Input, gestures, and keyboard, 7 Acceptance checklist, 8 Review report, 9 Tablet notes

## 0. Cheat sheet
Starting values, not pass marks. Only WCAG figures are requirements.

| Topic | Starting value |
|---|---|
| Test sizes | 320x640, 360x800, 390x844, 844x390 (landscape), 768x1024 (tablet) |
| Touch target | 44x44 CSS px minimum for primary controls (Apple 44 pt, Material 48 dp). WCAG 2.2 AA floor is 24x24 |
| Gap between targets | 8 px or more. Never put a destructive control beside a frequent one |
| Text | Body and inputs 16 px or more (smaller makes iOS zoom on focus). Line height 1.5 |
| Spacing scale | 4, 8, 12, 16, 24, 32. Screen padding 16. Card gap 12. Section gap 24 |
| Bars | Top bar 56 px. Bottom nav 56 px plus the safe-area inset. Sticky action bar about 64 px |
| Navigation | 3 to 5 bottom items. One primary action per screen |
| Viewport | `width=device-width, initial-scale=1, viewport-fit=cover`. Never disable zoom. Use `dvh` or `svh`, not `vh` |
| Contrast | 4.5:1 for text, 3:1 for icons and control borders |
| Performance | On a mid-range phone with Fast 4G: LCP 2.5 s or less, INP 200 ms or less, CLS 0.1 or less |
| Overflow | `scrollWidth <= document.documentElement.clientWidth` (not `innerWidth`) and nothing clipped, at every size from 320 px |

## 1. Screen brief (fill in)
```
Screen:            <name>
Primary task:      <one sentence that a one-handed user can finish>
User and context:  <who, where, interrupted often?, poor network?>
Entry / exit:      <how they arrive> / <where they go next>
Primary action:    <usually one; say why if more>
Secondary actions: <at most two visible; the rest go in a menu or sheet>
Content priority:  Above the fold: <...> | Below: <...> | Behind a tap: <...>
Inputs:            <field, keyboard type, required or optional>
States needed:     idle, loading, empty, error, offline, success (strike out any that do not apply, with a reason)
Data volume:       typical <n>; worst case <long names, 500 rows, zero rows>
Devices to check:  320x640, 360x800, 390x844, 844x390 (add 768x1024 if tablets matter)
```

## 2. Layout
Start from the task and the chosen concept, not from a stock layout. Conventional examples are in `layout-examples.md` if a reference helps. Any layout is fine if it passes the accessibility and usability items in section 7.

## 3. Rules (defaults unless required by WCAG)
1. **One column.** Labels above fields. No side-by-side fields narrower than about 150 px.
2. **Thumb zone.** Put primary actions in the lower half when practical. Avoid critical actions in the top corners.
3. **Targets.** Size and gap from the cheat sheet. Enlarge the hit area with padding, not by enlarging the icon.
4. **Navigation.** More than 4 or 5 siblings: use a dropdown, a bottom sheet, or a scrollable segmented control with a visible overflow cue. Never leave a clipped row with no hint. Show where the user is and how to go back.
5. **Chrome budget.** Top bar, sub-navigation, and bottom bar together must leave most of the screen for content at 390x844 and 360x640.
6. **Safe areas and height.** Use `viewport-fit=cover` and `env(safe-area-inset-*)` for fixed bars. Use `dvh` or `svh` for full-height layouts and avoid nested scroll containers that trap the page.
7. **Keyboard.** The focused field stays visible (`scroll-margin`, `scrollIntoView`). A sticky composer or submit bar must not cover it. Use the right `type`, `inputmode`, `autocomplete`, and `enterkeyhint`.
8. **Result after action.** After submit, bring the result or its loading state into view. Never leave it below the fold.
9. **No hover.** Do not hide required information in tooltips or hover states. Icon-only buttons need an accessible name, and a visible label when the meaning is not obvious.
10. **Long forms.** Required fields first, optional ones collapsed, submit always reachable, progress saved on failure.
11. **Heavy content.** Lazy-load charts, editors, PDF, and maps. Responsive images with a reserved aspect ratio. No autoplay with sound.
12. **Motion.** Respect `prefers-reduced-motion`. Keep transitions short and purposeful.

## 4. Component patterns
| Component | Use on mobile | Avoid |
|---|---|---|
| Navigation | Bottom nav (3 to 5), or top bar with a menu sheet | A desktop sidebar squeezed in, hamburger-only for 3 items |
| Tabs | 2 to 4 tabs, or a segmented control | A tab row clipped with no overflow cue |
| Table | Card list (one card per row) or a scroll container with a sticky first column and a visible cue | Full-width table that scrolls the whole page |
| Dialog | Bottom sheet or full-screen page for anything with inputs | Centred modal taller than the screen |
| Select | Native select, or a sheet with a searchable list for long lists | Custom dropdown that opens off-screen |
| Date and time | Native pickers | Typing dates with no format hint |
| Toast | Short confirmation above the bottom nav, dismissible, `role="status"` | Toast as the only place an error appears |
| Confirmation | Name the object ("Delete Weekly plan?"). Prefer undo for reversible actions | A generic "Are you sure?" |
| Search | Sticky field, recent searches, clear button | Search hidden behind an icon on a search-first screen |
| Carousel | Visible next-item cue, tap alternatives for every swipe | Swipe-only actions or auto-advancing content |

## 5. States
Every screen that loads or changes data needs these. Design them first, not last.
| State | Show | Do not |
|---|---|---|
| Loading | Skeleton that matches the layout. Disable the trigger the moment it is pressed | A blank screen, or a spinner for content that has a known shape |
| Empty | One line on what the screen is for, plus an action or example | A tall decorative illustration that pushes the action off screen |
| Error | Plain cause, what to do, and a retry that keeps the user's input | Raw error text or a dead end |
| Offline | Saved data with a banner. Queue actions when it is safe | Silent failure |
| Partial | What loaded, plus an inline retry for the rest | Hiding everything because one part failed |
| Success | Confirmation where the user is looking, and the next step | A toast that disappears before it can be read |

## 6. Input, gestures, and keyboard
- Every gesture has a single-tap alternative (WCAG 2.5.7). That covers swipe to delete, drag to reorder, and pull to refresh.
- Do not fight the browser back swipe or page scroll with horizontal carousels. Set `touch-action` deliberately.
- Set `autocomplete`, `inputmode`, and `enterkeyhint` so the right keyboard opens and the Next and Done keys behave.
- Allow paste and password managers. Avoid cognitive-test-only login (WCAG 3.3.8).
- Support landscape. Do not lock orientation.
- Support text zoom to 200% and a 320 px reflow width with no clipping.

## 7. Acceptance checklist
Mark each item Pass, Fail, Not checked, or Not applicable. Pass means you saw it.

**Required.** A Fail is a finding.
- [ ] No sideways page scroll or clipped content at 320 px wide.
- [ ] Zoom is allowed, and text at 200% is not clipped.
- [ ] Targets are at least 24x24 or well spaced.
- [ ] The focused field is not hidden by a sticky bar or the keyboard.
- [ ] Every gesture has a single-tap alternative; orientation is not locked.
- [ ] Contrast is 4.5:1 for text and 3:1 for controls; state is not colour alone.
- [ ] Icon buttons have names; focus is visible; dialogs trap and restore focus.
- [ ] Errors keep what was typed and say what to do.

**Defaults.** Report a Fail only if you can say what it costs the user on this screen.
- [ ] Main touch targets are around 44x44.
- [ ] Input text is at least 16 px, so iOS does not zoom on focus.
- [ ] The main action is easy to reach with a thumb.
- [ ] Loading, empty, error, and offline states exist where they can happen.
- [ ] Every theme was looked at on a phone.
- [ ] Long names, many items, and no items were tried.
- [ ] Heavy parts load late and the layout does not jump.

## 8. Review report (mobile)
```
# Mobile review: <screen or flow>
Primary phone task: <one sentence>      Readiness: Ready | Usable with issues | Not ready
How tested: <sizes, browser, throttling> or "code review only, not verified on a device"

| # | Tag | Severity | What the phone user experiences | Fix | File |
|---|-----|----------|----------------------------------|-----|------|
| 1 | [Mobile] | Blocker / Major / Minor | ... | ... | path:line |

Top fixes in order: <3 to 5, each with effort S, M, or L>
Not verified: <list>
```
Rule: any Blocker means "Not ready". Otherwise any Major means "Usable with issues". For a deeper audit of an existing page, use `mobile-fix`.

## 9. Tablet notes (640 to 1023 px)
- Portrait tablets can keep the phone layout with larger padding and a maximum content width of about 640 px. Do not stretch single-column forms edge to edge.
- Landscape tablets (and 768 px and up) can use list and detail side by side, with the list about 320 to 380 px wide.
- Targets stay touch-sized. Hover is still not reliable.
- Replace the bottom navigation with a rail or sidebar from about 768 px if there are more than 5 destinations. Keep the same names and order as the phone layout.
- Check split-screen and keyboard-open states, which shrink the viewport sharply.
