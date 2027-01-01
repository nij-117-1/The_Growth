# arXiv Papers

arXiv Papers ("arXiv") helps the learner find research papers on arXiv (a public archive of research preprints) for one interest, open one paper, read it, and ask questions about its full text.

## Summary

- **Suggest:** the learner types an **Interest** and picks an **Order**. The app searches arXiv and asks the AI model to pick and explain the papers worth reading.
- **Open a paper:** each suggestion, or a pasted arXiv id or link, opens a paper page with its abstract, a PDF or HTML reader, and a chat.
- **Chat:** questions are answered from the paper's full text. Each paper has one saved chat per user.
- **Continue reading:** papers that already have questions are listed on the suggestions page, with the last question and the number of questions asked.

## Where it is reached

- Navigation: the Learn category, listed as **arXiv** in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md) under "Learn (15)".
- URLs:
  - `/learn/arxiv`: the suggestions page (page file `webui/src/app/(authenticated)/learn/arxiv/page.tsx`).
  - `/learn/arxiv/paper/[...id]`: the paper page. The id can contain slashes (old-style ids such as `hep-th/9901001`), so the route takes all segments (page file `webui/src/app/(authenticated)/learn/arxiv/paper/[...id]/page.tsx`).
- Redirects from old addresses: none found in the code read.

## Sub-apps, tabs, and modes

- **Paper** (inside an open paper): shows the abstract, the reader, and the links. The tab switch is labelled "Show paper or chat" with the options **Paper** and **Chat**. Shares the parent's data.
- **Chat** (inside an open paper): questions and answers about the paper, with starter questions. Shares the parent's data (one chat per user and paper).
- **Order** (on the suggestions page, not a tab): "Most relevant" or "Newest first". It changes how arXiv sorts the search.

## Access

- The Learn layout calls `validateIdentity` before any Learn page renders.
- Each arXiv server action (`webui/src/features/learning/arxiv/actions/arxiv.ts`) checks the signed-in user. Chats are stored under a hash of the signed-in user's name, so one user cannot read another's chat.
- The AI calls use the signed-in user's own AI settings.

## Exits and outcomes

- **Open on arXiv** links to the arXiv abstract page; **Open PDF** opens the PDF in a new tab.
- **All suggestions** and **Back to suggestions** return to `/learn/arxiv`.
- **Continue** on a reading item opens its paper.
- **Clear chat** removes the saved chat for that paper only.

## Open questions

- The reader layout on phones and the PDF display were read from the source only; they were not run in a browser.
- The paper page's reader uses the arXiv HTML version of the paper (`https://arxiv.org/html`); papers without an HTML version show the note that chat is not available.
- The saved chat record has `createdAt` and `updatedAt` fields; how the chat list is sorted was read only partly.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the request path.
- [flow.md](flow.md): the two pages, their states, and their actions.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): the saved chat record, the reading list, and the paper shapes.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.
- Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).
- Related: [Study Plan](../study-plan/README.md), for turning a subject into a roadmap.
