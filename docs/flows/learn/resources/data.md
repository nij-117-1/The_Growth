# Resources: data

## Stored records

### 1. Runs and history (browser only)

- Name: the browser's local storage key `learning.resource-suggestor.history.v1`. Source: `webui/src/features/learning/resource-suggestor/hooks/useSuggestHistory.ts` (`HISTORY_KEY`).
- Location: this browser only. Nothing is written to the server for a run.
- Limit: the last 10 runs (`HISTORY_LIMIT`). Older entries are dropped on write.
- Write frequency: each run, each progress change (saved, done), each clear.
- Bad entries: an entry that does not match the schema is dropped when read, and the others still load.
- Failed writes to local storage are logged to the console and do not stop the page.

Fields of an entry (`SuggestHistoryEntry`): the form values (`background_subject`, `target_topic`, `preferred_format`, `additional_preferences`, `search_mode`) and the result, which is the response shape below.

Fields of the result (`ResourceSuggestorResponseSchema`):

- `learning_path_summary`: text.
- `recommended_resources`: a list of resource items.
- `next_steps`: text.
- `status`: text.
- `run_id`: text, optional. Links the result to its history entry.
- `search_mode`: `web` or `llm`, optional on older results.
- `sources`: a list of the search results used (title, link, host), optional. Web mode only.
- `search_note`: text, optional. Set when web search was asked for but could not be used.

Fields of a resource item (`ResourceItemSchema`):

- `title`, `type`, `author_or_creator`, `description`, `difficulty_level`, `estimated_time`, `why_recommended`, `prerequisite_knowledge`, `access_info`: text.
- `saved`: true or false, optional. The person's save flag.
- `done`: true or false, optional. The person's done flag.
- `url`: text, optional. Set only in web mode, copied from a search result.
- `verified`: true or false, optional. True when the link matched a search result.

Form limits (`ResourceSuggestorFormSchema`):

- `background_subject`: 1 to 500 characters.
- `target_topic`: 1 to 500 characters.
- `preferred_format`: up to 100 characters; default "any".
- `additional_preferences`: up to 1000 characters.
- `search_mode`: `web` (default) or `llm`.

Example entry (made-up values, labelled Example):

```
Example history entry
  form:
    background_subject: "Python programming and basic statistics"
    target_topic: "Machine Learning and Deep Learning"
    preferred_format: "video tutorials"
    additional_preferences: "10 hours per week."
    search_mode: "web"
  result:
    learning_path_summary: "..."
    recommended_resources: [ { title: "...", type: "...", url: "...", verified: true, saved: true, done: false } ]
    next_steps: "..."
    status: "..."
    run_id: "run-example-1"
    search_mode: "web"
```

### 2. Search results (in memory only)

- The search candidates (titles, links and snippets) are held during one run on the server, then discarded. Nothing is saved.
- Up to 12 candidates per run.

## Lifecycle

- A run is added to history at once, with its result.
- Progress changes (saved, done) update that run's entry.
- Opening an entry fills the form and shows its result.
- Clearing removes the history from the browser.
- No server record is created, so nothing on the server needs deleting.

## Links to other data

- None. The resources are not written to other apps' data.
