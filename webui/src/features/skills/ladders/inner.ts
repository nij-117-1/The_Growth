import type { Ladder, SkillLink, SkillStep } from "../types";

type Extra = Partial<Omit<SkillStep, "id" | "title" | "canDo" | "how" | "doneWhen">>;
const step = (id: string, title: string, canDo: string, how: string[], doneWhen: string, extra: Extra = {}): SkillStep => ({ id, title, canDo, how, doneWhen, ...extra });
const link = (href: string, title: string): { link: SkillLink } => ({ link: { href, title } });

const CHECK_IN = link("/gym/feel/check-in", "Emotion check-in");
const PAUSE = link("/gym/feel/pause", "Pause and breathe");
const TALK = link("/gym/feel/talk", "Practise a conversation");
const PATTERNS = link("/gym/feel/patterns", "What helps me");
const HABITS = link("/tasks/daily-schedule", "Daily Schedule");

const HELP =
  "This is practice, not therapy. If feelings are too much to cope with or last for weeks, talk to a doctor or a mental health service. In danger, call your local emergency number; findahelpline.com lists helplines by country.";
const WHO = { title: "World Health Organization: Doing What Matters in Times of Stress", href: "https://www.who.int/publications/i/item/9789240003927" };
const NHS = { title: "NHS (UK): Breathing exercises for stress", href: "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/" };
const HELPLINE = { title: "Find A Helpline: helplines by country", href: "https://findahelpline.com" };

export const LADDERS: Ladder[] = [
  {
    id: "self-awareness", group: "inner", area: "discipline", title: "Know yourself",
    blurb: "Notice what you feel, what sets it off and what you need.",
    steps: [
      step("name-it", "Name a feeling", "name what I am feeling in one word", ["Stop for a minute.", "Pick a family, then the closest word."], "You did it on three different days.", CHECK_IN),
      step("body", "Notice it in your body", "say where a feeling shows up in my body", ["When a feeling comes, check jaw, shoulders, chest and stomach.", "Write one line about what you find."], "You noticed it twice in real moments."),
      step("trigger", "Find the set-off", "say what set a feeling off", ["In a check-in, add what happened just before.", "Keep to what a camera would have seen."], "Five check-ins have a cause written.", CHECK_IN),
      step("need", "Name the need", "say what I need when a feeling is strong", ["Ask: rest, space, to be heard, clarity, something else?", "Do one small thing toward it."], "You asked for, or gave yourself, what you needed once."),
      step("values", "Know what matters to you", "name three things that matter most to me", ["Write three qualities you want to show, such as fair or curious.", "Pick one small act for this week."], "You did the act."),
      step("pattern", "Read your pattern", "name a pattern in my own feelings", ["After ten check-ins, open your patterns.", "Write what you noticed."], "You wrote one noticing about yourself.", { ...PATTERNS, reviewDays: 30 }),
      step("ask", "Ask how you come across", "ask someone I trust for honest feedback", ["Ask one person: what is one thing I do well, and one I could change?", "Listen and thank them. Do not argue."], "You asked and listened to the answer."),
    ],
  },
  {
    id: "managing-feelings", group: "inner", area: "discipline", title: "Manage strong feelings",
    blurb: "Calm down enough to choose what you do next.",
    safety: [HELP],
    sources: [WHO, NHS, HELPLINE],
    steps: [
      step("breathe", "Breathe slowly", "slow my breathing when I am wound up", ["Breathe in gently and out a little longer.", "Do not force it. If you feel dizzy, breathe normally."], "You practised on three calm days.", PAUSE),
      step("ground", "Ground yourself", "bring my attention back when a feeling floods me", ["Notice the feeling. Breathe out and press your feet into the floor.", "Name things you see and hear, and touch something near you."], "You used it once in a hard moment."),
      step("unhook", "Name it and step back", "notice a thought without acting on it", ["Say “Here is a thought that …” or “Here is a feeling of …”.", "Turn your full attention back to what you are doing."], "You did it on three days."),
      step("cool", "Cool down before replying", "wait before answering when I am angry", ["Do not send it yet.", "Wait ten minutes, then decide."], "You held back one reply and chose afterwards.", link("/gym/feel/wait", "Wait ten minutes")),
      step("reframe", "See it another fair way", "find another honest way to read a hard moment", ["Let the first feeling be there.", "Write two other explanations you could believe."], "You did it for a real moment.", link("/gym/x/feel-reframe", "Reframe")),
      step("my-kit", "Build your calm kit", "say which two actions usually help me", ["Rate how strong the feeling is before and after each action.", "Keep the two that help most."], "You can name your two.", PATTERNS),
    ],
  },
  {
    id: "empathy", group: "inner", area: "people", title: "Empathy",
    blurb: "Understand what someone else feels and needs.",
    steps: [
      step("listen", "Listen for two minutes", "listen for two minutes without interrupting", ["Put the phone away.", "Do not plan your answer or offer a fix."], "You did it in two real talks."),
      step("notice", "Guess the feeling", "guess what someone may be feeling", ["Look at face, voice and words.", "Hold your guess lightly."], "You tried the drill three times.", link("/gym/x/feel-listening", "Listening Trainer")),
      step("reflect", "Say it back", "say back what I heard and check it", ["Try: “It sounds like you are … because …. Is that right?”", "Let them correct you."], "Someone confirmed or corrected you in a real talk."),
      step("other-side", "Tell their side", "tell a disagreement as the other person would", ["Use “I” as them: what I saw, felt and needed.", "No villains."], "You did it for a real disagreement.", link("/gym/x/feel-perspective", "Perspective Switch")),
      step("support", "Ask what would help", "offer support without taking over", ["Ask: “Do you want ideas, help, or just to be heard?”", "Do what they chose."], "You asked and followed the answer."),
      step("calm-blamed", "Stay calm while blamed", "stay calm and curious when I am blamed", ["Practise first.", "In real life: breathe, reflect, then own your part."], "You did it once in real life.", TALK),
      step("repair", "Repair after a row", "reopen a conversation after it went wrong", ["Name your part without “but”.", "Ask how it was for them."], "You reopened one real conversation.", link("/gym/x/feel-repair", "Repair after a row")),
    ],
  },
  {
    id: "habits", group: "inner", area: "discipline", title: "Habits and consistency",
    blurb: "Small actions that survive a bad week.",
    tools: [{ href: "/tasks/daily-schedule", title: "Daily Schedule" }, { href: "/growth/log", title: "Days you showed up" }],
    steps: [
      step("one", "Pick one habit", "choose one habit and say why it matters", ["Pick just one.", "Write why in “Make it easier to keep”."], "It is in your Daily Schedule with a reason.", HABITS),
      step("cue", "Give it a cue", "attach a habit to something I already do", ["Fill in “After I …”.", "Choose something that happens every time."], "You did it after the cue three times.", HABITS),
      step("tiny", "Make it two minutes", "name a two-minute version for hard days", ["Make it almost too easy.", "On a hard day, do only that."], "You used the small version once and counted it.", HABITS),
      step("week", "Count the week, not the streak", "keep a habit on most days of a week", ["Aim for days per week.", "A missed day changes nothing about the next one."], "You met your weekly number once."),
      step("restart", "Restart after a miss", "start again after missing days", ["Do the small version at the next cue.", "Do not make up the missed ones."], "You came back after a gap."),
      step("adjust", "Change what does not work", "shrink, move or pause a habit that keeps slipping", ["Ask what got in the way.", "Change one thing."], "You changed one thing and tried it for a week."),
      step("month", "Look back after a month", "keep a habit going for a month and review it", ["Open the habit's dashboard.", "Keep, change or retire it."], "You reviewed a month and decided.", { ...HABITS, reviewDays: 30 }),
    ],
  },
  {
    id: "patience", group: "inner", area: "discipline", title: "Patience",
    blurb: "Wait before reacting, and stay with slow progress.",
    tools: [{ href: "/gym/feel/wait", title: "Wait ten minutes" }],
    steps: [
      step("pause-breath", "One breath first", "take one slow breath before I answer", ["Breathe out fully before replying."], "You did it in three real talks."),
      step("ten", "Delay an urge", "wait ten minutes before acting on an urge", ["Park it.", "Decide when the time is up."], "You waited once for something real.", link("/gym/feel/wait", "Wait ten minutes")),
      step("queue", "Wait without the phone", "wait in a queue without reaching for my phone", ["Look around and notice your breathing."], "You did it twice."),
      step("hear-out", "Hear someone out", "let someone finish, even when I disagree", ["Listen for two minutes.", "Ask one question before your view."], "You did it in a real disagreement."),
      step("slow-task", "Finish a slow task", "finish one slow task with no phone", ["Pick something like cooking, mending or a puzzle.", "Put the phone in another room."], "You finished it."),
      step("long-view", "Stay with slow progress", "keep practising through flat weeks", ["Pick a slow skill.", "Note what you did, not only the result. Flat weeks are normal."], "You practised for four weeks."),
    ],
  },
  {
    id: "stress", group: "inner", area: "discipline", title: "Handle stress",
    blurb: "Calm the body, sort the problem, act on one thing.",
    safety: [HELP],
    sources: [WHO, NHS, HELPLINE],
    tools: [{ href: "/gym/feel/stress", title: "Stressed now" }],
    steps: [
      step("signs", "Know your signs", "name my early signs of stress", ["Think of the last hard week: sleep, temper, body, habits.", "Write two signs."], "You caught one sign early."),
      step("calm", "Calm the body", "use breathing or grounding when stressed", ["Slow your breathing or ground yourself for two minutes."], "You used it on a stressful day.", PAUSE),
      step("sort", "Sort what you can act on", "separate what I can change from what I cannot", ["List what is on your mind.", "Mark each: I can act, or let go for now."], "You sorted a real list.", link("/gym/feel/stress", "Stressed now")),
      step("one-thing", "Do one thing", "pick one task and start it", ["Choose the smallest useful step.", "Work on it for ten minutes."], "You started it."),
      step("basics", "Look after the basics", "protect sleep, food, movement and company in a busy week", ["Pick the one you drop first.", "Plan it like an appointment."], "You kept it for a week."),
      step("talk", "Tell someone", "tell someone when stress is too much", ["Name one person or service now, before you need it.", "Say what would help."], "You told someone, or saved who you would call."),
    ],
  },
  {
    id: "handling-failure", group: "inner", area: "discipline", title: "Bounce back from failure",
    blurb: "Learn what you can, leave what is not yours, try again.",
    safety: [HELP],
    sources: [WHO, HELPLINE],
    tools: [{ href: "/gym/feel/bounce-back", title: "Bounce back" }, { href: "/practice/confidence-builder", title: "Confidence Builder" }],
    steps: [
      step("facts", "Say what happened", "describe a setback without insulting myself", ["Write only the facts.", "Then what you would say to a friend."], "You wrote one up.", link("/gym/feel/bounce-back", "Bounce back")),
      step("mine", "Split yours from not yours", "say what was mine and what was not", ["List both sides.", "Keep only one lesson."], "You did it for a real setback."),
      step("retry", "Try one small thing", "try again in a smaller way", ["Choose a retry you can do this week.", "Trying counts, whatever happens."], "You tried it.", link("/gym/feel/bounce-back", "Bounce back")),
      step("own-up", "Own up", "admit a mistake to the person it affected", ["Say what happened, its effect and what you will do."], "You said it to the person.", link("/gym/x/feel-apologise", "Apologise well")),
      step("risk", "Take a small risk", "try something I might not manage", ["Ask a question, share a draft or enter something small."], "You did it.", link("/practice/confidence-builder", "Confidence Builder")),
      step("record", "Keep your record", "look back at what I recovered from", ["Read your tried entries.", "Note what helped each time."], "You read them on a low day or in a review.", { reviewDays: 90 }),
    ],
  },
  {
    id: "something-changed", group: "inner", area: "discipline", title: "Something changed",
    blurb: "About two to four weeks for a move, new job, loss or other life change.",
    safety: [HELP, "After a death or a serious loss there is no timetable. Stop any step that feels too much."],
    sources: [WHO, HELPLINE],
    steps: [
      step("ended", "Name what ended and what stayed", "say what has ended and what has stayed", ["Write two short lists."], "Both lists are written."),
      step("control", "List what you control", "pick out what I can act on", ["Mark what is yours to change.", "Park the rest."], "You marked your list.", link("/gym/feel/stress", "Stressed now")),
      step("anchors", "Keep two anchors", "keep two daily routines while things shift", ["Choose two, such as a wake time and a walk."], "You kept them for five days.", HABITS),
      step("daily", "One small action a day", "take one small step each day", ["Each day, one thing toward the new situation."], "You did it on five days."),
      step("people", "Stay connected", "reach out while things are unsettled", ["Message one person from before and meet or greet one new one."], "You did both."),
      step("weekly", "Look back each week", "review a week of change kindly", ["What was hard, what helped, what next?"], "You did two weekly reviews.", link("/growth", "My Growth")),
      step("help", "Know when to get help", "say when I would talk to a professional", ["Get help if sleep, eating or daily tasks stay badly affected, or you feel unable to cope."], "You know who you would contact."),
    ],
  },
];
