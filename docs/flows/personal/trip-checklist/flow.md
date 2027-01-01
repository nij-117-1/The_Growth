# Trip checklist: flow

## Steps

1. **Open the page** at `/personal/trip-checklist`. The saved state is read on the server and shown at once.
2. **Tick items** in any section. The progress line and the section counts update.
3. **Follow "Next up"**: the first unticked item in display order, with **Mark done**.
4. **Add your own item** (up to 30): type it in "New item" and press **Add**.
5. **Delete your own item**: **Delete**, then **Tap again to delete this item**.
6. **Finish**: when everything is ticked, the finished message appears.
7. **Start a new trip**: **Start a new trip**, then **Tap again to untick everything**. Own items stay.
8. **Practise** (optional): "Practise lost luggage and check-in talk" opens the roleplay practice.

### Branches

- Nothing ticked and no own items: the "Next up" card shows the first fixed item.
- Everything ticked: "Next up" is hidden and the finished message is shown.
- A change fails: an error message appears with a retry button; the same change is sent again on retry.
- Own items: no items yet, the section says "Nothing added yet…".
- Unticking after finishing: removes the activity log entry.

## Page: Trip checklist

### Identity

- Route: `/personal/trip-checklist`
- Source: `webui/src/app/(authenticated)/personal/trip-checklist/page.tsx` (server). Client component `webui/src/features/practical/trip/TripChecklist.tsx`.
- Route group `(authenticated)` is not in the URL.

### Purpose

Help the person check everything needed before a trip, and keep their ticks and own items across visits.

### Layout regions

1. Header: title, a status line, and the progress bar.
2. Error notice with retry (only on failure).
3. "Next up" card (only while something is unticked).
4. Finished card (only when complete).
5. Grid of five fixed sections, then the "Your own items" section.
6. Action row: the roleplay link, and "Start a new trip".
7. Footnote about sharing across skills.

### On-screen text (`TripChecklist.tsx`)

- Title: "Trip checklist"
- Status line: "{ready} of {total} ready. Entry and safety rules differ by country: check official sources before you go."
- Progress bar label: "Trip checklist progress" (spoken as "{ready} of {total} ready").
- "Next up" label: "Next up · {section}". Button: "Mark done".
- Finished: "All {total} ready. Your trip is ready to go." and "This is saved to your activity log. Start a new trip when you travel again; your own items stay."
- Section counts: "{done} of {count}".
- Own items heading: "Your own items". Empty: "Nothing added yet. For example: “plug adapter” or “dentist reminder”."
- Add form: field label "New item" (placeholder "e.g. plug adapter"); button "Add".
- Delete (own item): "Delete", and after the first tap "Tap again to delete this item".
- Roleplay link: "Practise lost luggage and check-in talk".
- Reset: "Start a new trip", and after the first tap "Tap again to untick everything".
- Footnote: "This checklist is shared across all your skills. It is not split by skill."
- Errors: "Could not save. Try again." (server) or "Could not save. Check your connection and try again." (network). Retry button from `ErrorState`: "Try again".

### The fixed items (`webui/src/features/practical/trip/list.ts`)

Section "Documents":
- "Passport or ID is valid for the whole trip and meets the entry rules"
- "Visa or entry permit checked on an official government site"
- "Travel insurance bought and its emergency number saved"
- "Copies of documents kept apart from the originals"

Section "Money":
- "Budget written: travel, bed, food, local transport, spare"
- "Two ways to pay, kept in different places"
- "Checked card fees and whether the bank needs telling"

Section "Getting there":
- "Tickets and bookings saved so they work offline"
- "Each connection has enough time, and you know the next option"
- "Address of the first night written down, and how to get there"

Section "Health and safety":
- "Read your government's travel advice for the place"
- "Medicines in hand luggage, with rules for carrying them checked"
- "Local emergency number and your embassy contact noted"
- "Someone you trust has your plan and knows when to expect news"

Section "If something goes wrong":
- "Know how to reach the airline or operator, and that you should keep receipts"
- "Saved the number to block a lost card"
- "Key numbers written on paper in case the phone is lost"

### States

- **Loading**: none; the saved state comes from the server before the page is shown.
- **Empty**: every item unticked; "Next up" shows the first item; own items show the example note.
- **Error**: a message with a retry button; the ticks on screen are the last saved ones.
- **Success**: the change is shown; "Next up" moves on; the finished card appears when all are ticked.

### Actions

- **Tick / untick** (fixed or own item): saves at once. No confirm.
- **Mark done** (Next up): ticks that item. No confirm.
- **Add** (own item): saves a new own item of 1 to 120 characters. The field clears after a save.
- **Delete** (own item): two taps. Removes the item and its tick.
- **Start a new trip**: two taps. Clears all ticks and starts a new trip id. Own items stay. Moving focus away disarms it.
- **Practise link**: opens `/linguistic/roleplay`.

### Data on this page

See [data.md](data.md) for the saved state.
