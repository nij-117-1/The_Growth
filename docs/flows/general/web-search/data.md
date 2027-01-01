# Web Search: data

## Stored records

**None.** The app writes nothing to the app data folder (`DATA_DIR`), to the browser's local storage, or to a session. The search form is a plain form (`useForm` with defaults) and is not saved as a draft. The results are held in the browser tab's memory and are lost on reload.

The app reads nothing that another app wrote.

## Data sent out

The search request is the only data the app sends. It is built by the Server Action and sent to one search provider:

- **DuckDuckGo:** the search text and these options, sent as the query parameters of DuckDuckGo's HTML search:
  - Region (`kl`), for example `wt-wt`.
  - Time range (`df`), for example `d`, `w`, `m`, `y`, or none for **Any time**.
  - Safe search (`kp`), for example `-1`.
  - Result offset (`s`) and result count (`dc`) for paging.
  - The session token (`vqd`) returned by the previous page, when loading more.
- **SearXNG:** the search text, the same filters, and `format=json`, sent to the server named by `SEARXNG_API_URL` (a variable read on the server).

Fields sent, with their meaning to the person:

- **Query:** the text typed in **Search query**. Required. 1 to 300 characters after trimming. Allowed: any text.
- **Engine:** `duckduckgo` or `searxng`. Required. Default `duckduckgo`.
- **Result count:** `5`, `10` or `20`. Default `10`.
- **Region:** one of the region codes in `types/index.ts`. Default `wt-wt` (**No region (global)**).
- **Time range:** `any`, `d`, `w`, `m` or `y`. Default `any`.
- **Safe search:** `-2` (Off), `-1` (Moderate) or `1` (Strict). Default `-1`.
- **Page:** whole number from 1 to 50. Sent by the app, not typed.

## Data received

A list of results, each with:

- **title:** text of the page title. Required, at least one character.
- **url:** the page address. Required. Only `http` and `https` addresses are shown.
- **host:** the host name, without a leading `www.`.
- **snippet:** a short text from the page. May be empty.

Plus the response fields: `query`, `engine`, `page`, `nextStart` (the offset for the next page, or none), `vqd` (session token, DuckDuckGo only) and `fetchedAt` (the time of the fetch, set by the server).

## Example record

This is an **Example** of one response, with made-up values. It is not stored.

- query: "example query"
- engine: "duckduckgo"
- page: 1
- nextStart: 10
- results: one item with title "Example page", url "https://example.com/page", host "example.com", snippet "A short example line."
- fetchedAt: "2027-01-01T09:00:00.000Z"

## Lifecycle

- **Created:** each search creates a response in memory only.
- **Changed:** loading more pages adds new results to the list in memory. Repeated addresses are removed.
- **Deleted:** nothing to delete. Reloading or leaving the page discards the results.
- **Exported:** **Copy links** puts a Markdown list on the clipboard (`Search: <query>`, then one numbered line per result). This is a copy by the person; the app does not save it.
- **Old records:** none exist.

## Links to other apps' data

None.

## Open questions

- The Markdown text copied by **Copy links** escapes square brackets in titles. This was checked by reading `to-markdown.ts`, not by pasting into a Markdown editor.
