/**
 * Skills where learning alone can kill or injure. Overrides the "no human coach" rule. Client-safe.
 * The fixed cards below are never written by AI.
 */
export type SkillRisk = "water" | "first-aid" | "contact";

const WORDS: [SkillRisk, RegExp][] = [
  ["water", /\b(swim(s|mer|ming)?|water (polo|safety|sports?)|diving|scuba|snorkel\w*|free[- ]?div\w*|surf(ing|er)?|kayak\w*|canoe\w*|rowing|sailing|paddle ?board\w*|life[- ]?saving|lifeguard\w*)\b/i],
  ["first-aid", /\b(first[- ]aid|cpr|resuscitation|defibrillator|paramedic\w*)\b/i],
  [
    "contact",
    /\b(self[- ]?defen[cs]e|martial arts?|(kick)?boxing|muay[- ]thai|karate|taekwondo|judo|ju[- ]?jitsu|jiu[- ]?jitsu|bjj|mma|wrestling|krav[- ]maga|aikido|kung[- ]fu|fighting|sparring|fencing|kendo)\b/i,
  ],
];

/** The first risk found in any of the texts (subject name, goal, topic). Water comes first. */
export function skillRisk(...texts: (string | null | undefined)[]): SkillRisk | null {
  const text = texts.filter(Boolean).join(" ");
  return WORDS.find(([, words]) => words.test(text))?.[0] ?? null;
}

const COMMON = "These rules override any rule above about training alone or not mentioning a coach.";

/** Added to AI system prompts. */
export const RISK_GUIDANCE: Record<SkillRisk, string> = {
  water: `Water safety: this skill can cause drowning. ${COMMON} Say plainly that the learner must never swim or practise in water alone, must use lifeguarded water, and that a non-swimmer learns only with a qualified swimming instructor. Never write in-water drills, breath-holding challenges or self-tests in water. Only offer dry-land study: safety knowledge, planning and notes from lessons. Filming yourself is not supervision.`,
  "first-aid": `First aid: wrong steps can cost a life. ${COMMON} Say that hands-on skills must be learned on an in-person course with a manikin. Do not write your own first aid steps, rates or depths: point to current guidance from a resuscitation council, Red Cross or St John Ambulance and to the emergency call handler. Never suggest practising compressions, thrusts or back blows on a person, and never say the learner is certified or ready.`,
  contact: `Contact risk: ${COMMON} Solo movement drills are fine. Grabs, holds, throws, ground work, strikes against a person, sparring and weapons must be learned only in person with a qualified instructor, and you should say so when relevant. For self-defence, avoiding trouble, leaving and getting help come first.`,
};

export interface SafetyCard {
  title: string;
  lines: string[];
  href: string;
}

export const SAFETY_CARDS: Record<SkillRisk, SafetyCard> = {
  water: {
    title: "Water safety comes first",
    lines: [
      "Never swim or practise in water alone. Use lifeguarded water.",
      "If you cannot swim, learn only with a qualified swimming instructor.",
      "This app cannot supervise you. It only helps with preparation on dry land.",
    ],
    href: "/skills/swimming",
  },
  "first-aid": {
    title: "Learn first aid hands-on",
    lines: [
      "In an emergency, call your emergency number first (for example 999, 112 or 911). The call handler will guide you.",
      "Take an in-person course with a manikin. This app cannot judge your hands, depth or force.",
    ],
    href: "/skills/first-aid",
  },
  contact: {
    title: "Contact skills need a qualified instructor",
    lines: [
      "Solo drills do not prepare you to defend yourself or to spar.",
      "Learn grabs, holds, sparring and anything involving another person only in an in-person class.",
    ],
    href: "/skills/self-defence",
  },
};
