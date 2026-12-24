# Mobile template (phones 320-639 px, tablet notes in section 9)

Use this when designing, building, or reviewing a screen for phones. Its desktop twin is `template-desktop.md`; the section numbers match so the two can be compared side by side.

How to use it:
1. Copy section 1 into the design brief and fill it in.
2. Use the section 2 skeletons as reference when they help. They are examples, not a menu: a different layout is fine if it passes section 7.
3. Keep the cheat sheet and sections 3 to 6 open while building.
4. Run section 7 before calling the work done. Use section 8 for a review.

Contents: 0 Cheat sheet, 1 Screen brief, 2 Layout skeletons, 3 Rules, 4 Component patterns, 5 States, 6 Input, gestures, and keyboard, 7 Acceptance checklist, 8 Review report, 9 Tablet notes

## 0. Cheat sheet
| Topic | Number or rule |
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
Primary action:    <exactly one>
Secondary actions: <at most two visible; the rest go in a menu or sheet>
Content priority:  Above the fold: <...> | Below: <...> | Behind a tap: <...>
Inputs:            <field, keyboard type, required or optional>
States needed:     idle, loading, empty, error, offline, success (strike out any that do not apply, with a reason)
Data volume:       typical <n>; worst case <long names, 500 rows, zero rows>
Devices to check:  320x640, 360x800, 390x844, 844x390 (add 768x1024 if tablets matter)
```

## 2. Layout skeletons
Annotations show the measurements to use. Adapt, do not copy blindly.

### 2A. App shell (top bar and bottom navigation)
```
+--------------------------------+
| Title                  [search]|  Top bar 56 px. At most 2 actions. Title = page name.
+--------------------------------+
|                                |
|   Content scrolls here         |  Padding 16. One column.
|                                |  Bottom padding = bottom nav height + 16.
|                                |
+--------------------------------+
| [Home][Tasks][ + ][Inbox][Me]  |  56 px + safe area. 3 to 5 items, icon and label,
+--------------------------------+  current item clearly marked.
```

### 2B. Searchable list
```
+--------------------------------+
| <  Projects               [+]  |
+--------------------------------+
| [ Search projects           ]  |  Sticky, 48 px field.
| (All)(Active)(Archived)  ->    |  Chips scroll sideways; fade at the edge as a cue.
+--------------------------------+
| (o) Project name            >  |  Row 56 to 72 px. The whole row is the target.
|     One secondary line         |
|--------------------------------|
| (o) Next project            >  |
+--------------------------------+
```

### 2C. Form with sticky submit
```
+--------------------------------+
| X  New booking                 |
+--------------------------------+
| Name *                         |  Label above the field, always visible.
| [                            ] |  48 px field, 16 px text.
| Email *                        |
| [                            ] |  type=email, autocomplete=email, inputmode set.
| Notes (optional)               |  Mark optional fields when most are required.
| [                            ] |  Error text sits under its field.
+--------------------------------+
| [       Save booking         ] |  Sticky bar, safe-area padded, full-width primary.
+--------------------------------+
```

### 2D. Detail screen with a primary action
```
+--------------------------------+
| <  Order #1042            [..] |  Overflow menu holds rare actions.
+--------------------------------+
| Status: Shipped   (badge+text) |  Never colour alone.
| Summary card                   |
| Items (collapsible)            |  Progressive disclosure for long content.
+--------------------------------+
| [     Track delivery         ] |  One primary action, reachable by thumb.
+--------------------------------+
```

### 2E. Bottom sheet (filters, pickers, actions)
```
+--------------------------------+
|  (page dimmed, still visible)  |
+================================+
|             ----               |  Grab handle. Tap outside or swipe down closes.
| Filter                  [Done] |
| Option row 48 px            o  |  Body scrolls. Header and action stay put.
| Option row 48 px            o  |
| [     Show 12 results        ] |  Sticky primary. Focus trapped; returns to trigger.
+--------------------------------+
```

### 2F. Dashboard stack
```
+--------------------------------+
| Today                    [..]  |
+--------------------------------+
| [KPI][KPI][KPI] ->             |  Scroll strip of small cards, edge cue.
| +----------------------------+ |
| | Card: one idea, one number | |  Cards stack in one column, gap 12.
| +----------------------------+ |
| | Chart (aspect ratio fixed) | |  Reserve space to avoid layout shift.
| +----------------------------+ |
+--------------------------------+
```

### 2G. Chat or AI composer
```
+--------------------------------+
| <  Assistant       [model v]   |  Show which model or mode is in use.
+--------------------------------+
|                 Your message   |
| Answer text streams in ...     |
| [Copy] [Regenerate] [Report]   |  Next actions on every result.
|            [ Jump to latest ]  |  Shown only if the user scrolled up.
+--------------------------------+
| [ Ask anything...       ] [>]  |  Pinned above the keyboard. [Stop] replaces send
+--------------------------------+  while running. Input stays visible.
```

### 2H. State screens
```
Empty:   icon or sketch | "No bookings yet"      | what it is for, one line | [Create booking]
Loading: skeleton blocks matching the final layout (no spinner for content)
Error:   "Could not load bookings" | cause in plain words | [Try again]  (input preserved)
Offline: banner "You are offline. Showing saved data." | actions that need a network are disabled with a reason
```

## 3. Rules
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
Mark each item Pass, Fail, or Not checked.
- [ ] No horizontal scroll at 320, 360, 390, and 844x390.
- [ ] Viewport meta present with zoom allowed; `viewport-fit=cover` if fixed bars exist.
- [ ] All primary targets are at least 44x44 with 8 px gaps.
- [ ] Body and input text is at least 16 px; no zoom on input focus.
- [ ] One primary action per screen, in the thumb zone when practical.
- [ ] The focused field is never hidden by the keyboard or a sticky bar.
- [ ] Loading, empty, error, and offline states exist and were seen.
- [ ] Every gesture has a tap alternative.
- [ ] Text at 200% zoom is not clipped.
- [ ] Light and dark themes both checked on a phone.
- [ ] Contrast 4.5:1 for text and 3:1 for controls; state is not colour alone.
- [ ] Icon buttons have accessible names; focus is visible; dialogs trap and restore focus.
- [ ] Long names, many items, and zero items tested with real content.
- [ ] Heavy components load lazily; layout does not shift as content arrives.
- [ ] State what was not tested (for example iOS Safari, a real keyboard, a slow network).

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
Rule: any Blocker means "Not ready". Otherwise any Major means "Usable with issues". For a deeper audit of an existing page, use `mobile-responsive-audit`.

## 9. Tablet notes (640 to 1023 px)
- Portrait tablets can keep the phone layout with larger padding and a maximum content width of about 640 px. Do not stretch single-column forms edge to edge.
- Landscape tablets (and 768 px and up) can use list and detail side by side, with the list about 320 to 380 px wide.
- Targets stay touch-sized. Hover is still not reliable.
- Replace the bottom navigation with a rail or sidebar from about 768 px if there are more than 5 destinations. Keep the same names and order as the phone layout.
- Check split-screen and keyboard-open states, which shrink the viewport sharply.
