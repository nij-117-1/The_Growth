/** Ready-made starter stages per pack. They work with no AI and are meant to be edited. */
import { isMoneyGoal } from "../../../money/lib/topics";
import type { PackId } from "../../types";
import type { PlainStage } from "./stages";

/** Used instead of the general stages when the goal is about the person's own money. */
const MONEY_STAGES: PlainStage[] = [
  {
    title: "See where it goes",
    summary: "Know what comes in and what goes out before changing anything.",
    checkpoints: [
      "Write down everything you spend for three days",
      "List your regular bills and their due dates",
      "Add up one month of money in and money out",
      "Find one cost to cut or cancel",
    ],
  },
  {
    title: "Start an emergency fund",
    summary: "A small cushion, so a surprise does not become a debt.",
    checkpoints: [
      "Choose a first target you can reach, even a small one",
      "Keep it apart from spending money",
      "Move an amount on pay day, before you spend",
      "Decide what counts as an emergency",
    ],
  },
  {
    title: "Clear costly debt",
    summary: "Pay at least the minimum on everything, then put extra on one debt. Skip this if you have none.",
    checkpoints: [
      "List every debt with its balance, interest rate and minimum payment",
      "Choose an order: highest interest rate first, or smallest balance first",
      "Contact a free, official debt advice service if you cannot pay the minimums",
      "Make this month's payments on time",
    ],
  },
  {
    title: "Understand your pay and tax",
    summary: "Read what you earn and what is taken from it. The rules depend on your country.",
    checkpoints: [
      "Read one real payslip and look up every line you do not know",
      "Find your tax authority's official website",
      "Check whether you must file a tax return, and by when",
      "Put the deadline in your tasks",
    ],
  },
  {
    title: "Start investing, carefully",
    summary: "Only with money you can leave for years. Investments can fall as well as rise.",
    checkpoints: [
      "Learn the difference between saving and investing",
      "Read how fees change a result over many years",
      "Check any firm is authorised by your financial regulator",
      "Learn the signs of an investment scam",
    ],
  },
];

const TEMPLATES: Record<PackId, (field: string) => PlainStage[]> = {
  medicine: () => [
    {
      title: "Get ready for training",
      summary: "Find out what it takes to get in, and start building it.",
      checkpoints: [
        "Read the entry requirements on the official website of a school or training body",
        "List the subjects, grades and entrance exams you need",
        "Check any age limits, health checks and background checks",
        "Talk to someone who works in this role",
      ],
    },
    {
      title: "Basic professional training",
      summary: "Get into the course and complete it.",
      checkpoints: [
        "Apply to approved courses",
        "Set a weekly study routine",
        "Pass the first-year exams",
        "Complete the required clinical placements",
      ],
    },
    {
      title: "Licence and supervised practice",
      summary: "Become allowed to practise, under supervision.",
      checkpoints: [
        "Confirm the licence steps with the official regulator",
        "Pass the licensing exam",
        "Complete the supervised practice period",
        "Register with the regulator",
      ],
    },
    {
      title: "Specialist training",
      summary: "Choose a specialty and qualify in it.",
      checkpoints: [
        "Try the specialties that interest you",
        "Apply for a specialist training post",
        "Pass the specialist exams",
        "Keep a record of your supervised cases",
      ],
    },
    {
      title: "Expert practice",
      summary: "Go deep, teach others and keep up to date.",
      checkpoints: [
        "Keep your licence and required learning up to date",
        "Take part in an audit or research project",
        "Teach or mentor a junior colleague",
      ],
    },
  ],
  sport: () => [
    {
      title: "Healthy start",
      summary: "Build a safe base before training hard.",
      checkpoints: [
        "Get a health check if you have pain or a medical condition",
        "Film your technique and compare it with an instructional video",
        "Train regularly for two months without injury",
        "Write down your starting results",
      ],
    },
    {
      title: "Build the basics",
      summary: "Technique, fitness, sleep and food that support training.",
      checkpoints: [
        "Write a training plan and adjust it each week",
        "Practise the key techniques every week",
        "Plan rest days and enough sleep",
        "Enter your first local competition",
      ],
    },
    {
      title: "Compete locally and regionally",
      summary: "Learn to perform when it counts.",
      checkpoints: [
        "Find out the age groups and entry rules",
        "Compete several times in a season",
        "Review video and results after each competition",
        "Meet the qualifying mark for the next level",
      ],
    },
    {
      title: "National level",
      summary: "Selections, squads and tougher competition.",
      checkpoints: [
        "Read the selection rules from the national governing body",
        "Learn the anti-doping rules",
        "Meet the national qualifying standard",
        "Attend selection trials or national championships",
      ],
    },
    {
      title: "Top level",
      summary: "Stay healthy and competitive for as long as it makes sense to you.",
      checkpoints: [
        "Build a support team you trust",
        "Plan your season with recovery in it",
        "Keep a plan for study or work alongside sport",
      ],
    },
  ],
  general: (field) => [
    {
      title: "Explore the field",
      summary: `Learn what people in ${field} really do, and what the top looks like.`,
      checkpoints: [
        "Talk to someone who works in the field",
        "Find the official body or trade association, if there is one",
        "Check which qualifications, licences or age limits apply",
        "Try a small project or a trial day",
      ],
    },
    {
      title: "Learn the basics",
      summary: "Take a course, an apprenticeship or a structured self-study plan.",
      checkpoints: [
        "Choose a course, apprenticeship or study plan",
        "Set a weekly practice routine",
        "Finish your first complete piece of work",
        "Ask for honest feedback on it",
      ],
    },
    {
      title: "Get real experience",
      summary: "Do the work for real people, with someone to learn from.",
      checkpoints: [
        "Get a first job, placement or volunteer role",
        "Find a mentor",
        "Pass any exam or licence you need",
        "Keep a record of your best work",
      ],
    },
    {
      title: "Become skilled",
      summary: "Work on your own and handle harder problems.",
      checkpoints: [
        "Choose an area to specialise in",
        "Lead a piece of work from start to finish",
        "Get an advanced qualification if it matters in your field",
      ],
    },
    {
      title: "Reach the top of your craft",
      summary: "Be known for good work and help others grow.",
      checkpoints: [
        "Share what you know through talks, writing or teaching",
        "Mentor someone newer",
        "Enter a recognised award, selection or senior role if you want to",
      ],
    },
  ],
};

export function templateStages(pack: PackId, field: string, goal = ""): PlainStage[] {
  if (pack === "general" && isMoneyGoal(goal || field)) return MONEY_STAGES;
  return TEMPLATES[pack](field.trim() || "your field");
}
