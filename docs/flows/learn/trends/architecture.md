# Trends & Latest News: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/learn/trends/page.tsx`, server component): sets the page title and renders the client page. Its job is to hand over to the page component.
- **Page component** (`webui/src/features/learning/trends/components/pages/TrendsPage.tsx`, client component): holds the form, the chips, the time-window buttons, the empty state, and the result. Its job is to collect the input, call the action, and show the result.
- **Result component** (`webui/src/features/learning/trends/components/results/TrendsResult.tsx`): shows the summary, the story list, the notes, and the wider-window button.
- **Server action** (`webui/src/features/learning/trends/actions.ts`, `trendsAction`): checks the signed-in user, builds the query, searches, sorts, summarises, and returns `{ ok, data }` or `{ ok: false, error }`. Errors come back as values, because production hides thrown messages.
- **Query builder** (`lib/query.ts`, `buildNewsQuery`): adds the words "latest news" to the topic when Latest news only is on.
- **News search** (`lib/news-search.ts`, `searchNews`): sends an HTTP GET to the SearXNG server's search path with the query and the time window, and turns the JSON reply into hits.
- **Hit parsing and sorting** (`lib/parse-news.ts`): normalises the links and sorts the hits newest first.
- **AI summary** (`lib/summarise.ts`, `summariseNews`): asks the model for a summary and the picked items. It never throws; failures come back as `ok: false`.
- **Shared tool parts** (`webui/src/features/learning/explainer/`): the page shell, the draft status, the form actions, the result history, and the copy and download buttons. Several Learn tools share these parts.
- **Shared types** (`webui/src/features/learning/trends/types.ts`): the time windows, the form schema, the news item, and the response schema.
- **Recent topics** (`lib/recent-topics.ts`): builds the chips from saved history.

## Server and browser split

- The page and result components run in the browser. They hold the draft and the history in browser storage.
- The search action, the news search, and the summary run on the server. The browser never calls the search server or the AI model directly.
- Why it matters: the AI key and the search address stay on the server, and the browser only sees the final result.

## Request path

```
Form submit (browser)
  → trendsAction (server action)
    → validateIdentity (who is signed in?)
    → buildNewsQuery (topic + "latest news" if on)
    → searchNews (HTTP GET to the SearXNG server, time window as a letter)
    → sortNewestFirst (only when Latest news only is on)
    → if no hits: return a note, no summary
    → summariseNews (signed-in user's light AI model, structured tool reply)
        → on failure: return the headlines with a note
        → if the model picked nothing: return all headlines with a note
    → return { topic, time_window, summary, items, generated_at, query_used, note }
  → browser shows the result and saves it to history
```

## Connections to other apps

- The Learn layout and the subject scope are shared with every Learn app. Trends does not read or write any subject data.
- Trends does not read Notes, Study Plan, or other Learn records. Its **Recent topics** chips come only from its own browser history.

## AI and external calls

- **Search server (external to the AI model):** a SearXNG instance at the address in `SEARXNG_API_URL`. Sent: the query text and the time-window letter (`d`, `w`, `m`, or `y`). Returned: a list of results with title, link, host, snippet, and a published date when the engine gives one. If the server cannot be reached, the message is "Unable to reach the SearXNG search server (…). Check that it is running." If it replies with a non-success status, the message names the HTTP status. If it replies with non-JSON, the message is "SearXNG returned a non-JSON response."
- **AI model (the signed-in user's own settings):** Sent: the topic, the window label, a random variation seed, and the headlines with snippets. Returned: a Markdown summary and a list of picked items (matched back to the real links). The person sees the summary, with the note "AI-written from the headlines and snippets below. Open the links to check any claim." If the model fails, the headlines are shown with the note "The AI summary could not be made, so the headlines are shown without one." followed by the reason.
- The note on the form states what is sent: "Sends the search query … and the time window … to the news search. The headlines and snippets it finds are then sent to the AI model for your account to summarise. Nothing else is sent."
- **eu-compliance-review applies:** personal data is not intended, but the query text is typed by the person and goes to a search server and an AI model. Review the search server's location and logging before relying on it.
