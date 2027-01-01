# Maps & Skills: data

## Stored records

### 1. Knowledge maps

- Name: the per-user data namespace `knowledge-maps`. Each person has one JSON file holding `{ "maps": [...] }`. Source: `webui/src/features/learning/knowledge-map/lib/db.ts` (`NAMESPACE`), `webui/src/features/user-data/lib/user-data-store.ts`.
- Location: `<USER_DATA_DIR>/<username>/knowledge-maps.json`. `USER_DATA_DIR` is an environment variable; when it is not set the folder is `user-data` under the app data folder (`DATA_DIR`, default `data`). Source: `webui/src/features/user-data/lib/user-data-store.ts`, `webui/src/lib/data-dir.ts`.
- Owner key: the username from `validateIdentity()` on the server.
- Write frequency: each save of the whole map (after edits, moves and notes), each create, each delete, each tutor guide save.
- Limits (from `types/index.ts`): 200 points per map (`MAX_MAP_NODES`); 100 maps per person (`MAX_MAPS`); 30 groups per map (`MAX_GROUPS`); subject 120 characters (`SUBJECT_MAX`); a point title 200 characters (`TITLE_MAX`); notes 20000 characters (`NOTES_MAX`); a point's reference text 6000 characters (`NODE_SUMMARY_MAX`); a branch synthesis 12000 characters (`SYNTHESIS_MAX`); the tutor guide 4000 characters (`GUIDE_MAX`). A stored map that exceeds these does not load.
- Version check: every save names the version it was based on. The server refuses a save when the stored version is different and returns the latest map.

Fields of a map:

- `id`: text, required. Unique id made on the server.
- `owner`: text, required. The username. Set by the server.
- `masterSubjectId`: text, optional. The master subject the map belongs to. Untagged maps belong to the oldest subject.
- `subject`: text, 1 to 120 characters, required. "Give the map a subject" when empty.
- `root`: the origin point (see below). Required.
- `source`: an object, optional. Holds `module` (one of `explainer`, `one-percent`, `topic-of-the-day`) and `label` (text, up to 200 characters). Set when the map was made from study material.
- `groups`: a list of up to 30 groups. Each has `id` (text, up to 100 characters) and `title` (text, 1 to 200 characters). Set by the person.
- `guide`: text, up to 4000 characters. The tutor guide for the map. Set by the model and editable by the person in the overview. A normal map save never changes it.
- `createdAt`, `updatedAt`: time stamps (ISO text). Set by the server.
- `version`: a whole number, 0 or more. Counts saves. Maps saved before this field existed read as 0.

Fields of a point (the origin and every branch; each point has a list of branches under it):

- `id`: text, required.
- `title`: text, 1 to 200 characters, required ("Node title is required" when empty). Set by the person, or by the model or an import.
- `notes`: text, up to 20000 characters. What the person knows, in their own words. Set by the person only.
- `summary`: text, up to 6000 characters. The reference text from an AI suggestion or an import. Never counted as the person's knowledge. Set by the model or an import.
- `synthesis`: text, up to 12000 characters. The last AI summary of the branch. Set by the model.
- `kind`: one of `topic` (shown as "Subtopic"), `prerequisite` ("Prerequisite"), `explanation`, `example`, `note`, `application`, `tradeoff` ("Trade-off"), `counterexample` ("Counterexample"). Older kinds `task`, `project` and `question` load as `topic`. Default `topic`.
- `origin`: one of `learner`, `ai`, `import`. Default `learner`. A point with origin `ai` or `import` and no notes is "not yet explored" (dashed).
- `pinned`: true or false. Default false. Set by the person as a crux.
- `done`: true or false. Default false. Left over from older versions; not shown or set any more.
- `groupId`: text, up to 100 characters, optional. The group the point belongs to.
- `offset`: an object with `x` and `y` (numbers), optional. How far the person dragged the point from its automatic place.
- `subtopics`: the list of branches under the point. Default empty.

Example record (made-up values, labelled Example):

```
Example knowledge map
  id: "km-example-1"
  owner: (the signed-in username)
  masterSubjectId: "subject-example-1"
  subject: "Photosynthesis"
  root:
    id: "r1", title: "Photosynthesis", kind: "topic", origin: "learner", notes: "Plants make sugar from light.",
    subtopics:
      - id: "b1", title: "Light reactions", kind: "explanation", origin: "ai", notes: "",
        summary: "Light energy splits water and makes energy carriers.", pinned: false, subtopics: []
      - id: "b2", title: "Calvin cycle", kind: "explanation", origin: "learner", notes: "Fixes carbon dioxide into sugar.", subtopics: []
  groups: []
  guide: "You are a patient biology tutor for a beginner..."
  createdAt: "2026-03-01T08:00:00.000Z"
  updatedAt: "2026-03-02T19:15:00.000Z"
  version: 4
```

### 2. Tutor chats (per point)

- Name: the per-user data namespace `knowledge-map-chats`, one file per person holding the chats, keyed by map id, then by point id (or by a sorted set of point ids for a selection). Source: `webui/src/features/learning/knowledge-map/lib/chat-store.ts`.
- Write frequency: each question and reply.
- Limit: the newest 30 messages per point (`CHAT_KEEP`). A question is limited to 2000 characters; a stored message to 8000 characters.
- Fields of a message: `id` (text, required), `role` (`user` or `assistant`), `content` (text, 1 to 8000 characters), `createdAt` (time stamp), `branches` (a list of titles proposed by older replies), and `proposals` (a list, up to 8, each with `title` (up to 200 characters), `kind`, `detail` (up to 6000 characters) and `children` (titles)).
- Chats are kept apart from the map, so a chat save never conflicts with a map save.
- Lifecycle: "Reset chat" clears one point's chat. Deleting a point clears its chat (the editor removes chats for removed points).

### 3. Import sources (read, not stored)

- The import dialog reads the person's Topic of the Day, How to Be 1% and Explainer material as options. Nothing is copied until a map or a branch is created from one. Source: `knowledge-map/lib/sources.ts`.

### 4. Skill trees

- Name: one JSON file per tree, `DATA_DIR/skill-architect/<id>.json` (the app data folder, then `skill-architect`). The tree id is a UUID; anything else is refused so an id cannot point outside the folder. Source: `webui/src/features/learning/skill-architect/lib/db.ts`.
- Owner key: the username from the server identity.
- Write frequency: each create, each save of progress or edits, each regenerate, each delete.
- Writes are atomic and run under a file lock (`withFileLock`, `writeJsonAtomic`).
- Fields (from `SkillArchitectTreeSchema`):
  - `id`: text, required.
  - `owner`: text, required. Set by the server.
  - `masterSubjectId`: text, optional. Untagged trees belong to the oldest subject.
  - `topic`: text, 1 to 200 characters (`SaveTreeInputSchema`, "Topic is required" under 3 characters). Set by the person.
  - `created_at`, `updated_at`: time stamps. Set by the server.
  - `response`: the tree itself: `core_philosophy` (text), `skill_tree_levels` (a list of levels), `critical_bottleneck` (text), `strategic_navigation` (text), and `status` (text, optional). Set by the model.
  - Each level: `level_name` (text), `root_skills` (a list of text), `how_it_works` (text), `proof_of_mastery` (text), `unlock_condition` (text), and `root_skill_ids` (optional ids).
  - `completed_skills`: a list of root skill names the person has finished. Default empty. Set by the person (or by a progress update).
  - `last_update`: optional. Holds `progress_note` (text, 3 to 1000 characters when written by the person), `summary`, `next_steps`, and `created_at`. Set by the model from the person's note.
  - `inputs`: optional. The answers the tree was built from (`current_proficiency`, `target_mastery_level`, `learning_constraints`), so regenerating does not ask again.
- Root skill names: 1 to 200 characters (`SKILL_NAME_MAX`).

Example record (made-up values, labelled Example):

```
Example skill tree
  id: "3c1f0a22-0000-4000-8000-00000000abcd"
  owner: (the signed-in username)
  topic: "Docker"
  created_at: "2026-04-01T10:00:00.000Z"
  updated_at: "2026-04-05T12:00:00.000Z"
  response:
    core_philosophy: "Learn to run and inspect containers before you build images."
    skill_tree_levels:
      - level_name: "Level 1: Run containers", root_skills: ["Run an image", "Read container logs"],
        how_it_works: "...", proof_of_mastery: "Start three containers and stop them cleanly.", unlock_condition: "..."
  completed_skills: ["Run an image"]
  inputs: { current_proficiency: "Used it once", target_mastery_level: "Competent", learning_constraints: "5 hours a week" }
```

## Lifecycle

- Maps: created from a subject or from study material; changed on each save; deleted after a confirmation, with their points and chats. A map's chats are removed with it.
- Points: added, moved, merged, pruned or deleted in the editor. A deleted point's chat is cleared.
- Tutor guide: written once on first open, and rewritten on request. A map save never changes it.
- Skill trees: created from the form; progress updates and regenerations replace parts of the tree; deleted after a confirmation.
- Old records: a map with a retired point kind loads as a subtopic; a map with no version reads as version 0; a tree with no `completed_skills` reads as none done.

## Links to other apps' data

- Maps can be started from Topic of the Day, How to Be 1% and the Explainer's saved answers, and a branch can be imported from them. The source is recorded as `source` on the map. Those apps keep their own records.
- The What To Do Now and Study Plan apps do not read maps or skill trees.
