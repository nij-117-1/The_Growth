# Trends & Latest News: data

Trends stores nothing in the user's account data folder. Everything it keeps is in the browser, except the news and the summary that pass through the server during one search.

## Records the app reads or writes

- **Form draft**
  - Storage: browser local storage, key `learning.trends.v1` (from `TrendsPage.tsx`, `STORAGE_KEY`).
  - Owner key: the browser. Not tied to the account.
  - Write frequency: each change to the form, and each result.
- **Search history**
  - Storage: browser local storage, key `learning.trends.history.v1` (from `TrendsPage.tsx`, `HISTORY_KEY`).
  - Owner key: the browser.
  - Write frequency: each successful search that returns at least one story.
- **News search results (not stored)**
  - Storage: none. The search result lives in memory on the server for one request and is returned to the browser.
  - Owner key: not applicable.

## Fields of the form (`TrendsFormSchema`, `types.ts`)

- **topic**
  - Type: text.
  - Meaning: the subject to search.
  - Required: yes. Length 2 to 200 characters after trimming. Messages: "Enter a topic (at least 2 characters)" and "Keep the topic under 200 characters".
  - Allowed values: any text in that range.
  - Set by: the person (typed or by a chip).
- **time_window**
  - Type: one letter.
  - Meaning: how far back to search.
  - Required: defaults to `w`.
  - Allowed values: `d` (Past day), `w` (Past week), `m` (Past month), `y` (Past year).
  - Set by: the person (button), or the example button (sets `w`).
- **latest_only**
  - Type: true or false.
  - Meaning: adds "latest news" to the query and sorts newest first.
  - Required: defaults to true.
  - Set by: the person (checkbox).

## Fields of a news item (`NewsItemSchema`)

- **title**: text. The headline, from the search result.
- **url**: text. The link to the story.
- **host**: text. The website name.
- **snippet**: text. The short text from the search result.
- **published_at**: a date in ISO format, or none when the search engine gives no date.
- **why_it_matters**: optional text. Written by the model only for items it picked.

## Fields of a response (`TrendsResponseSchema`)

- **topic**: text, the topic searched.
- **time_window**: `d`, `w`, `m`, or `y`.
- **summary**: Markdown text written by the model from the headlines only; empty when unavailable.
- **items**: the list of news items.
- **generated_at**: ISO time the search ran.
- **query_used**: optional text; the exact query sent to the search engine. Optional so older saved results still load.
- **note**: optional text; a plain message shown above the result.

## Example (made-up values, labelled Example)

Example history entry (shape, not a real record):

```
{
  "id": "example-1",
  "form": { "topic": "Renewable energy", "time_window": "w", "latest_only": true },
  "result": {
    "topic": "Renewable energy",
    "time_window": "w",
    "summary": "Example summary text.",
    "items": [ { "title": "Example headline", "url": "https://example.com/story", "host": "example.com", "snippet": "Example snippet.", "published_at": null } ],
    "generated_at": "2027-01-01T09:00:00.000Z",
    "query_used": "Renewable energy latest news"
  }
}
```

## Lifecycle

- **Created:** when the first search returns results, the result is added to history; the draft is created when the form first changes.
- **Changed:** each new search adds an entry. Opening an entry restores its form and result; it does not change the entry.
- **Deleted:** "Clear history" removes all entries (two taps). "Clear draft" removes the form draft; "Reset to defaults" resets the form values.
- **Exported:** not exported by this app. The result has Copy and Download actions, which produce a Markdown text of the result; these are not stored.
- **Old records:** no migration is described in the code read. The `query_used` field is optional so that older results still open.

## Links to other apps' data

- None. Trends reads no other app's data.

## Open questions

- The code read did not show a cap on the number of history entries. The shared history component was not read in full.
- Whether the draft is kept on the server when a server session is active was not checked (`usePersistedForm` mentions an active server session; Trends does not set one in the code read).
