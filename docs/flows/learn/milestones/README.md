# Milestones & Portfolio

Milestones & Portfolio ("Milestones") helps the learner prove a level-up with something they can show. The learner keeps a ladder of observable "can do" milestones for a skill, marks each one working or achieved, attaches evidence, and keeps the achieved ones as a portfolio that can be copied, downloaded, or printed.

## Summary

- **Milestones**: a ladder of "can do" statements, lowest first. Each has a title, a skill, a criterion ("What you can do"), a way it is verified, a status, and evidence. The first one not yet achieved is marked **Next up**.
- **Evidence**: notes, links, and reflections attached to a milestone. Marking a milestone achieved can record a reflection in the same step.
- **Portfolio**: the achieved milestones in date order, with their evidence, in a form the learner can copy, download, or print (**Save as PDF**).
- **Suggest with AI**: proposes an ordered ladder of 4 to 8 milestones for a topic or skill. Nothing is saved until the learner accepts.

## Where it is reached

- Navigation: the Learn category, listed as **Milestones** in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md) under "Learn (15)", in the **Tools** group.
- URL: `/learn/milestones` (page file `webui/src/app/(authenticated)/learn/milestones/page.tsx`). The page title is "Milestones & Portfolio".
- Redirects from old addresses: none found in the code read.

## Sub-apps, tabs, and modes

- **Milestones** (tab, label "Milestones (N)", where N is the count): the ladder, the suggestions, and the add and edit dialog. Shares the subject's milestone list.
- **Portfolio** (tab, label "Portfolio (N)", where N is the count of achieved milestones): the printable view of the achieved milestones. Shares the same list.

## Access

- The Learn layout calls `validateIdentity` before any Learn page renders.
- The page calls `validateIdentity` and loads the milestones and the path offer on the server.
- Every milestone action in `webui/src/features/learning/milestones/actions.ts` reads the signed-in identity and the current master subject.

## Exits and outcomes

- **Choose a subject**: when no master subject is chosen, the page says "Choose a master subject first from the Learn page." and links to the Learn page.
- **Or a skill tree**: the suggestion and the milestone form can link to a skill tree from the Skill Architect feature. Skill Architect is not in the catalogue; see [platform pages](../../shared/platform-pages-a/README.md) for the page notes.
- **Save as PDF** and the copy and download controls produce a file or text in the browser; nothing is sent.

## Open questions

- The Skill Architect link is not in the catalogue; its page is listed under "pages not in the catalogue" in [platform pages](../../shared/platform-pages-a/README.md) if that folder has it.
- The path offer (`loadPathOffer`) and the skill-tree links were read in part.
- Print layout and phone layout were read from the source only.

## Pages not in the catalogue

These pages are reached from the Learn area and are linked from this app's skill-tree links. They are not in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md), so they have no folder of their own. Their notes are in [platform pages](../../shared/platform-pages-a/README.md).

- **My Sessions** `/learn/sessions` (`webui/src/app/(authenticated)/learn/sessions/page.tsx`): the title "My Sessions"; the page lists skill trees, How to Be 1% paths, and courses in one place, and opens a saved session. Page description: "Skill trees, How to Be 1% paths, and courses in one place. Start something new or open a saved session."
- **Skill tree** `/learn/skill-architect/[id]` (`webui/src/app/(authenticated)/learn/skill-architect/[id]/page.tsx`): one skill tree. Its page title is the tree's topic. Milestones can link to a tree and one of its skills.
- **Create Skill Tree** `/learn/skill-architect/new` (`webui/src/app/(authenticated)/learn/skill-architect/new/page.tsx`): the title "Create Skill Tree"; description "Generate a new root-skill progression tree for any topic."

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the request paths.
- [flow.md](flow.md): the two tabs, their states, and their actions.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): the saved milestone record, the evidence, and the fields.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.
- Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).
- Related: [Study Plan](../study-plan/README.md), for roadmaps a milestone can sit beside.
