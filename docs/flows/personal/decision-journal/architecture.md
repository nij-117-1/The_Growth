# Decision journal: architecture

## Parts

- **Route page** `webui/src/app/(authenticated)/personal/decisions/page.tsx` (server, `force-dynamic`): checks the session, reads the person's decisions, gives today's date key, and renders the page header and the journal.
- **Journal** `webui/src/features/gym/decisions/components/Journal.tsx` (client): holds the form state and the message line; groups the decisions into "Ready to check", "Waiting for their date" and "Checked"; shows the empty state with the example.
- **Write form** `components/DecisionForm.tsx`: the choice, expectation, sureness, check date, and the two optional fields behind a disclosure. Also holds the example draft.
- **Decision card** `components/DecisionCard.tsx`: one decision with its expectation, its optional details, its result (if checked), the check form (when ready), and the delete button.
- **Review form** `components/ReviewForm.tsx`: records what really happened and the outcome.
- **Calibration** `components/Calibration.tsx`: the summary of checked decisions (shown from three checks).
- **Server actions** `webui/src/features/gym/decisions/actions.ts`: add, review, delete. Each validates the owner and the input.
- **Store** `webui/src/features/gym/decisions/lib/store.ts`: reads and updates the decisions file.
- **Rules** `lib/decisions.ts` (types, labels, limits, normaliser) and `lib/sections.ts` (grouping and calibration). Pure.
- **Shared two-tap delete** `webui/src/features/gym/progress/components/ConfirmButton.tsx`: the two-tap delete button.
- **Shared empty state** `webui/src/features/common/components/states.tsx` (`EmptyState`).

## Server and browser split

- The **server** validates each entry (text length, sureness, date format), owns the decisions file, and records the activity entries.
- The **browser** groups decisions by today's date, keeps the form state, and shows the server's messages. Today's date is passed from the server so server and browser agree.
- Why it matters: "ready to check" depends on the date. Because the date comes from the server when the page loads, a page left open past midnight does not update its groups until reloaded.

## Request path

```
Open /personal/decisions
  → server: validateIdentity → readDecisions → dateKey(today)
  → Journal(decisions, today) → groups and calibration computed in the browser

Save decision
  → DecisionForm → Journal: crypto.randomUUID() + form → addDecisionAction (server)
  → zod check (choice, expectation, sureness 50–99, check date)
  → validateIdentity → updateDecisions (add at the top; max 200; same id → no change)
  → recordSession("gym:decision:<id>", "Decision written down")
  → revalidate /personal/decisions → form cleared, "Saved." shown

Check what happened
  → ReviewForm → reviewDecisionAction (server)
  → zod check (id, what, outcome) → updateDecisions (set result)
  → recordSession("gym:decision-check:<id>", "Decision checked")
  → decision moves to "Checked" after the page refresh; notice "Check saved. It moved to Checked."

Delete
  → ConfirmButton → deleteDecisionAction → updateDecisions (remove)
  → removeActivity for both keys
```

## Connections to other apps

- **Activity log** (`features/activity-log/lib/store.ts`, through `recordSession` in `features/gym/progress/lib/store.ts`): entries "Decision written down" and "Decision checked", area "mind", source "gym", proof "self". See [Activity log](../activity-log/README.md).
- **Think hub**: the back link goes to `/think`. No data is shared.
- **Promise Land**: a separate list for goals and promises; no data is shared. See [Promise Land](../promise-land/README.md).

## AI and external calls

- No AI model is called. The page says "No AI reads it." The actions file says text stays on the server.
- No external service is called.
- eu-compliance-review: personal reflections are stored (choices, expectations, reasons, and outcomes). Not sent to a model. Review retention and export before adding any model call.
