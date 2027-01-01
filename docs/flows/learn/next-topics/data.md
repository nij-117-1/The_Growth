# Next Topics: data

## Records the app reads or writes

- **Saved topic list**
  - Storage: a JSON file in the learner's user data folder: `<user data>/<username>/topic-suggestions-list.json` (the namespace is `topic-suggestions-list`, from `TOPIC_LIST_NAMESPACE` in `options.ts`). The user data folder is `USER_DATA_DIR` when set, otherwise `user-data` under `DATA_DIR`.
  - Owner key: the signed-in username, set by the server from the session.
  - Write frequency: each kept topic, tick, reason edit, removal, and clear.
- **Generator draft** (the form and the review)
  - Storage: browser local storage, key `learning.topic-suggestions-generator.v1` (from `TOPIC_DRAFT_KEY`).
  - Owner key: the browser.
  - Write frequency: each form change.
- **Roadmap data** (read only): the finished items are read from the Study Plan roadmaps for the current subject.
- **Suggestions before they are kept**: not stored; they live in the browser until **Add** is pressed.

## Fields of the generator form (`TopicFormValues`)

- **broaderTopic**: text, up to 200 characters. "What do you want to get better at?".
- **specificInterest**: text, up to 200 characters. "Specific interest (optional)".
- **learnedBefore**: text, up to 2,000 characters. "What you already know (optional)".
- **customUserInput**: text, up to 1,000 characters. "Anything else? (optional)".
- **topicLevel**: one of `Beginner`, `Intermediate`, `Advanced`. "Level". Default `Intermediate`.
- All text fields are set by the person.

## Fields of a suggestion (`TopicRecommendation`)

- **topicName**: text. The suggested topic. Set by the model.
- **reason**: text. Why the topic is suggested. Set by the model; may be edited on the list (up to 500 characters).

## Fields of a saved topic (`SavedTopic`)

- **id**: text. Set by the server when kept.
- **topicName**: text (from the suggestion).
- **reason**: text (up to 500 characters when edited).
- **done**: true or false; false when kept. Set by the person (tick).
- **addedAt**: ISO date text. Set by the server when kept.
- **masterSubjectId**: optional text. The subject the topic was saved under. Missing on older records.

## Example (made-up values, labelled Example)

```
{
  "id": "example-topic-1",
  "topicName": "Example topic: input validation",
  "reason": "Example reason text.",
  "done": false,
  "addedAt": "2027-01-01T09:00:00.000Z",
  "masterSubjectId": "example-subject"
}
```

## Lifecycle

- **Created:** when suggestions are kept (not when they are generated). Names already on the list are skipped.
- **Changed:** ticks, reason edits.
- **Deleted:** a single topic (after a confirm), or all done topics (after a confirm).
- **Exported:** not exported by this app.
- **Old records:** topics saved before master subjects have no `masterSubjectId`; the scope rules decide which subject they show under.

## Links to other apps' data

- Reads finished roadmap items from the Study Plan app for the subtopic breakdown.
- Hand-off links to the 80/20 Topics and Topic of the Day apps only pass a name in the link; those apps store their own data.

## Open questions

- The subtopic form's draft storage was not read.
- The exact list of fields on the subtopic results was read only in part.
