# 80/20 Topics: data

## Records the app reads or writes

- **Topic lists**
  - Storage: a JSON file in the learner's user data folder: `<user data>/<username>/pareto-topics-lists.json` (the namespace is `pareto-topics-lists`, from `PARETO_LIST_NAMESPACE` in `options.ts`). The user data folder is `USER_DATA_DIR` when set, otherwise `user-data` under `DATA_DIR`.
  - Owner key: the signed-in username, set by the server from the session.
  - Write frequency: on create, each tick, each details save, each find-more run, and each delete.
- **New-list draft**
  - Storage: browser local storage, key `learning.pareto-topics.draft.v1` (from `PARETO_DRAFT_KEY`).
  - Owner key: the browser.
  - Write frequency: each form change until the list is made.

## Fields of the form (`ParetoFormValues`)

- **field**: text. "Field or subject". The subject to learn. Set by the person or by an example or a hand-off.
- **goal**: text. "Your goal". What the learner wants from the field, in their own words. Default "Do the core work".
- **level**: text. "Level to achieve". One of the presets `beginner`, `intermediate`, `advanced`, or the learner's own words. Default `beginner`.
- **instructions**: text. "Instructions (optional)". Extra notes for the model. Optional.

## Fields of a topic (`ParetoTopic`)

- **kept**: true or false. Ticked by the person ("Keep {topic}"). Default false.
- **title**: text. Set by the model.
- **why**: text. Why the topic matters. Set by the model.
- **keyIdeas**: list of text. Set by the model.
- **workShare**: number or empty. A rough percent of the day-to-day work the topic covers, set by the model; empty when the model gave no estimate. The coverage bar is the total of the ticked topics' shares, capped at 100.

## Fields of a result (`ParetoResult`)

- **topics**: list of topics.
- **skipForNow**: list of text. The areas that can wait.
- **coachNote**: text. A short note from the model.

## Fields of a saved list (`ParetoList`)

- **id**: text. Set by the server on create.
- **form**: the form values the list was made from (kept so "Find more topics" reuses them).
- **result**: the result above.
- **createdAt**: ISO date text, set on create.
- **updatedAt**: ISO date text, set on each change.
- **masterSubjectId**: optional text. The subject the list was saved under. Missing on older lists.

## Example (made-up values, labelled Example)

```
{
  "id": "example-list-1",
  "form": { "field": "Home electrics", "goal": "Do simple jobs safely", "level": "beginner", "instructions": "" },
  "result": {
    "topics": [
      { "kept": true, "title": "Example topic: isolating a circuit", "why": "Example reason.", "keyIdeas": ["Example idea"], "workShare": 30 }
    ],
    "skipForNow": ["Example area that can wait"],
    "coachNote": "Example coach note."
  },
  "createdAt": "2027-01-01T09:00:00.000Z",
  "updatedAt": "2027-01-01T09:05:00.000Z",
  "masterSubjectId": "example-subject"
}
```

## Lifecycle

- **Created:** when the topics come back from the model; the list is saved at that point.
- **Changed:** ticks, details saved, and find-more runs (kept topics stay; unticked topics can be replaced when details are saved, as the message "Unticked topics were replaced." says).
- **Deleted:** "Delete this topic list?" confirm removes the list.
- **Exported:** Copy and Download make Markdown in the browser; nothing is stored.
- **Draft:** kept in the browser until the list is made.

## Links to other apps' data

- None stored. The Study daily link and the Next Topics hand-off pass a name in the link only.

## Open questions

- The exact rule for which unticked topics are replaced is stated in the message; the code path was read in part only.
