# Platform pages (part B)

Grouped documentation for the second half of the signed-in pages that are not apps. These pages are hubs, menus, progress screens, sample pages and the catch-all "not found" route. They are not part of the By skill board and they do not have their own category.

The list comes from the section "Pages that are not apps" in the apps lister, which has 54 entries. The first 27 entries (admin, agent builder, chat, and settings and skill set-up) are documented in `platform-pages-a`. This folder covers the remaining 27, in the order the lister gives them.

## Pages covered here (24 with a source page)

- **`/skills`**: Skill manager, the page that adds, edits, switches and deletes skills. Source: `skills/page.tsx`.
- **`/start`**: Start here, the one-time goal form. Source: `start/page.tsx`.
- **`/[...catchAll]`**: Catch-all route that shows the not-found response for any signed-in address with no page. Source: `[...catchAll]/page.tsx`.
- **`/example`**: Example App, a starter sample page with fake numbers. Source: `example/page.tsx`.
- **`/example/settings`**: Example settings page that shows the signed-in username and e-mail read-only. Source: `example/settings/page.tsx`.
- **`/dashboard`**: Dashboard, called "Today" in the lister, with two views (Overview and By skill). Source: `dashboard/page.tsx`.
- **`/general`**: General category hub. Source: `general/page.tsx`.
- **`/general/rss/manager`**: RSS Feed Manager. Source: `general/rss/manager/page.tsx`.
- **`/growth`**: My Growth overview. Source: `growth/page.tsx`.
- **`/gym`**: Mind Gym "Today" page. Source: `gym/page.tsx`.
- **`/gym/progress`**: My progress, with practice trends. Source: `gym/progress/page.tsx`.
- **`/gym/work`**: My work, the saved attempts. Source: `gym/work/page.tsx`.
- **`/gym/x/[id]`**: One Mind Gym exercise, run by `ExerciseRunner`. Source: `gym/x/[id]/page.tsx`.
- **`/learn`**: Learn entry point, where the master subject is chosen. Source: `learn/page.tsx`.
- **`/learn/sessions`**: My Sessions, the saved skill trees, How to Be 1% paths and courses. Source: `learn/sessions/page.tsx`.
- **`/learn/skill-architect/[id]`**: One skill tree. Source: `learn/skill-architect/[id]/page.tsx`.
- **`/learn/skill-architect/new`**: Create Skill Tree. Source: `learn/skill-architect/new/page.tsx`.
- **`/learn/tools`**: Learning Tools directory. Source: `learn/tools/page.tsx`.
- **`/linguistic`**: Linguistic hub (a language pair, then the language tools). Source: `linguistic/page.tsx`.
- **`/path`**: Today's Training, the My Path daily session. Source: `path/page.tsx`.
- **`/personal`**: Personal category hub. Source: `personal/page.tsx`.
- **`/practice`**: Practice picker. Source: `practice/page.tsx`.
- **`/tools`**: Tools hub. Source: `tools/page.tsx`.
- **`/utilities`**: Utilities hub. Source: `utilities/page.tsx`.

## Listed in the lister but with no page in the code (3)

- **`/tools/brain-dump`**, **`/tools/brain-dump/[id]`**, **`/tools/brain-dump/new`**: no `page.tsx` exists under `webui/src/app/(authenticated)/tools/`. The only reference is a redirect rule in `webui/next.config.ts` (see below). Nothing is rendered at these addresses by the app itself. The brain-dump code under `webui/src/features/tools/brain-dump/` exists, but no route uses it. Open question for the lister owner: remove the three entries or restore the pages.

## Left for platform-pages-a (27)

- Admin: `/admin/billing`, `/admin/pages`, `/admin/settings`, `/admin/users`.
- Agent builder: 18 entries under `/agent-builder/`.
- Chat: `/chat/agents`.
- Settings and skill set-up: `/linguistic/language-profiles`, `/settings/account`, `/settings/ai`, `/settings/quest`.

## Redirect pages in this half

- **`/tools/brain-dump/:path*`** goes to **`/personal/notes`**, as a temporary redirect (`permanent: false`). The comment in `webui/next.config.ts` says "Brain Dump was merged into Notes." This covers the three brain-dump addresses above.
- No page in this half calls `redirect()`. The catch-all route calls `notFound()` instead.

## Pages in this folder

- [architecture.md](architecture.md): the parts, the server and browser split, and how the pages fetch data.
- [flow.md](flow.md): page order, and one spec per page (route, source, purpose, on-screen text, states, actions).
- [design.md](design.md): layout, patterns, colour roles, and interaction rules.
- [data.md](data.md): every stored record these pages read, with field names and limits.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

## Open questions

- The 3 brain-dump pages above have no source. Confirm whether they should be documented or removed from the lister.
- Several pages render their main content in child components that were not read line by line in this pass (for example `SkillsPage`, `OverviewDashboard`, `GrowthOverview`, `SessionsHub`, `Portfolio`, `PracticePicker`). Their on-screen text is not quoted here. See the "Open questions" sections in `flow.md` and `design.md`.
- Layout at phone widths was not run. The phone notes come from class names in the source.
