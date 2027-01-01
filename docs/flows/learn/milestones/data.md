# Milestones & Portfolio: data

## Records the app reads or writes

- **Milestone list**
  - Storage: a JSON file in the learner's user data folder: `<user data>/<username>/milestones.json` (namespace `milestones`, from `NAMESPACE` in `features/learning/milestones/lib/store.ts`). The user data folder is `USER_DATA_DIR` when set, otherwise `user-data` under `DATA_DIR`.
  - Owner key: the signed-in username, set by the server from the session. Milestones are filtered to the current master subject when read.
  - Write frequency: each add, edit, status change, move, delete, and evidence change.
- **Suggestions and the path offer**: not stored. They are built on each request and shown in the browser until accepted.

## Fields of a milestone (`Milestone`)

- **id**: text. Set by the server when added.
- **title**: text. Set by the person or accepted from a suggestion.
- **skill**: text. "Skill". The skill the level-up belongs to, in the learner's words.
- **treeId**: optional text. The id of a linked skill tree (Skill Architect).
- **nodeId**: optional text. The id of one root skill in that tree.
- **criterion**: text. "What you can do". The observable "can do" statement. Starts with "Can …" in the placeholder.
- **verification**: one of `self-check` ("Self-check"), `coach` ("Coach sign-off", kept only for older records), `test` ("Test or quiz"), `portfolio` ("Portfolio piece"). "Verified by". The AI may choose only self-check, test, or portfolio.
- **status**: one of `not_started` ("Not started"), `working` ("Working on it"), `achieved` ("Achieved"). Set by the person.
- **achievedAt**: ISO date text, empty unless the status is achieved. Set by the server when marked achieved.
- **order**: whole number, lowest first. Set by the server; changed by the move actions.
- **evidence**: a list of evidence items (below).
- **masterSubjectId**: optional text. The subject the milestone belongs to.
- **createdAt** and **updatedAt**: ISO date text. Set by the server.

## Fields of an evidence item (`Evidence`)

- **id**: text. Set by the server.
- **kind**: one of `note` ("Note"), `link` ("Link"), `reflection` ("Reflection").
- **text**: text. The note or reflection text; for a link, an optional label.
- **url**: optional text. Only for links; must be an http or https address.
- **createdAt**: ISO date text.

## Fields of a milestone draft (`MilestoneDraft`)

- **title**, **skill**, **criterion**, **verification**, and optional **treeId** and **nodeId**. The dialog's fields, before they are saved.

## Fields of a suggestion (`MilestoneSuggestion`)

- All draft fields, plus **why** (text: why this step comes here) and **difficulty** (whole number from 1 to 5).

## Example (made-up values, labelled Example)

```
{
  "id": "example-milestone-1",
  "title": "Example: draw a head from three angles",
  "skill": "Drawing",
  "criterion": "Can draw a head in proportion from three angles",
  "verification": "portfolio",
  "status": "achieved",
  "achievedAt": "2027-01-01T09:00:00.000Z",
  "order": 1,
  "evidence": [
    { "id": "example-evidence-1", "kind": "reflection", "text": "Example reflection.", "createdAt": "2027-01-01T09:00:00.000Z" }
  ],
  "masterSubjectId": "example-subject",
  "createdAt": "2026-12-20T09:00:00.000Z",
  "updatedAt": "2027-01-01T09:00:00.000Z"
}
```

## Lifecycle

- **Created:** when a milestone is added or accepted from a suggestion.
- **Changed:** edits, status changes, moves, and evidence added or removed. Marking achieved can add a reflection in the same write.
- **Deleted:** Delete milestone removes it and its evidence. Remove evidence removes one item.
- **Exported:** the portfolio can be copied, downloaded, or printed as Markdown or through the browser print dialog; nothing is stored by the export.
- **Old records:** milestones saved before master subjects have no `masterSubjectId`; `coach` may appear on older records.

## Links to other apps' data

- Optional links to a Skill Architect tree and one of its skills (`treeId`, `nodeId`). See [platform pages](../../shared/platform-pages-a/README.md).
- Reads the current master subject and its kind.

## Open questions

- The path offer's stored fields (`loadPathOffer`) were not read in full.
- The exact limits on title and criterion length were not read.
