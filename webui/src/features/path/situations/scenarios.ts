/** The practice situations for each field pack. Every person in them is invented. */
import type { PackId } from "../types";

export interface Scenario {
  id: string;
  title: string;
  /** What the person practises, in plain words. */
  goal: string;
  /** Who the AI plays. */
  role: string;
  /** What the other person says first. */
  opening: string;
  detailLabel: string;
  detailExample: string;
  /** The AI plays several teammates. */
  group?: boolean;
}

export const SCENARIOS: Record<PackId, readonly Scenario[]> = {
  medicine: [
    {
      id: "history",
      title: "Taking a patient history",
      goal: "Ask clear, kind questions and find out what is wrong.",
      role: "an invented adult patient who has had a cough for a while and is a bit worried",
      opening: "Hello. I've had this cough for a while now and it just won't go away.",
      detailLabel: "A complaint you want to practise",
      detailExample: "Headaches that started last month",
    },
    {
      id: "bad-news",
      title: "Breaking bad news",
      goal: "Share hard news gently, check understanding and make room for feelings.",
      role: "an invented adult patient waiting for test results, who becomes upset in a realistic way",
      opening: "You said the results are back. Should I be worried?",
      detailLabel: "What the news is (made up)",
      detailExample: "The scan shows the knee needs an operation",
    },
    {
      id: "handover",
      title: "Handover to a senior",
      goal: "Give a short, clear summary and say what you need.",
      role: "a busy but fair senior doctor receiving a handover, who asks sharp follow-up questions",
      opening: "I've got a few minutes. Which patient, and what do you need from me?",
      detailLabel: "The invented case you are handing over",
      detailExample: "Older man, new fever after surgery yesterday",
    },
    {
      id: "oral-exam",
      title: "Oral exam",
      goal: "Think out loud and answer in an ordered way.",
      role: "a fair oral examiner who asks one question at a time and follows up on the answer",
      opening: "Take a seat. When you are ready, tell me how you would approach the topic you prepared.",
      detailLabel: "Topic to be examined on",
      detailExample: "Chest pain in an adult",
    },
  ],
  sport: [
    {
      id: "race-nerves",
      title: "Race-day nerves",
      goal: "Say how you feel and settle on a plan before you start.",
      role: "a calm teammate in the warm-up area shortly before the start",
      opening: "You've gone quiet. We're on soon. How are you feeling?",
      detailLabel: "Your event",
      detailExample: "800 m final",
    },
    {
      id: "after-loss",
      title: "Talking to a coach after a loss",
      goal: "Talk honestly about what happened and agree the next step.",
      role: "a coach who is disappointed but cares about the athlete",
      opening: "Tough one today. Talk me through it: what happened out there?",
      detailLabel: "What happened",
      detailExample: "I started too fast and faded at the end",
    },
    {
      id: "trial",
      title: "Selection trial",
      goal: "Show why you are ready, without overselling.",
      role: "a selector having a short chat with an athlete at a trial",
      opening: "Before you go out there, tell me why you should be in this squad.",
      detailLabel: "Sport and level",
      detailExample: "Regional under-18 football",
    },
    {
      id: "media",
      title: "Media question",
      goal: "Answer calmly, briefly and without blaming anyone.",
      role: "a local reporter asking fair but pointed questions right after an event",
      opening: "That wasn't the result people expected. What went wrong?",
      detailLabel: "The event and result",
      detailExample: "We lost the semi-final by one point",
    },
  ],
  general: [
    {
      id: "interview",
      title: "Job interview",
      goal: "Answer with real examples from your own experience.",
      role: "a friendly but thorough interviewer",
      opening: "Thanks for coming in. Tell me a bit about yourself and why this role interests you.",
      detailLabel: "The job or course",
      detailExample: "Junior chef at a busy restaurant",
    },
    {
      id: "difficult-client",
      title: "Difficult client",
      goal: "Stay calm, listen, and offer what you can actually do.",
      role: "an unhappy but not abusive client",
      opening: "I have to be honest, this is not what I asked for, and I'm frustrated.",
      detailLabel: "What went wrong",
      detailExample: "The website is a week late",
    },
    {
      id: "presenting",
      title: "Presenting your work",
      goal: "Explain your work simply and handle questions.",
      role: "a curious listener who asks honest questions, including a hard one",
      opening: "Go ahead. In a sentence or two, what did you make and why does it matter?",
      detailLabel: "The work you are presenting",
      detailExample: "A lesson plan for teaching fractions",
    },
    {
      id: "mentor",
      title: "Asking a mentor",
      goal: "Ask for help clearly and respect their time.",
      role: "an experienced, busy person in the field who is open to helping if asked clearly",
      opening: "Sure, I have a few minutes. What did you want to ask me?",
      detailLabel: "What you hope to get help with",
      detailExample: "How to move from line cook to head chef",
    },
  ],
};

/** Teamwork and first-time leading. Offered with every field. */
export const TEAM_SCENARIOS: readonly Scenario[] = [
  {
    id: "team-plan",
    title: "Group: split the work",
    goal: "Get everyone's view, including the quiet one, and agree who does what.",
    role: "three invented teammates: Sam, who wants to decide alone; Priya, who is quiet; and Alex, who disagrees with Sam",
    opening: "Sam: Right, I've already decided how we do this. Alex: Hang on, we never talked about it. Priya: …",
    detailLabel: "What the team has to do",
    detailExample: "Put on a small fundraising event",
    group: true,
  },
  {
    id: "team-uneven",
    title: "Group: someone is not doing their share",
    goal: "Raise it without blame and agree a fair next step.",
    role: "two invented teammates: Jordan, who has missed their tasks and is defensive, and Mei, who is fed up",
    opening: "Mei: I did the whole thing again last night. Jordan: I've been busy, okay?",
    detailLabel: "The shared work",
    detailExample: "A group assignment due next week",
    group: true,
  },
  {
    id: "lead-delegate",
    title: "Leading: delegate a task",
    goal: "Hand over a task with the goal, the limits and a time to check in.",
    role: "a willing but unsure new team member",
    opening: "You wanted to see me? I hope I haven't done something wrong.",
    detailLabel: "The task",
    detailExample: "Running the Saturday stock check",
  },
  {
    id: "lead-feedback",
    title: "Leading: give hard feedback",
    goal: "Say what happened and its effect, listen, and agree one change.",
    role: "a capable team member who has been late lately and feels unappreciated",
    opening: "Is this about this morning? It was only a few minutes.",
    detailLabel: "What you need to raise",
    detailExample: "Late to three shifts this month",
  },
  {
    id: "lead-settle",
    title: "Leading: settle two teammates",
    goal: "Hear both sides fairly and agree how they will work together.",
    role: "two invented teammates, Kim and Ravi, who blame each other",
    opening: "Kim: Ravi changed my work without asking. Ravi: Because it was wrong.",
    detailLabel: "What they fell out over",
    detailExample: "Who was meant to answer a customer",
    group: true,
  },
  {
    id: "lead-mistake",
    title: "Leading: own a team mistake",
    goal: "Say what went wrong and your part, without blaming your team.",
    role: "a manager above you who wants to know what happened",
    opening: "The order went out wrong and the customer is unhappy. What happened?",
    detailLabel: "What went wrong",
    detailExample: "We missed a delivery date",
  },
  {
    id: "lead-meeting",
    title: "Leading: a ten-minute meeting",
    goal: "Open with the purpose, keep to it, and close with names and dates.",
    role: "three invented teammates: Noor, who drifts off topic; Ben, who stays silent; and Tia, who is practical",
    opening: "Noor: Before we start, did anyone see what happened at lunch? Tia: Can we get going?",
    detailLabel: "What the meeting is for",
    detailExample: "Planning next week's rota",
    group: true,
  },
];

export const findScenario = (pack: PackId, id: string): Scenario | null =>
  [...SCENARIOS[pack], ...TEAM_SCENARIOS].find((scenario) => scenario.id === id) ?? null;
