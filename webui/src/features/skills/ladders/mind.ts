/** Mind skills: thinking, learning how to learn, maths and creativity. */
import type { Ladder } from "../types";

export const LADDERS: Ladder[] = [
  {
    "id": "thinking-and-decisions",
    "group": "mind",
    "title": "Think clearly and decide well",
    "blurb": "Learn one method at a time, practise it, then use it on something real.",
    "area": "mind",
    "sources": [
      {
        "title": "G. Polya, How to Solve It (problem-solving methods)"
      },
      {
        "title": "G. Klein, Performing a Project Premortem, Harvard Business Review, 2007"
      }
    ],
    "tools": [
      {
        "href": "/gym/think/daily",
        "title": "Daily Mix"
      },
      {
        "href": "/gym/think/decisions",
        "title": "Decision journal"
      },
      {
        "href": "/gym/progress",
        "title": "My progress"
      }
    ],
    "steps": [
      {
        "id": "break-it-down",
        "title": "Break a problem down",
        "canDo": "split a big problem into small parts I can act on",
        "how": [
          "Write the problem in one sentence.",
          "List the parts, then split any part you cannot start today.",
          "Example: 'move house' becomes boxes, van, address changes, cleaning. 'Van' becomes get two prices, pick one, book.",
          "Practise on three: cook for eight, tidy one room, plan a day trip.",
          "Then do it on one real task."
        ],
        "doneWhen": "You split a real problem and finished the first small part.",
        "link": {
          "href": "/skills",
          "title": "My Skills"
        }
      },
      {
        "id": "work-backwards",
        "title": "Work backwards",
        "canDo": "plan from the goal back to today",
        "how": [
          "Write the finished result.",
          "Ask what must be true just before it, and repeat until you reach something you can do now.",
          "Example: train at 9:00, so leave 8:30, so breakfast 8:00, so up at 7:30.",
          "Practise on three: a dinner at 19:00, a form due Friday, a birthday present."
        ],
        "doneWhen": "You planned one real deadline backwards and followed the first step.",
        "link": {
          "href": "/gym/think/daily",
          "title": "Daily Mix"
        }
      },
      {
        "id": "find-the-cause",
        "title": "Find the cause",
        "canDo": "ask why until I reach a cause I can change",
        "how": [
          "State what happened, with no blame.",
          "Ask why, answer with something you can check, and ask again, up to five times.",
          "Example: late, because I missed the bus, because I looked for keys, because keys have no fixed place.",
          "There can be more than one cause.",
          "Practise on three small annoyances."
        ],
        "doneWhen": "You found one cause and changed one thing because of it.",
        "link": {
          "href": "/gym/think",
          "title": "Think tools"
        }
      },
      {
        "id": "weigh-options",
        "title": "Weigh the options",
        "canDo": "compare choices on what matters to me",
        "how": [
          "Write at least three options, including doing nothing.",
          "Name two or three things that matter and which matters most.",
          "Mark each option good, fair or poor on each.",
          "Practise on three: a meal, a phone plan, a weekend."
        ],
        "doneWhen": "You compared three options for a real choice before choosing.",
        "link": {
          "href": "/gym/think/decisions",
          "title": "Decision journal"
        }
      },
      {
        "id": "test-assumption",
        "title": "Test an assumption",
        "canDo": "spot what I am assuming and check it cheaply",
        "how": [
          "Complete the sentence 'This only works if...'.",
          "Pick the assumption that would hurt most if wrong.",
          "Find a small test: ask one person, try once, look it up in a reliable place.",
          "Practise on three plans."
        ],
        "doneWhen": "You tested one assumption before acting on it.",
        "link": {
          "href": "/gym/think/bias",
          "title": "Bias Trainer"
        }
      },
      {
        "id": "imagine-failure",
        "title": "Imagine it failed",
        "canDo": "look for what could go wrong before I start",
        "how": [
          "Imagine the plan failed a month from now.",
          "Write the most likely reasons.",
          "Change the plan for the top one."
        ],
        "doneWhen": "You changed a real plan after doing this.",
        "link": {
          "href": "/gym/think/decisions",
          "title": "Decision journal"
        }
      },
      {
        "id": "record-and-check",
        "title": "Write it down and check later",
        "canDo": "compare what I expected with what happened",
        "how": [
          "Before a real decision, write what you expect and how sure you are.",
          "Pick a date to check.",
          "On that date, write what happened. One result says little; look at several."
        ],
        "doneWhen": "You checked at least one decision on its date.",
        "why": "It is the honest way to learn how good your judgement is.",
        "link": {
          "href": "/gym/think/decisions",
          "title": "Decision journal"
        },
        "reviewDays": 90
      }
    ]
  },
  {
    "id": "learning-how-to-learn",
    "group": "mind",
    "title": "Learn how to learn and focus",
    "blurb": "Recall, spacing, mixing, focus and rest, each with one thing to do in the app.",
    "area": "knowledge",
    "sources": [
      {
        "title": "Dunlosky and others, Improving Students' Learning With Effective Learning Techniques, Psychological Science in the Public Interest, 2013"
      }
    ],
    "tools": [
      {
        "href": "/gym/think/focus-session",
        "title": "Focus session"
      },
      {
        "href": "/learning/memory-quiz",
        "title": "Memory quiz"
      },
      {
        "href": "/gym/memory",
        "title": "Memory Gym"
      },
      {
        "href": "/gym/progress",
        "title": "My progress"
      }
    ],
    "steps": [
      {
        "id": "recall",
        "title": "Recall before you look",
        "canDo": "test myself instead of only rereading",
        "how": [
          "Close the book and write or say what you remember.",
          "Then check and fix the gaps.",
          "It feels harder than rereading. That effort is part of the practice."
        ],
        "doneWhen": "You recalled something from memory on two different days.",
        "link": {
          "href": "/learning/memory-quiz",
          "title": "Memory quiz"
        }
      },
      {
        "id": "space",
        "title": "Space it out",
        "canDo": "return to something after a gap",
        "how": [
          "Look again after a day, then a few days, then a week or more.",
          "Let the app's review dates do the remembering.",
          "Add one thing of your own to review."
        ],
        "doneWhen": "You reviewed something of your own after a gap.",
        "link": {
          "href": "/learning/memory-revision",
          "title": "Revision"
        },
        "reviewDays": 30
      },
      {
        "id": "focus",
        "title": "Do one focus session",
        "canDo": "work on one task without switching",
        "how": [
          "Name one task.",
          "Put the phone out of reach.",
          "Tap each time you drift, then carry on."
        ],
        "doneWhen": "You finished three focus sessions.",
        "link": {
          "href": "/gym/think/focus-session",
          "title": "Focus session"
        }
      },
      {
        "id": "memory-technique",
        "title": "Use a memory technique",
        "canDo": "use a picture, story or place to remember something of mine",
        "how": [
          "Try one Memory Gym drill and read its technique.",
          "After the round, open 'Now use it on something of yours'."
        ],
        "doneWhen": "You remembered a real name, list or number with a technique.",
        "link": {
          "href": "/gym/memory",
          "title": "Memory Gym"
        }
      },
      {
        "id": "mix",
        "title": "Mix it up",
        "canDo": "practise different kinds of problem together",
        "how": [
          "Once you know two methods, shuffle the practice.",
          "Before each one, say which method it needs."
        ],
        "doneWhen": "You did a mixed set and named the method each time.",
        "link": {
          "href": "/gym/think/daily",
          "title": "Daily Mix"
        }
      },
      {
        "id": "explain",
        "title": "Explain it simply",
        "canDo": "explain what I learned in plain words",
        "how": [
          "Explain it aloud as if to a friend who is new to it.",
          "Where you get stuck is what to study next."
        ],
        "doneWhen": "You explained one topic and filled one gap you found.",
        "link": {
          "href": "/chat/agents?agent=builtin-explain",
          "title": "Explainer"
        }
      },
      {
        "id": "plan",
        "title": "Plan practice and rest",
        "canDo": "plan short sessions and protect sleep",
        "how": [
          "Pick two or three short times in your week.",
          "Give each one small goal.",
          "Stop for breaks, and do not trade sleep for extra study."
        ],
        "doneWhen": "You kept your plan for one week, or changed it to fit.",
        "link": {
          "href": "/gym/think/focus-session",
          "title": "Focus session"
        }
      }
    ]
  },
  {
    "id": "everyday-maths",
    "group": "mind",
    "title": "Everyday maths",
    "blurb": "From adding up a bill to reading a chart and understanding chance.",
    "area": "mind",
    "tools": [
      {
        "href": "/gym/think/maths",
        "title": "Maths practice"
      },
      {
        "href": "/gym/progress",
        "title": "My progress"
      }
    ],
    "steps": [
      {
        "id": "start",
        "title": "Find your starting point",
        "canDo": "see which topics to work on first",
        "how": [
          "Take the short starting check.",
          "A wrong answer only shows where to begin."
        ],
        "doneWhen": "You finished the starting check.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        }
      },
      {
        "id": "totals",
        "title": "Totals and change",
        "canDo": "add up prices and check change",
        "how": [
          "Add tens first, then ones.",
          "For change, count up from the price."
        ],
        "doneWhen": "You checked a real bill or change in your head.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        },
        "reviewDays": 60
      },
      {
        "id": "times-share",
        "title": "Multiply and share",
        "canDo": "work out several items or split a bill",
        "how": [
          "Split a hard number: 23 × 4 is 20 × 4 plus 3 × 4.",
          "Dividing asks: how many times what makes the total?"
        ],
        "doneWhen": "You split or multiplied something real.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        },
        "reviewDays": 60
      },
      {
        "id": "parts",
        "title": "Fractions and ratios",
        "canDo": "scale a recipe up or down",
        "how": [
          "A fraction is equal parts of one whole.",
          "In a ratio, grow every part by the same number."
        ],
        "doneWhen": "You scaled a recipe or a mix.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        },
        "reviewDays": 90
      },
      {
        "id": "percent",
        "title": "Percentages",
        "canDo": "work out a tip, share or discount",
        "how": [
          "10% is the number divided by 10; 1% is divided by 100.",
          "Build other percentages from those."
        ],
        "doneWhen": "You worked out a real discount before paying.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        },
        "reviewDays": 60
      },
      {
        "id": "change",
        "title": "Price changes and interest",
        "canDo": "tell how much a price rose or what simple interest adds",
        "how": [
          "Percentage change divides by the starting number.",
          "Real loans and savings often add interest to interest, so read the terms."
        ],
        "doneWhen": "You checked one real price change.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        }
      },
      {
        "id": "units",
        "title": "Units",
        "canDo": "switch between grams, metres and minutes",
        "how": [
          "Know how many small units make one big one.",
          "Ask whether the answer should be bigger or smaller."
        ],
        "doneWhen": "You converted a measure you needed.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        }
      },
      {
        "id": "data",
        "title": "Read a chart",
        "canDo": "find the mean, median and differences, and spot a misleading chart",
        "how": [
          "Read the labels and where the scale starts.",
          "One unusual value moves the mean more than the median."
        ],
        "doneWhen": "You explained one real chart in your own words.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        }
      },
      {
        "id": "chance",
        "title": "Chance and test results",
        "canDo": "think about odds and false alarms",
        "how": [
          "Count: out of 100 or 1000 people, how many?",
          "A positive test is not certainty. For a real result, ask a clinician."
        ],
        "doneWhen": "You restated one real 'risk' claim as 'so many out of 1000'.",
        "link": {
          "href": "/gym/think/maths",
          "title": "Maths practice"
        }
      }
    ]
  },
  {
    "id": "creativity",
    "group": "mind",
    "title": "Creativity",
    "blurb": "A four-week path: many ideas, different ideas, combining, limits, improving, and making one small thing.",
    "area": "craft",
    "tools": [
      {
        "href": "/gym/create/idea-gym",
        "title": "Idea Gym"
      },
      {
        "href": "/gym/create",
        "title": "Create"
      },
      {
        "href": "/gym/progress",
        "title": "My progress"
      }
    ],
    "steps": [
      {
        "id": "many",
        "title": "Week 1: many ideas",
        "canDo": "list ten ideas without judging them",
        "how": [
          "Set a timer and write everything.",
          "Do it on three days."
        ],
        "doneWhen": "You did three idea rounds.",
        "link": {
          "href": "/gym/create/idea-gym",
          "title": "Idea Gym"
        }
      },
      {
        "id": "different",
        "title": "Week 1: different kinds",
        "canDo": "find ideas of different kinds, not ten versions of one",
        "how": [
          "After listing, group your ideas.",
          "Add one for a new group: free, tiny, huge, from nature, the opposite."
        ],
        "doneWhen": "A round had at least four kinds of ideas.",
        "link": {
          "href": "/gym/create/idea-gym",
          "title": "Idea Gym"
        }
      },
      {
        "id": "combine",
        "title": "Week 2: combine",
        "canDo": "join two unrelated things into one idea",
        "how": [
          "Take one feature from each.",
          "Say who it is for."
        ],
        "doneWhen": "You made three combinations.",
        "link": {
          "href": "/gym/create/mixer",
          "title": "Idea Mixer"
        }
      },
      {
        "id": "limits",
        "title": "Week 2: use limits",
        "canDo": "make something with a strict limit",
        "how": [
          "Choose one limit: time, size, material or a rule.",
          "Finish even if it is rough."
        ],
        "doneWhen": "You finished two small pieces with a limit.",
        "link": {
          "href": "/gym/create",
          "title": "Create"
        }
      },
      {
        "id": "improve",
        "title": "Week 3: improve one",
        "canDo": "make one idea clearly better",
        "how": [
          "Ask what is weak about it.",
          "Change one thing: swap, remove, reverse or add."
        ],
        "doneWhen": "You have a before and after version.",
        "link": {
          "href": "/gym/x/create-reinvent",
          "title": "Reinvent It"
        }
      },
      {
        "id": "test",
        "title": "Week 3: try it",
        "canDo": "test a small version with a real person or place",
        "how": [
          "Add it under 'Try it this week'.",
          "Write what happened, including what did not work."
        ],
        "doneWhen": "You tried one idea and recorded the result.",
        "link": {
          "href": "/gym/create",
          "title": "Create"
        }
      },
      {
        "id": "ship",
        "title": "Week 4: finish and share one",
        "canDo": "finish one small thing and show it to someone",
        "how": [
          "Choose something you can finish this week.",
          "Ask them one specific question about it."
        ],
        "doneWhen": "Someone saw your finished piece.",
        "link": {
          "href": "/gym/create",
          "title": "Create"
        },
        "reviewDays": 30
      }
    ]
  }
];
