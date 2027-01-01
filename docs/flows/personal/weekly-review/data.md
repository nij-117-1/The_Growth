# Weekly Review: data

## Stored records

### 1. Weekly review (per user, "growth.weekly-reviews")

- **Storage:** the per-user data file "growth.weekly-reviews" in the app data folder under the user-data area (`DATA_DIR/user-data`, or `USER_DATA_DIR` if set), inside the folder for the signed-in username.
- **Owner key:** the username from the session.
- **Written:** on each save (one per week) and each delete.
- **Order:** newest week first. One review per week.
- **Capacity:** 260 reviews.

Fields:

- **week:** text, "YYYY-MM-DD", the Monday of the week. Required. Set by the server from the week chosen on screen. Only this week or last week can be saved.
- **wentWell:** text, up to 2000 characters after trimming spaces. May be empty. Set by the person.
- **blocked:** text, up to 2000 characters after trimming spaces. May be empty. Set by the person.
- **changeNext:** text, up to 2000 characters after trimming spaces. May be empty. Set by the person. The change that the next week asks about.
- **updatedAt:** text, an ISO time. Required. Set by the server at save.
- **lastChangeDone:** text. One of "" (not answered), "yes" ("Done"), "partly" ("Partly"), "no" ("Not yet"). Set by the person on the following week.

A save needs at least one of the three text answers filled in.

### 2. Facts the page reads (not stored here)

The page reads these to build the recap and the highlights. It writes nothing to them.

- **My Path:** the active path's goal and checkpoint counts, and the sessions finished in the week (from the My Path data and the Today record).
- **Mind Gym:** the days with practice attempts or practice log entries in the week, counted once per day.
- **Milestones:** the milestones achieved in the week, by achievement date.
- **Promises:** the promises and goals completed in the week, by completion date (from the promise-land record; see `../promise-land/README.md`).

### 3. Activity entries

- This page does not write activity entries.

## Example

> Example (made-up values): a review for the week starting "2026-12-28" with wentWell "Practised speaking three times", blocked "Late meetings pushed study to midnight", changeNext "Study for 20 minutes before work", updatedAt "2027-01-01T09:00:00.000Z", lastChangeDone "partly". On the following week, the change check shows "Week of 28 Dec 2026, you chose: “Study for 20 minutes before work”" with "Partly" marked.

## Lifecycle

- **Created:** on the first save for a week.
- **Changed:** replaced when the same week is saved again (the updatedAt time changes).
- **Deleted:** one week at a time from the earlier-weeks list (two taps). The current week's review can be replaced but not deleted from this page.
- **Exported:** not from this page.
- **Old records:** the list keeps 260 reviews. Entries without a valid week are dropped on the next save.

## Links to other apps' data

- **My Path** and **Mind Gym**, **milestones**, and **promises** supply the recap (read only).
- **Today** reads whether a review is due (the due rule in `lib/reviews.ts`). The Today page is not documented in this folder.
- **My Growth** reads the saved reviews through the growth data loader (`lib/data.ts`).
- **Growth agent** reads the reviews through the growth data loader.
