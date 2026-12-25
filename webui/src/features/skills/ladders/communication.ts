import type { Ladder } from "../types";

export const LADDERS: Ladder[] = [
  {
    id: "reading",
    group: "communication",
    title: "Reading",
    blurb: "Understand what you read and use it.",
    area: "language",
    tools: [
      { href: "/reader", title: "Margin reader" },
      { href: "/linguistic/story", title: "Story Time" },
      { href: "/linguistic/words", title: "My Words" },
      { href: "/practice/communication", title: "Communicate Better" }
    ],
    steps: [
      {
        id: "gist",
        title: "Say what a page is about",
        canDo: "say the main point of a page in one sentence",
        how: [
          "Read one page without stopping.",
          "Close it and say the main point in one sentence.",
          "Open it again and check."
        ],
        doneWhen: "You did it on two different days",
        link: { href: "/reader", title: "Margin reader" }
      },
      {
        id: "words",
        title: "Deal with a new word",
        canDo: "guess a new word from the sentence, then check it",
        how: [
          "Guess from the words around it.",
          "Check the meaning.",
          "In Margin, select it and save it to My Words."
        ],
        doneWhen: "You saved five words and reviewed them later",
        link: { href: "/reader", title: "Margin reader" }
      },
      {
        id: "summary",
        title: "Summarise a chapter",
        canDo: "summarise a chapter in three lines",
        how: [
          "Write three lines from memory.",
          "Use Check me in Margin and see what you missed."
        ],
        doneWhen: "Three chapters summarised",
        link: { href: "/reader", title: "Margin reader" }
      },
      {
        id: "questions",
        title: "Question the text",
        canDo: "ask what the writer wants me to believe and why",
        how: [
          "Write one claim from the text.",
          "Write the reason given for it.",
          "Say whether the reason is enough."
        ],
        doneWhen: "You did it with two different texts",
        link: { href: "/reader", title: "Margin reader" }
      },
      {
        id: "compare",
        title: "Compare two sources",
        canDo: "compare what two texts say about one thing",
        how: [
          "Pick one topic and two sources.",
          "Write where they agree and where they differ."
        ],
        doneWhen: "One written comparison"
      },
      {
        id: "use",
        title: "Mission: use it with someone",
        canDo: "explain something I read to another person",
        how: [
          "Tell someone the main point of something you read and why it matters to them. Answer one question.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        reviewDays: 30
      }
    ]
  },
  {
    id: "writing",
    group: "communication",
    title: "Writing",
    blurb: "From one clear sentence to a one-page argument.",
    area: "craft",
    tools: [
      { href: "/linguistic/rewriter", title: "Rewriter" },
      { href: "/practice/clarity-trainer", title: "Say It Straight" },
      { href: "/practice/communication", title: "Communicate Better" }
    ],
    steps: [
      {
        id: "sentence",
        title: "One clear sentence",
        canDo: "write one sentence that says what I mean",
        how: [
          "Say who does what.",
          "Cut words that add nothing.",
          "Read it aloud."
        ],
        doneWhen: "Five sentences on different days"
      },
      {
        id: "paragraph",
        title: "One clear paragraph",
        canDo: "write a paragraph with one idea",
        how: [
          "Put the point first.",
          "Add two or three sentences that support it.",
          "Remove anything about a second idea."
        ],
        doneWhen: "Three paragraphs"
      },
      {
        id: "message",
        title: "A short message that gets action",
        canDo: "write a message where the reader knows what to do and by when",
        how: [
          "Start with the ask.",
          "Give only the context needed.",
          "In Rewriter, choose Let me fix it first and compare."
        ],
        doneWhen: "One real message got the answer you needed",
        link: { href: "/linguistic/rewriter", title: "Rewriter" }
      },
      {
        id: "revise",
        title: "Revise your own draft",
        canDo: "improve my own draft before asking for help",
        how: [
          "Leave the draft for a while.",
          "Cut a quarter of the words.",
          "Only then ask a tool or a person."
        ],
        doneWhen: "Three drafts revised",
        link: { href: "/linguistic/rewriter", title: "Rewriter" }
      },
      {
        id: "habits",
        title: "Know your three habits",
        canDo: "name the three things I often need to fix",
        how: [
          "Look at feedback on your last few pieces.",
          "Write the three repeats in your note.",
          "Check them before you send."
        ],
        doneWhen: "You wrote your three habits and checked one piece against them",
        reviewDays: 60
      },
      {
        id: "page",
        title: "A one-page argument",
        canDo: "write one page that argues for a decision",
        how: [
          "State the decision wanted.",
          "Give up to three reasons with evidence.",
          "Answer the strongest objection."
        ],
        doneWhen: "A real reader read it",
        link: { href: "/practice/clarity-trainer", title: "Say It Straight" }
      },
      {
        id: "reader",
        title: "Mission: ask a reader",
        canDo: "ask a reader what they understood",
        how: [
          "Give someone your writing and ask what they think you want. Change it where they differ.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        reviewDays: 30
      }
    ]
  },
  {
    id: "speaking",
    group: "communication",
    title: "Everyday and work speaking",
    blurb: "Say your point clearly, out loud.",
    area: "language",
    tools: [
      { href: "/practice/clarity-trainer", title: "Say It Straight" },
      { href: "/practice/speech-rehearsal", title: "Speech Rehearsal" },
      { href: "/practice/confidence-builder", title: "Confidence Builder" },
      { href: "/practice/communication", title: "Communicate Better" }
    ],
    steps: [
      {
        id: "aloud",
        title: "Speak out loud alone",
        canDo: "speak for one minute about my day without stopping",
        how: [
          "Record one minute.",
          "Listen back once."
        ],
        doneWhen: "Done on three days",
        link: { href: "/practice/speech-rehearsal", title: "Speech Rehearsal" }
      },
      {
        id: "point",
        title: "Point first",
        canDo: "say my point in the first two sentences",
        how: [
          "Say the point, then the reason, then stop.",
          "Try a work situation in Say It Straight."
        ],
        doneWhen: "Three situations answered out loud",
        link: { href: "/practice/clarity-trainer", title: "Say It Straight" }
      },
      {
        id: "shorter",
        title: "Say it shorter",
        canDo: "give the same answer in half the time",
        how: [
          "Record an answer.",
          "Record it again in half the time."
        ],
        doneWhen: "Two pairs of takes compared",
        link: { href: "/practice/speech-rehearsal", title: "Speech Rehearsal" }
      },
      {
        id: "ask",
        title: "Mission: ask one question",
        canDo: "ask one question in a meeting, class or shop",
        how: [
          "Ask one real question where you would normally stay quiet.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        link: { href: "/practice/confidence-builder", title: "Confidence Builder" },
        reviewDays: 30
      },
      {
        id: "opinion",
        title: "Mission: give your view",
        canDo: "give my view and one reason in a group",
        how: [
          "Say what you think and why, in two sentences.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        link: { href: "/practice/confidence-builder", title: "Confidence Builder" },
        reviewDays: 30
      },
      {
        id: "disagree",
        title: "Disagree well",
        canDo: "disagree without attacking the person",
        how: [
          "Repeat their point fairly.",
          "Say where you see it differently and why.",
          "Ask what they think."
        ],
        doneWhen: "Used in one real conversation",
        link: { href: "/practice/debate", title: "Debate" }
      },
      {
        id: "hard",
        title: "Mission: a hard conversation",
        canDo: "start a conversation I have been putting off",
        how: [
          "Write your first sentence, rehearse it, then have the conversation. Stop if you feel unsafe.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        link: { href: "/practice/confidence-builder", title: "Confidence Builder" },
        reviewDays: 60
      }
    ]
  },
  {
    id: "second-language",
    group: "communication",
    title: "Using a second language",
    blurb: "Use it in real places, not only in drills.",
    area: "language",
    tools: [
      { href: "/linguistic/today", title: "Today's Session" },
      { href: "/linguistic/words", title: "My Words" },
      { href: "/linguistic/overheard", title: "Overheard" },
      { href: "/practice/communication", title: "Communicate Better" }
    ],
    steps: [
      {
        id: "sounds",
        title: "Hear the sounds",
        canDo: "tell the main sounds of the language apart",
        how: [
          "Do a short drill.",
          "Say each sound back."
        ],
        doneWhen: "One drill round on two days",
        link: { href: "/linguistic/sounds", title: "Sounds and Script" }
      },
      {
        id: "greet",
        title: "Greet and introduce yourself",
        canDo: "greet someone and say who I am",
        how: [
          "Learn four phrases.",
          "Use Say it back in Today's Session: record and compare by ear."
        ],
        doneWhen: "You said it without looking",
        link: { href: "/linguistic/today", title: "Today's Session" }
      },
      {
        id: "order",
        title: "Order or buy something",
        canDo: "order food or buy something",
        how: [
          "Do the scene for that place.",
          "Practise the price you may hear."
        ],
        doneWhen: "You finished the scene twice",
        link: { href: "/linguistic/today", title: "Today's Session" },
        reviewDays: 30
      },
      {
        id: "hear",
        title: "Catch the key detail",
        canDo: "understand a time, price or announcement by ear",
        how: [
          "Listen before you read the words."
        ],
        doneWhen: "Right on two different days",
        link: { href: "/linguistic/overheard", title: "Overheard" },
        reviewDays: 30
      },
      {
        id: "review",
        title: "Keep your words",
        canDo: "remember words I learned last week",
        how: [
          "Review the words that are due."
        ],
        doneWhen: "Reviewed on three different days",
        link: { href: "/linguistic/words", title: "My Words" },
        reviewDays: 14
      },
      {
        id: "talk",
        title: "Keep a short chat going",
        canDo: "keep a conversation going for a few turns",
        how: [
          "Practise in Roleplay.",
          "Learn how to ask someone to repeat or slow down."
        ],
        doneWhen: "Five turns without switching language",
        link: { href: "/linguistic/roleplay", title: "Roleplay" }
      },
      {
        id: "real",
        title: "Mission: use it for real",
        canDo: "use the language with a real person",
        how: [
          "Order, greet or ask a question in your new language.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        reviewDays: 30
      }
    ]
  },
  {
    id: "listening",
    group: "communication",
    title: "Listening",
    blurb: "Hear what was said and what was meant.",
    area: "language",
    tools: [
      { href: "/practice/listen-back", title: "Listen and Play Back" },
      { href: "/linguistic/overheard", title: "Overheard" },
      { href: "/practice/communication", title: "Communicate Better" }
    ],
    steps: [
      {
        id: "nointerrupt",
        title: "Let them finish",
        canDo: "let someone finish without interrupting",
        how: [
          "Wait two seconds after they stop.",
          "Then reply."
        ],
        doneWhen: "Noticed in three conversations"
      },
      {
        id: "main",
        title: "Find the main point",
        canDo: "hear a short talk once and say the main point",
        how: [
          "Play it once.",
          "Say the point, the feeling and one question."
        ],
        doneWhen: "Two talks done",
        link: { href: "/practice/listen-back", title: "Listen and Play Back" }
      },
      {
        id: "back",
        title: "Say it back",
        canDo: "repeat someone's point before I reply",
        how: [
          "Say: So you mean...",
          "Let them correct you."
        ],
        doneWhen: "Done in a real conversation",
        why: "It shows you misunderstood before it matters."
      },
      {
        id: "feeling",
        title: "Notice the feeling",
        canDo: "name how someone seems to feel without assuming",
        how: [
          "Say: You sound... is that right?",
          "Accept the answer."
        ],
        doneWhen: "Done twice"
      },
      {
        id: "notes",
        title: "Take notes from a talk",
        canDo: "note three points from a ten minute talk",
        how: [
          "Write key words only.",
          "Summarise aloud afterwards."
        ],
        doneWhen: "Two talks summarised"
      },
      {
        id: "noise",
        title: "Listen when it is harder",
        canDo: "follow fast speech or two speakers",
        how: [
          "Try the faster talk, or a discussion with two people.",
          "Ask for a repeat when you need it."
        ],
        doneWhen: "Main points right on two days",
        link: { href: "/practice/listen-back", title: "Listen and Play Back" }
      },
      {
        id: "real",
        title: "Mission: listen for real",
        canDo: "repeat their point before replying in a real conversation",
        how: [
          "In your next conversation, say their point back first. Write two lines about what happened.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        reviewDays: 30
      }
    ]
  },
  {
    id: "public-speaking",
    group: "communication",
    title: "Public speaking",
    blurb: "From talking alone to talking to a room.",
    area: "craft",
    tools: [
      { href: "/practice/speech-rehearsal", title: "Speech Rehearsal" },
      { href: "/practice/clarity-trainer", title: "Say It Straight" },
      { href: "/practice/confidence-builder", title: "Confidence Builder" },
      { href: "/practice/communication", title: "Communicate Better" }
    ],
    steps: [
      {
        id: "message",
        title: "One message",
        canDo: "say the one thing my audience should remember",
        how: [
          "Write it in one sentence.",
          "Cut anything that does not support it."
        ],
        doneWhen: "One sentence written",
        link: { href: "/practice/clarity-trainer", title: "Say It Straight" }
      },
      {
        id: "outline",
        title: "Outline the talk",
        canDo: "plan an opening, up to three points and an ending",
        how: [
          "Write only key words.",
          "Learn the first and last sentence."
        ],
        doneWhen: "One outline made"
      },
      {
        id: "rehearse",
        title: "Rehearse alone",
        canDo: "rehearse out loud, listen back and improve one thing",
        how: [
          "Record, replay, pick one goal, record again."
        ],
        doneWhen: "Two takes compared",
        link: { href: "/practice/speech-rehearsal", title: "Speech Rehearsal" },
        reviewDays: 30
      },
      {
        id: "questions",
        title: "Handle questions",
        canDo: "answer a question I did not plan for",
        how: [
          "List five likely questions.",
          "Answer aloud. It is fine to say: I will find out."
        ],
        doneWhen: "Five answered aloud",
        link: { href: "/practice/speech-rehearsal", title: "Speech Rehearsal" }
      },
      {
        id: "friend",
        title: "Mission: one friend",
        canDo: "give my talk to one person",
        how: [
          "Ask them what they remember.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        reviewDays: 30
      },
      {
        id: "small",
        title: "Mission: a small group",
        canDo: "speak to a small group or meeting",
        how: [
          "Give a short part of your talk or an update.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        link: { href: "/practice/confidence-builder", title: "Confidence Builder" },
        reviewDays: 30
      },
      {
        id: "room",
        title: "Mission: a larger room",
        canDo: "give the real talk",
        how: [
          "Give it. Note one thing that went well and one to change.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        link: { href: "/practice/speech-rehearsal", title: "Speech Rehearsal" },
        reviewDays: 90
      }
    ]
  },
  {
    id: "storytelling",
    group: "communication",
    title: "Storytelling",
    blurb: "Tell true moments so people care.",
    area: "craft",
    tools: [
      { href: "/practice/story-bank", title: "Story Bank" },
      { href: "/practice/communication", title: "Communicate Better" }
    ],
    steps: [
      {
        id: "notice",
        title: "Catch a moment",
        canDo: "note a small real moment worth telling",
        how: [
          "Write one moment from this week.",
          "Share others' private details only with permission."
        ],
        doneWhen: "Three moments saved",
        link: { href: "/practice/story-bank", title: "Story Bank" }
      },
      {
        id: "shape",
        title: "Shape it",
        canDo: "give a story a scene, a problem, a turn and a point",
        how: [
          "Fill in the four parts."
        ],
        doneWhen: "One story shaped",
        link: { href: "/practice/story-bank", title: "Story Bank" }
      },
      {
        id: "sixty",
        title: "Tell it in a minute",
        canDo: "tell it aloud in 60 seconds without reading",
        how: [
          "Record, listen, tell it again."
        ],
        doneWhen: "Told twice out loud",
        link: { href: "/practice/story-bank", title: "Story Bank" }
      },
      {
        id: "lengths",
        title: "Stretch and shrink",
        canDo: "tell the same story in 30 seconds and in two minutes",
        how: [
          "Keep the point the same.",
          "Change how much detail you give."
        ],
        doneWhen: "Both lengths recorded",
        link: { href: "/practice/story-bank", title: "Story Bank" }
      },
      {
        id: "tell",
        title: "Mission: tell someone",
        canDo: "tell a story to a real person",
        how: [
          "Tell it, and note how they reacted.",
          "Before and after, rate your nerves from 1 to 5 and put both in your note."
        ],
        doneWhen: "You did it with a real person",
        link: { href: "/practice/story-bank", title: "Story Bank" },
        reviewDays: 30
      },
      {
        id: "reuse",
        title: "Use it to make a point",
        canDo: "use a story in an interview, talk or discussion",
        how: [
          "Pick the story that fits the point.",
          "End by saying why you told it."
        ],
        doneWhen: "Used once for a real purpose",
        link: { href: "/practice/story-bank", title: "Story Bank" }
      }
    ]
  }
];
