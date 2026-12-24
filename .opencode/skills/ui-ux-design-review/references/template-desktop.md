# Desktop template (laptops and monitors, 1024 px and up)

Use this when designing, building, or reviewing a screen for desktop browsers. Its phone twin is `template-mobile.md`; the section numbers match so the two can be compared side by side.

How to use it:
1. Copy section 1 into the design brief and fill it in.
2. Use the section 2 skeletons as reference when they help. They are examples, not a menu: a different layout is fine if it passes section 7.
3. Keep the cheat sheet and sections 3 to 6 open while building.
4. Run section 7 before calling the work done. Use section 8 for a review.

Contents: 0 Cheat sheet, 1 Screen brief, 2 Layout skeletons, 3 Rules, 4 Component patterns, 5 States, 6 Keyboard and pointer, 7 Acceptance checklist, 8 Review report, 9 Large and small desktop notes

## 0. Cheat sheet
| Topic | Number or rule |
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
Primary action:    <exactly one, styled stronger than all others>
Secondary actions: <visible; overflow for the rest>
Information:       Always visible: <...> | On demand (drawer, tab, expand): <...>
Density:           comfortable | compact (power users, many rows)
Keyboard map:      <shortcuts needed; see section 6>
States needed:     idle, loading, empty, error, no results, partial, success
Data volume:       typical <n>; worst case <10k rows, very long names, zero rows>
Windows to check:  1024, 1280, 1366x768, 1440, 1920; sidebar open and closed; 125% and 150% scaling
```

## 2. Layout skeletons
Widths are guides. Adapt, do not copy blindly.

### 2A. App shell (sidebar, top bar, content)
```
+----------+---------------------------------------------------------+
| Logo     |  Page title                      [Search]  [Help] [User]|  Top bar 48-64 px
|----------+---------------------------------------------------------+
| Home     |                                                         |
| Projects |   Content area (scrolls on its own)                     |
| Reports  |   Max width set per page type (cheat sheet)             |
| Settings |                                                         |
|          |                                                         |
| [<<]     |                                                         |  Collapse control; remember the choice
+----------+---------------------------------------------------------+
 240-280 px   Remaining width. Content width shrinks when the sidebar is open.
```
Names in the sidebar, the page title, and the tab must match.

### 2B. Two-pane tool (inputs left, result right)
```
+------------------------+--------------------------------------------+
| Inputs (sticky)        | Result                                     |
| [Field]                |  Empty state: what this does + an example  |
| [Field]                |  Loading: named step, [Stop]               |
| [Options v]            |  Done: output, [Copy] [Download] [Retry]   |
|                        |                                            |
| [  Generate  ]         |                                            |  Pane scrolls inside itself so the
+------------------------+--------------------------------------------+  button is never cut off.
  360-420 px              Remaining width, text capped at ~65ch
```

### 2C. List and detail (master-detail)
```
+--------------------+-----------------------------------------------+
| [Search       ][+] | Item title                      [Edit] [..]   |
| (All)(Open)(Done)  |------------------------------------------------|
|--------------------| Tabs: Overview | Activity | Files              |
| > Item A           |                                                |
|   Item B           |  Detail content                                |
|   Item C           |                                                |
+--------------------+-----------------------------------------------+
  List 320-400 px, own scroll     Detail fills; list and detail are linkable
```

### 2D. Data table page
```
+-----------------------------------------------------------------------+
| Orders                                              [Export] [+ New]  |
| [Search          ] [Status v] [Date v] [More filters]   Clear filters  |  Filters visible, count of matches
|-----------------------------------------------------------------------|
| [ ] Name       Status     Owner        Updated v          [columns]  |  Sticky header; sortable; resizable
| [ ] Row ...                                              ...          |  Row hover is a bonus, not the only cue
| [ ] Row ...                                                           |
|-----------------------------------------------------------------------|
| 3 selected: [Assign] [Archive]                       < 1 2 3 ... >    |  Bulk bar replaces the footer when selecting
+-----------------------------------------------------------------------+
```
Row click opens a detail drawer on the right (about 480 px) or a detail page. Keep sort, filter, and page in the URL.

### 2E. Dashboard grid
```
+-----------------------------------------------------------------------+
| Overview                                  [Date range v] [Compare v]  |
| +--------+ +--------+ +--------+ +--------+                            |
| | KPI    | | KPI    | | KPI    | | KPI    |   4 cards, one number each |
| +--------+ +--------+ +--------+ +--------+                            |
| +---------------------------------+ +-------------------------------+ |
| | Chart (2/3 width)               | | Top items (1/3 width)         | |
| +---------------------------------+ +-------------------------------+ |
+-----------------------------------------------------------------------+
```
Charts have titles, units, a table or text alternative, and do not rely on colour alone.

### 2F. Form or settings page
```
+----------+------------------------------------------+
| Sections | Profile                                   |
| Profile  | Name       [                  ]           |  Single column, labels above or left-aligned
| Security | Email      [                  ]           |  Width about 480-640 px
| Billing  |                                            |
| Danger   | [Cancel]                    [Save changes] |  Sticky save bar when the form is long
+----------+------------------------------------------+
```
Destructive settings sit in their own section, away from routine controls, with named confirmation.

### 2G. Detail page with a right rail
```
+-----------------------------------------------+--------------------+
| Title                         [Primary action] | Properties         |
| Tabs: Overview | History | Comments            | Owner     Ana      |
|------------------------------------------------| Status    Open     |
| Main content (reading width)                   | Due       12 Mar   |
|                                                | Related            |
+-----------------------------------------------+--------------------+
```

### 2H. AI workbench (history, conversation, context)
```
+-----------+----------------------------------------+---------------+
| History   | Conversation                           | Sources/Files |
| > Chat 1  |  Answer streams here                   | [x] doc.pdf   |
|   Chat 2  |  [Copy][Regenerate][Edit][Report]      | Model: <name> |
|           |                                        | Data sent: ...|
|           | [ Ask anything...        ] [Send/Stop] |               |
+-----------+----------------------------------------+---------------+
```
The input stays visible while generating. Cancel sits next to the button that started the work.

### 2I. Dialogs and command palette
```
Dialog (only for a decision or short task):        Command palette (Ctrl/Cmd+K):
+------------------------------+                    +------------------------------+
| Delete "Weekly plan"?    [x] |                    | > search commands...         |
| This cannot be undone.       |                    | Recent                       |
|        [Cancel] [Delete]     |                    |  Go to Projects              |
+------------------------------+                    |  New booking                 |
 Focus moves in, is trapped, returns on close.      +------------------------------+
```

## 3. Rules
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
Mark each item Pass, Fail, or Not checked.
- [ ] Checked at 1024, 1280, 1366x768, 1440, and 1920, sidebar open and closed, at 125% and 150% scaling.
- [ ] The primary action is visible without scrolling at 1366x768.
- [ ] Sticky panes are height-capped and scroll inside themselves.
- [ ] Prose is capped at about 65 characters per line.
- [ ] Every action works by keyboard; focus is visible; tab order is logical; no traps.
- [ ] Escape closes overlays; focus returns to the trigger.
- [ ] Nothing important depends on hover.
- [ ] Names match across sidebar, tab, and page title.
- [ ] Loading, empty, no-results, error, and permission states exist and were seen.
- [ ] Tables handle zero, one, and thousands of rows; long values truncate with a full-value alternative.
- [ ] Selected item, filters, sort, and page are in the URL.
- [ ] Contrast 4.5:1 for text and 3:1 for controls in light and dark themes; state is not colour alone.
- [ ] Focus is not hidden behind sticky headers (WCAG 2.4.11).
- [ ] Drag actions have single-pointer alternatives.
- [ ] State what was not tested (for example Firefox, Windows scaling, screen readers).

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
