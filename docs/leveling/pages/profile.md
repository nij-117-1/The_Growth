# Profile
Status: new page
Address: `/profile` (suggested, not decided)

## Purpose
A person opens it to see who they are in the app and what they have proved.

## What is inside
No tabs. Four sections, as in "Your profile" in [HOW_IT_WORKS](../HOW_IT_WORKS.md).
- Who you are: display name, overall level, eight areas.
- Your skills: rank, level, time spent and next trial for each. Archived skills with "Bring back".
- Your proof: trials passed, growth checks, best work.
- About you, optional: hours per week in total, and things every skill must respect.

## Design
Looks: "Profile" and "Rank badge" in [DESIGN](../changes/DESIGN.md).
```
Desktop                              Phone
Profile                              [ Who you are ]
[ Who you are: level, 8 areas   ]    [ Your skills ]
[ Your skills ] [ Your proof    ]    [ Your proof  ]
[ About you          [Save]     ]    [ About you   ]
```
- Main button: "Save" on About you. "Empty it" clears it.
- Beside About you: "Sent to the AI as background."
- Empty: no skill links to [skills](skills.md). No proof says how to earn it.
- Loading: skeletons. Error: say which part failed; never show zero.
- Done: "Saved."

## Flow
1. Open from the account menu.
2. Read the numbers. They cannot be edited.
3. Edit "About you" and save, if wanted.
4. Next: open a skill record.

## Connections
- Comes from: account menu; [settings](settings.md) `/settings/account`.
- Goes to: [skill-record](skill-record.md) `/skills/<id>`; [skills](skills.md) `/skills`; [settings](settings.md); [progress](progress.md) `/growth`.
- Passes: the skill id.
- Reads: account name, activity log, time log, skills, trials, growth checks. Numbers are calculated, never stored.
- Writes: "About you" and archive or restore. No XP.

## Skill and modes
None. It shows all skills. No Skill switch, Practice/Test or hints.
A skill's own details win over "About you" where they differ. No more health detail than the exercises need. No sharing and no comparison with others. It is not the "Get known" profile in [career](career.md).

## Build
Step S08A (after S08 and S03) in [STEPS](../STEPS.md). Guide: [core](../changes/core.md). Privacy check with the skill `eu-compliance-review` is a choice for the team; no step asks for it here.

## Done when
- [ ] Numbers equal those on Today and the skill record.
- [ ] "About you" can be saved, changed and emptied.
- [ ] The page says that "About you" goes to the AI.
- [ ] Archiving then restoring a skill loses nothing.
- [ ] Another user's data never shows.
- [ ] It opens from the account menu.

## Discussion points
- Address: `/profile` (suggested, not decided). Other: under `/settings`.
- Two AI background texts: keep "About you" apart from the agents' profile and rename that one "Agent background" (suggested, not decided). Other: one shared text.
- Archive and restore: here and on [skills](skills.md). Other: on Skills only.

## Decisions
