# Settings
Status: stays as is
Address: `/settings` (redirects to `/settings/account`)

## Purpose
A person opens it to control their account and how the app behaves.

## What is inside
Tabs, each with its own address.
- Account, `/settings/account`: username, email, roles, appearance, password and security. New: extra time in tests, time tracking, link to Profile.
- AI and speech, `/settings/ai`: model profiles and speech. No change. The judge and Examiner use these profiles.
- Quest mode, `/settings/quest`: two switches, Quest system and Quest interface.

## Design
Looks: "Quest and Classic" in [DESIGN](../changes/DESIGN.md). One card per setting.
```
Desktop and phone (one column)
Account
[ Profile            -> open Profile ]
[ Appearance                         ]
[ Extra time in tests: Off 1.5x 2x   ]  (suggested place)
[ Time tracking: On  [Delete history]]  (suggested place)
[ Password and security              ]
```
- Main button: the save action of each card.
- Empty: not needed, every setting has a value.
- Loading: as today. Error: what failed and what was not changed.
- Done: "Saved."
- Delete time history asks to confirm and names what is deleted.

## Flow
1. Open from the account menu.
2. Change a setting. It is saved.
3. Go back. The change shows from the next page or round.

## Connections
- Comes from: account menu; [progress](progress.md) "Turn on in Settings"; the test clock note "Extra time is in Settings" on [test](test.md).
- Goes to: [profile](profile.md); [quest-board](quest-board.md).
- Passes: nothing.
- Reads: account, appearance, quest settings, model profiles.
- Writes: those settings. Extra time is read by the server clock. Turning tracking off stops time beats. Nothing gives XP.

## Skill and modes
None. No Skill switch, Practice/Test or hints. The extra time setting affects Test mode only, and those results count fully.

## Build
Steps F3, S02, S03, S08A, S13 in [STEPS](../STEPS.md). Guide: [core](../changes/core.md).
Adding Quest mode to the menu's settings entries is part of S12.

## Done when
- [ ] Extra time changes the test clock on the server.
- [ ] With tracking off, no beat adds time.
- [ ] Deleting history removes durations only, after a confirm.
- [ ] The page says only durations are kept and time never gives XP.
- [ ] A new user sees the Quest system on; a saved "off" stays off.
- [ ] Classic looks as before.

## Discussion points
- Place of extra time and time tracking: Account (suggested, not decided). Other: a new tab for practice settings.
- Quest system on by default (rule D5 in step S02). Other: ask at first sign in.
- Quest interface: stays a separate choice. Other: one switch for both.

## Decisions
