# Layout examples (optional)

Read this only when you want a reference for a conventional layout, after your own concepts in Design or Experiment mode. These are examples of what commonly works, not a menu, and sizes are guides.

## Desktop

### A. App shell (sidebar, top bar, content)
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

### B. Two-pane tool (inputs left, result right)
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

### C. List and detail (master-detail)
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

### D. Data table page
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

### E. Dashboard grid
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

### F. Form or settings page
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

### G. Detail page with a right rail
```
+-----------------------------------------------+--------------------+
| Title                         [Primary action] | Properties         |
| Tabs: Overview | History | Comments            | Owner     Ana      |
|------------------------------------------------| Status    Open     |
| Main content (reading width)                   | Due       12 Mar   |
|                                                | Related            |
+-----------------------------------------------+--------------------+
```

### H. AI workbench (history, conversation, context)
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

### I. Dialogs and command palette
```
Dialog (only for a decision or short task):        Command palette (Ctrl/Cmd+K):
+------------------------------+                    +------------------------------+
| Delete "Weekly plan"?    [x] |                    | > search commands...         |
| This cannot be undone.       |                    | Recent                       |
|        [Cancel] [Delete]     |                    |  Go to Projects              |
+------------------------------+                    |  New booking                 |
 Focus moves in, is trapped, returns on close.      +------------------------------+
```

## Phone

### A. App shell (top bar and bottom navigation)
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

### B. Searchable list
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

### C. Form with sticky submit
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

### D. Detail screen with a primary action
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

### E. Bottom sheet (filters, pickers, actions)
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

### F. Dashboard stack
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

### G. Chat or AI composer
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

### H. State screens
```
Empty:   icon or sketch | "No bookings yet"      | what it is for, one line | [Create booking]
Loading: skeleton blocks matching the final layout (no spinner for content)
Error:   "Could not load bookings" | cause in plain words | [Try again]  (input preserved)
Offline: banner "You are offline. Showing saved data." | actions that need a network are disabled with a reason
```
