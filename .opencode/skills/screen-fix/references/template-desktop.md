# Desktop template (laptops and monitors, 1024 px and up)

Use this when designing, building, or reviewing a screen for desktop browsers. Its phone twin is `template-mobile.md`; the section numbers match so the two can be compared side by side.

How to use it:
1. Copy section 1 into the design brief and fill it in.
2. Treat the numbers, rules, and component patterns below as defaults. Depart from them with a reason; accessibility requirements (WCAG) stay firm.
3. Project rules (`AGENTS.md`, design standard, existing components) win over any default here. Keep the cheat sheet and sections 3 to 6 open while building.
4. Run section 7 before calling the work done. Use section 8 for a review.

Contents: 0 Cheat sheet, 1 Screen brief, 2 Layout, 3 Rules, 4 Component patterns, 5 States, 6 Keyboard and pointer, 7 Acceptance checklist, 8 Review report, 9 Large and small desktop notes

## 0. Cheat sheet
Starting values, not pass marks. Only WCAG figures are requirements.

| Topic | Starting value |
|---|---|
| Test widths | 1024, 1280, 1366x768, 1440, 1920. Also at 125% and 150% display scaling, with the sidebar open and closed |
| Reading width | 45 to 75 characters per line (about `65ch`). Cap prose even when the pane is wider |
| Content width | Forms about 480 to 640 px. Settings and article pages about 720 to 960 px. Dashboards use the full width up to about 1440 px, then centre |
| Two-pane tool | Inputs 360 to 420 px on the left, output fills the rest |
| Sidebar | 240 to 280 px expanded, 56 to 72 px collapsed |
| Top bar | 48 to 64 px |
| Grid | 12 columns, gutters 16 to 24 px, spacing scale 4, 8, 12, 16, 24, 32, 48 |
| Click target | Pointer targets 32x32 or more, with 24x24 as the WCAG 2.2 AA floor. Keep dense controls at least 24 px apart from their neighbours' edges |
| Sticky regions | Cap their height to the visible area so the submit button is never cut off at 1366x768 |
| Text | Body 14 to 16 px, line height 1.5. Contrast 4.5:1 text, 3:1 controls |
| Keyboard | Visible focus ring, logical tab order, Enter and Ctrl or Cmd+Enter to submit long forms, Escape closes overlays |
| Hover | An enhancement only. Anything a tooltip says must also be available without hover |

## 1. Screen brief (fill in)
```
Screen:            <name>
Primary task:      <one sentence>
User and usage:    <role; daily power user or occasional; how many items they handle>
Entry / exit:      <how they arrive> / <where they go next>
Primary action:    <usually one; say why if more>
Secondary actions: <visible; overflow for the rest>
Information:       Always visible: <...> | On demand (drawer, tab, expand): <...>
Density:           comfortable | compact (power users, many rows)
Keyboard map:      <shortcuts needed; see section 6>
States needed:     idle, loading, empty, error, no results, partial, success
Data volume:       typical <n>; worst case <10k rows, very long names, zero rows>
Windows to check:  1024, 1280, 1366x768, 1440, 1920; sidebar open and closed; 125% and 150% scaling
```

## 2. Layout
Start from the task and the chosen concept, not from a stock layout. Conventional examples are in `layout-examples.md` if a reference helps. Any layout is fine if it passes the accessibility and usability items in section 7.

## 3. Rules (defaults unless required by WCAG)
1. **Use the width for parallel views,** not for stretched copies of the phone layout. Two panes, a right rail, or a list beside a detail.
2. **Cap line length** for prose. Wide screens need a maximum content width, centred beyond it.
3. **Sticky panes need a height cap.** Make the input pane scroll inside itself so the submit button is visible at 1366x768 and at 125% to 150% scaling.
4. **Keyboard first.** Every action works without a mouse. Visible focus rings, logical order, no traps. Show shortcut hints ("Ctrl+Enter to generate").
5. **Persistent navigation is fine,** but one name per concept across sidebar, tab, and page title. Two things with the same name that mean different things is a bug.
6. **Hover and tooltips are enhancements.** Anything they say is also available without hover.
7. **Check the whole range,** 1024 to 1920, with the sidebar open and closed, because content width is smaller than the viewport.
8. **Density is a decision.** Offer compact mode for power users only when there is a clear need, and keep targets at 24 px or more.
9. **Resizing and long content.** Long names truncate with a tooltip and an accessible full value. Tables and panes survive 10,000 rows and one-character values.
10. **Deep links.** Selected item, tab, filters, sort, and page are in the URL so the view can be shared and restored.
11. **Do not trap the user in modals.** Prefer drawers and inline editing for rich tasks.

## 4. Component patterns
| Component | Use on desktop | Avoid |
|---|---|---|
| Navigation | Sidebar (collapsible), or top bar for 5 or fewer destinations | Three competing nav systems with no clear role each |
| Table | Sticky header, sortable, filterable above 10 rows, resizable columns, bulk actions, row detail drawer | Horizontal page scroll, hover-only row actions |
| Tabs | For peer views of one object, in a consistent place | Tabs that load unrelated pages |
| Dialog | A decision or short task only | Long content or multi-step flows |
| Popover and menu | Anchored to the trigger, closes on Escape and outside click, arrow-key navigation | Menus that open off-screen |
| Select | Radio or segmented control for 3 to 5 options. Searchable combobox for long lists | A dropdown for two options |
| Form | Single column, grouped fields, inline validation on blur or submit | Placeholder as the only label, errors only at the top |
| Toast | Non-critical confirmation, dismissible, pausable | Toast as the only place an error appears |
| Empty state | What this area is for, plus a primary action or example | A blank panel |
| Bulk edit and undo | Undo toast for reversible actions | Confirm dialogs for everything |

## 5. States
| State | Show | Do not |
|---|---|---|
| Loading | Skeletons matching the layout. Keep stale data visible while refreshing, with a quiet indicator | Blank panes or layout jumps |
| Empty | Purpose, primary action, and an example or template | A decorative card with no action |
| No results | Say which filters are active, with "Clear filters" | "No data" with no way out |
| Error | Plain cause, a retry, and what is preserved | Raw errors or a lost form |
| Partial | Show what loaded; inline retry for the rest | Failing the whole page |
| Permission denied | Say what is missing and who can grant it | A generic 404 |
| Success | Confirmation where the user is looking, and the next step | Silent success |

## 6. Keyboard and pointer
Fill in a shortcut map for the screen. Keep to platform conventions and never override browser shortcuts.
```
Action              Keys                    Also available by
Submit              Ctrl/Cmd+Enter          [Generate] button
Close overlay       Escape                  [x] button
Search              /  or  Ctrl/Cmd+K       Search field
Next / previous     j / k  or Arrow keys    Pagination
Select row          Space                   Checkbox
Open row            Enter                   Click
```
- Every shortcut has a visible hint and a mouse alternative.
- Drag and drop (reorder, upload) also has a single-pointer alternative such as buttons or a file picker (WCAG 2.5.7).
- Right-click menus are never the only way to reach an action.
- Pointer targets are 24x24 or more; prefer 32x32 for frequent controls.

## 7. Acceptance checklist
Mark each item Pass, Fail, Not checked, or Not applicable. Pass means you saw it.

**Required.** A Fail is a finding.
- [ ] Every action works by keyboard; focus is visible and not hidden behind sticky areas; no traps.
- [ ] Overlays close with Escape and return focus to the trigger.
- [ ] Nothing important is available only on hover.
- [ ] Contrast is 4.5:1 for text and 3:1 for controls in every theme; state is not colour alone.
- [ ] Targets are at least 24x24 or well spaced; drag actions have a single-pointer alternative.
- [ ] The page reflows at 200% zoom without clipping.
- [ ] Errors keep what was typed and say what to do.

**Defaults.** Report a Fail only if you can say what it costs the user on this screen.
- [ ] The main action is easy to find and reachable on a short laptop window.
- [ ] Works across the window widths its users have, including a half-screen window.
- [ ] Prose is a comfortable line length.
- [ ] Names match across navigation, tabs, and page titles.
- [ ] Loading, empty, no-results, error, and permission states exist where they can happen.
- [ ] Lists and tables cope with zero, one, and very many rows and long values.
- [ ] Views worth sharing or returning to can be linked.

## 8. Review report (desktop)
```
# Desktop review: <screen or flow>
Primary task: <one sentence>      Windows checked: <list>

| # | Tag | Severity | What the user experiences | Fix | File |
|---|-----|----------|----------------------------|-----|------|
| 1 | [Desktop] | High / Medium / Low | ... | ... | path:line |

Prioritized changes: <ordered, each with the file or component>
Not verified: <list>
```
Tag findings that affect both layouts as [Both] and put them in whichever report comes first.

## 9. Large and small desktop notes
- **1024 to 1279 px:** the sidebar should default to collapsed or become a drawer. Two panes shrink to narrower inputs and remain side by side. Do not let tables force page-level scroll.
- **1920 px and wider:** keep the maximum content widths in the cheat sheet. Use the extra space for a right rail or a third pane, not wider lines of text.
- **Ultra-wide and multi-window:** support a narrow window (a user may snap the browser to half a screen), and avoid layouts that break between 1024 and 1279 px.
- **Zoom:** at 200% zoom a 1280 px window behaves like 640 px. The layout must reflow instead of clipping (WCAG 1.4.4 and 1.4.10).
- **Touch laptops:** do not assume a mouse. Keep targets finger-friendly on screens that report touch.
