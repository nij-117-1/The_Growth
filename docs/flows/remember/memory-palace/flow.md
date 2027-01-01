# Memory Palace: flow

## Pages in order

1. **Palace list**: `/remember/memory/palace`, no palace open. Your palaces, or the empty state.
2. **Palace form**: same page. Opened by "New palace", "Start with …", or "Edit".
3. **Walk**: same page. Opened by "Train · N items". Stop by stop, then recall, then result.

Branches:

- Empty list → "Start with "My flat"" (opens the form filled in) or "New palace" (opens a blank form).
- Form → Save palace → list, with "Saved <name>."
- Form → Cancel → list.
- List → Train → walk.
- List → Edit → form.
- List → Delete → two taps ("Tap again to delete <name>") → list, with "Deleted <name>.".
- Walk → "Back to my palaces" (after a result or from the walk) → list.
- Walk result → "Walk again" → a new walk on the same palace (page 3); "Edit this palace" → form.
- Save failed on the form → the typed text stays.

---

## Page 1: Palace list

### Identity

- Route: `/remember/memory/palace`.
- Source: `webui/src/app/(authenticated)/remember/memory/palace/page.tsx`. Component: `PalaceGym.tsx`.
- Server component that reads the palaces and the level; `PalaceGym` is a client component.
- Browser title: "Memory Palace | Memory Drills".

### Purpose

Keep your palaces in one list and start a walk on one.

### Layout regions

1. Back link "Memory Drills".
2. Header: heading, one-line blurb, and a pill with the level and walk size.
3. "How the technique works" collapsible box.
4. Palace list: each palace with its name, its stops as chips, and its last walk. Buttons: Train, Edit, Delete.
5. "New palace" button (or the form, when open).
6. Empty state when there are no palaces.

### On-screen text

- Back link: "Memory Drills".
- Heading: "Memory Palace".
- Blurb: the drill's description from `exercises.ts`: "Save a route you know well, place items along it, then walk it again to recall them."
- Pill: "Level N · walks up to N items".
- Technique box: "How the technique works". Body: the drill tip from `exercises.ts`.
- Empty state title: "You have no palace yet". Text: "A palace is a route you know well, such as the way through your flat. Place one item at each stop, then walk it back."
- Empty state buttons: "Start with "My flat"" and "New palace".
- Each palace: "Train · N items" (N is the smaller of the stop count and the walk size), "Edit", and the delete button.
- Delete button: "Delete", then after one tap "Tap again to delete <name>".
- Last walk line: "Last walk: X of Y in the right place" or "Not walked yet".
- Limit tooltip (when 20 palaces exist, on the disabled "New palace" button): "You can keep up to 20 palaces. Delete one first."
- Form heading: "New palace" or "Edit palace".
- Form fields:
  - Label "Name", placeholder "My flat".
  - Label "Places along your route, one per line (3 to 20)", with a live hint under it.
- Form buttons: "Save palace" (or "Saving…") and "Cancel".
- Save messages: "Saved <name>." Failure: "Your palace could not be saved. Your text is still here, so try again."
- Delete messages: "Deleted <name>." Failure: "The palace could not be deleted. Try again."

### States

- **Empty**: "You have no palace yet" state with its two buttons.
- **Loading**: `palace/loading.tsx` shows "Loading your palaces…".
- **Error**: the drill's error screen ("Could not load Memory Drills"). Nothing is lost.
- **Saving**: "Saving…" on the button; the form stays open.
- **Save error**: the message above; the typed name and places stay in the form.
- **Limit reached**: "New palace" is disabled and its tooltip names the limit.

### Actions

- Start with "My flat": opens the form with a sample name and five places (Front door, Shoe rack, Sofa, Kitchen sink, Bed). Nothing is saved until Save palace.
- New palace: opens a blank form.
- Save palace: saves. No confirm.
- Cancel: closes the form. Typed text is lost.
- Train: starts a walk on that palace.
- Edit: opens the form filled with the palace.
- Delete: two taps. The first tap changes the label; the second deletes.

### Data on this page

See [data.md](data.md).

---

## Page 2: Palace form

The form is part of page 1. It is opened from the list.

### Identity

- Same route as page 1.

### Purpose

Create or change a palace's name and stops.

### Layout regions

1. Heading ("New palace" or "Edit palace").
2. Name field.
3. Places field (one per line) and the hint.
4. Buttons.

### On-screen text

See page 1 for the heading, labels, hint, and buttons.

### States

- **Validation error**: the message from the server (for example, too few places). The typed text stays.
- **Saving**: "Saving…".

### Actions

- Save palace, Cancel (see page 1).

---

## Page 3: Walk

### Identity

- Same route as page 1. Opened by Train.
- Component: `PalaceWalk.tsx`.

### Purpose

Walk the route, picture each item at its stop, then type the items back in order.

### Layout regions

1. Section labelled "Walking <name>".
2. Stop counter and progress bar (Stop N of M).
3. The current stop: its name and the item to picture.
4. Buttons: Previous stop, Next place (or Recall the items).
5. When recalling: the heading, a line about order, the numbered stops with one text field each, and the check button.
6. After checking: the result page.

### On-screen text

Stop phase:
- Counter: "Stop N of M in <name>".
- Progress bar label: "Stops placed".
- Stop label: "Place".
- Picture prompt: "Imagine a giant <item> right here. Make it move, make a noise, get in your way."
- Buttons: "Previous stop", "Next place" (or "Recall the items" on the last stop).

Recall phase:
- Line: "Go in the same order. Leave a place blank if you cannot see it."
- One field per stop, labelled with the stop name.
- Empty answer: "Nothing typed yet. Press the button again to see the answers anyway."
- Button: "Check my answer".

Result phase:
- Score line: "N of N in the right place".
- Each mark: "Right", "Missed", or "Missed. You typed “<text>”".
- Level change: "Up to level N.", "Down to level N.", or "Staying at level N." (with ", the top level" at level 10).
- Save status: "Saving this walk…", "Saved to this palace's history." Failures: "This round could not be saved." and "This walk could not be kept on the palace." Each with "Try saving again".
- Buttons: "Walk again", "Edit this palace", "Back to my palaces".

### States

- **Empty answer**: the warning line; a second press checks anyway.
- **Saving**: "Saving this walk…".
- **Save error**: the messages above; the result stays on screen.
- **Success**: the result and "Saved to this palace's history.".

### Actions

- Previous stop: goes back one stop. Disabled at the first stop.
- Next place: goes to the next stop. No confirm.
- Recall the items: starts the recall, with the clock.
- Check my answer: scores the walk in order, saves the last walk and the round. No confirm.
- Walk again: a new walk on the same palace.
- Edit this palace: opens the form for it.
- Back to my palaces: returns to page 1.

### Data on this page

See [data.md](data.md).
