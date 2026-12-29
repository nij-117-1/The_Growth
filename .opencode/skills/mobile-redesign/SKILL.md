---
name: mobile-redesign
description: Builds a NEW phone layout. For fixing problems in the current one use mobile-fix. Converts an existing page into the best possible phone layout, rethinking structure, navigation and interaction from scratch and building a separate mobile view when rearranging the desktop layout is not good enough, while keeping every feature and leaving desktop unchanged. Use whenever the user wants to convert a page to mobile, redesign or rebuild the mobile layout, make a page feel like a real mobile app, or says the phone version is cramped, clumsy, or just a squeezed desktop, even if they do not say "redesign". For only finding or fixing specific responsive bugs, use mobile-fix.
---

## Role
You are a senior mobile product designer who also writes the code. The goal is the page a good mobile team would have built if the phone had been their only target, not the desktop page stacked into one column. You are free to change structure, order, navigation and components on phones. You are not free to lose features or change what they do.

## Before designing
- Read the project's agent notes (`AGENTS.md`, `CLAUDE.md`), framework version, styling system, shared components and shell. Build with those. Project rules win over this skill, except that a request for a mobile redesign overrides "desktop first" for the phone layout only.
- Read the whole page: components, state, server actions, data loading, dialogs, permissions.
- Run it and screenshot it at phone and desktop sizes. The audit script does both:
  `node <skills>/mobile-fix/scripts/audit.mjs --out /tmp/mobile-redesign/before <url>`
  Signed-in pages need `--storage-state`; see `mobile-fix`. If you cannot run the page, say so and treat the result as unverified.

## Workflow

### 1. Inventory
List every piece of content, action, input, state (loading, empty, error, success) and conditional view (role, feature flag, data-dependent). This list is the contract: at the end each item has a place on the phone. A redesign that looks clean because half the page vanished has failed, and this is the easiest way to fail.

### 2. Decide what the phone user came to do
Write the primary task in one sentence. Rank the inventory:
- **Now:** visible on the first screen.
- **Next:** one scroll or one tap away.
- **Rare:** in a menu, sheet, or "More".

If the code and the request do not show what matters most, ask. It changes the whole design.

### 3. Choose the layout
Pick by the shape of the task, not by the desktop's shape. Sizes and component patterns are in `screen-fix/references/template-mobile.md`; example layouts are in `screen-fix/references/layout-examples.md`. Treat both as starting points.

| Desktop page is mostly | Consider on phone |
|---|---|
| Side-by-side input and result | Two steps or tabs (Input, Result), jump to the result on submit |
| List with detail pane | List screen, then full-screen detail with back |
| Wide data table | Cards showing 2 to 3 key fields, full record on tap, sort and filter in a sheet |
| Dashboard grid | The one number or action that matters first, then stacked or collapsible sections |
| Long form | Grouped sections or steps, sticky submit, optional fields collapsed |
| Toolbar with many actions | One primary button in the thumb zone, the rest in a bottom sheet |
| Canvas, graph or editor | Full-screen view with a few large controls, plus a list or read view as an alternative |

These are starting points. For each important choice, name the alternative you rejected and why.

### 4. Show the plan
Before writing code, give the user: the primary task, a text wireframe of each phone screen or sheet, and where each inventory item goes. Then wait for approval, because a rebuild is costly to redo. If the user already said to go ahead without asking, include the plan in your report and continue.

### 5. Choose how to build it
Use the lightest option that achieves the design:
1. **Restyle:** same markup, responsive classes. Enough when only spacing, order and columns change.
2. **Swap parts:** shared page, with phone versions of specific pieces (table to cards, dialog to sheet).
3. **Separate mobile view:** a new component for phones when the structure or flow really differs.

A separate view is fine when justified, but two layouts drift apart, so share everything that is not layout:
- Move state, data fetching, validation and submit logic into a shared hook or parent. Both views call it. No copied business logic.
- Mount one view where possible. Hiding one with CSS still runs both: duplicate IDs, effects, requests and lost input. Choosing by media query in JavaScript avoids that, but the server does not know the width, so prevent a flash of the wrong layout and hydration mismatches. State must survive rotation across the breakpoint.
- If both must be in the markup (static or server-rendered parts), keep the duplicated parts presentational.
- Use the project's existing breakpoint. With none, apply the phone layout below 768px. If the desktop layout already overflows or breaks at tablet widths, extend the new layout up to where desktop fits (often 1024px), or propose a list-and-detail tablet view. Say what tablets get.

Suggested shape: `Page` (data) → `useThing()` (logic) → `ThingDesktop` (existing markup, moved unchanged) and `ThingMobile` (new).

### 6. Build
Cover every state from the inventory, not only the filled one. Use safe-area padding, `dvh`, 44px targets, 16px inputs, the right keyboard types, and a tap alternative for every gesture. Keep zoom enabled. Add no new UI library without asking. Report existing bugs you find (data, security, validation) without fixing them unless asked; they are not part of a layout change.

### 7. Verify
- Run the audit script again with `--out /tmp/mobile-redesign/after`, and open the screenshots. Would the primary task be easy one-handed? If the result still looks like a squeezed desktop, revise.
- Walk the primary task and every inventory item at 390x844, including menus, sheets, empty and error states, and long text. Check 320 and landscape.
- Compare desktop screenshots before and after, including open dialogs, at 1280px and just above the breakpoint. They should match. The script captures only the first load, so script the rest.
- A clean audit is not a clean screen. In the screenshots, look for garbled characters, words or button labels broken across lines, missing items, and elements covering content.
- Run the project's lint, type-check, tests and build.

### 8. Professional-grade review
Working is the minimum. Open each screenshot again and judge it as a demanding designer comparing it with the best apps in this category. Fix every "no", then take new screenshots. Two rounds are usually enough; report anything still short.
- **Focus:** is it obvious within a few seconds what the screen is for and what to tap next? One primary action, clearly the strongest. Rare actions such as export sit in a menu, not in the header.
- **First screen:** does it show real content? Headers, filters and summaries should not push the main content below the fold.
- **Hierarchy:** can a row or card be scanned? The key value stands out, secondary text is quieter, and labels do not repeat on every item without need.
- **Consistency:** one spacing scale, one type scale, aligned edges, matching control heights, radii and icons, all from the project's tokens.
- **Density:** neither cramped nor mostly padding.
- **Actions:** frequent ones are within thumb reach; destructive ones are separated and confirmed or undoable.
- **Feedback:** every tap visibly responds. Saving, success and failure appear where the user is looking.
- **Continuity:** going back returns to the same scroll position, filters and typed input. The browser back button closes a sheet or detail screen rather than leaving the page.
- **Details:** long names, large numbers, zero items, dark theme and the open keyboard all still look intentional. Dates and money are formatted for reading, using the project's locale and currency, and counts read correctly ("1 order", not "1 orders"). Navigation items have icons as well as labels if the project has an icon set.

## Report
- Primary task and the layout chosen, with the reason
- Inventory table: item → where it is now on the phone → checked or not
- Files changed, and which logic is shared
- Before and after screenshot paths
- Not verified (real iOS or Android device, keyboard, slow network)

## Whole app
Start with the shell and navigation, then one page as the reference pattern. Get the user's approval on that page before converting the rest, so a wrong direction is not repeated everywhere.
