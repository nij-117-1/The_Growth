# v3.2 data storage

Where each person's data is saved. The code is in `webui/src/features/user-data/lib/`.

**Status:** the storage helper is built and tested. No app uses it yet, so the app still saves in the old places.

## Layout

```
user-data/<username>/
  profile.json                      name, "about you", active skill (planned)
  activity-log.json                 every XP entry, with skill and subskill ids
  time-log.json                     (planned)
  skills/
    <skillId>/
      index.json                    the skill, and its list of subskills with ids
      apps/
        <app>.json                  work on the whole skill, or "Other"
      subskills/
        <subskillId>/
          <app>.json                work on one subskill
  general/
    <app>.json                      work in General mode
  personal/
    <app>.json                      feelings, body, food, money, tasks
```

Example: a test about decorators is saved in `skills/<python id>/subskills/<decorators id>/test.json`.

## index.json

```json
{
  "version": 1,
  "id": "3f0c...",
  "name": "Python",
  "kind": "knowledge",
  "archived": false,
  "subskills": [
    { "id": "a81b...", "name": "Functions", "archived": false, "mergedInto": null },
    { "id": "c27d...", "name": "Decorators", "archived": false, "mergedInto": null }
  ],
  "createdAt": "2027-01-01T10:00:00.000Z",
  "updatedAt": "2027-01-01T10:00:00.000Z"
}
```

Goal, main area, stages and focus are added when those features are built. Fields the code does not know are kept.

## Rules

1. Folders are named by id, never by name. Renaming moves nothing.
2. Work that belongs to no single subskill goes in the skill's `apps` folder.
3. **Merging moves no files.** The merged subskill gets `mergedInto`. Its old work is read under the other subskill, and new work is saved there.
4. A subskill with saved work cannot be deleted, only archived or merged.
5. Passwords and sign-in data never go in `profile.json`. They stay in the account store.
6. The activity log is one file per person, because overall level and daily limits need every skill.
7. The username comes from the session. Skill and subskill ids are checked against the person's own `index.json` before a save.
8. Apps never build a path themselves. They use the helper.

## Using it

- `createSkill`, `listSkills`, `readSkill`, `updateSkill`: skills and their subskills.
- `readAppData`, `updateAppData`: one app's file in one place.
- `readAppInSkill`: one app across the whole skill, such as "all my Python tests".

## Moving over

The current data is test data, so nothing is converted. Each app starts empty in the new place.

- [x] Storage helper and tests.
- [ ] Skills: replace `master-subjects.json` with `skills/<id>/index.json` and `profile.json`. Everything else depends on this.
- [ ] Test app (MCQs first), as the model for the others.
- [ ] Apps that keep everyone's data in one shared file: roadmaps, memory questions, memory sets, projects, interviews, simulators and runs, saved jokes.
- [ ] Apps that keep everyone's files in one shared folder: skill trees, 1% paths, arXiv chats.
- [ ] Other apps with a skill, one at a time.
- [ ] Personal and General apps.
- [ ] Remove the old files, after the owner says so.
