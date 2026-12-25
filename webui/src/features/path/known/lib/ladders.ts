/** Ideas for public work, from small to big, per field pack. Ideas only: nothing here is a promise. */
import type { PackId } from "../../types";
import type { EntryType } from "../types";

export interface Idea {
  id: string;
  /** Who would see it. */
  reach: "People you know" | "Local" | "Regional" | "National";
  type: EntryType;
  title: string;
  how: string;
}

export const LADDERS: Record<PackId, readonly Idea[]> = {
  medicine: [
    { id: "med-teach", reach: "People you know", type: "talk", title: "Teach one topic to your study group or team", how: "Ten minutes on something you learned well. Ask one person what was unclear." },
    { id: "med-volunteer", reach: "Local", type: "volunteering", title: "Help at a health awareness or first aid event", how: "Join an organised event and work within what you are trained to do." },
    { id: "med-case", reach: "Local", type: "talk", title: "Present a case at a local meeting", how: "Ask a senior to supervise. Get the permission your workplace requires and remove every patient detail." },
    { id: "med-audit", reach: "Local", type: "project", title: "Do a small audit or quality improvement project", how: "Pick one everyday problem, measure it, try one change, measure again. Register it first if your workplace asks." },
    { id: "med-poster", reach: "Regional", type: "talk", title: "Show a poster at a regional meeting", how: "Turn your case or audit into one page. Ask your supervisor to check it before you submit." },
    { id: "med-paper", reach: "National", type: "article", title: "Write a paper or case report with a supervisor", how: "Choose a journal, follow its rules on consent and authorship, and expect to revise." },
    { id: "med-national", reach: "National", type: "talk", title: "Give a talk at a national conference", how: "Submit work you have already presented and improved." },
  ],
  sport: [
    { id: "sport-club", reach: "People you know", type: "competition", title: "Take part in a club event", how: "Aim to finish and learn how the day works. Note your result." },
    { id: "sport-volunteer", reach: "Local", type: "volunteering", title: "Help run a club session or event", how: "Timing, marshalling or setting up. You will get to know coaches and officials." },
    { id: "sport-local", reach: "Local", type: "competition", title: "Enter a local or open competition", how: "Check the entry rules, age group and any qualifying mark with your coach." },
    { id: "sport-project", reach: "Local", type: "project", title: "Keep a training project and share what you learned", how: "Pick one skill, work on it for a few weeks, and write down what changed." },
    { id: "sport-regional", reach: "Regional", type: "competition", title: "Compete at a regional event", how: "Plan the season with your coach so you arrive fresh and qualified." },
    { id: "sport-story", reach: "Regional", type: "article", title: "Write a short piece for your club or local news", how: "Tell what you tried and what helped. Thank the people who helped you." },
    { id: "sport-national", reach: "National", type: "competition", title: "Qualify for and compete at a national event", how: "Read the official qualifying standards and deadlines early." },
  ],
  general: [
    { id: "gen-show", reach: "People you know", type: "project", title: "Finish one small piece of work and show it", how: "A lesson, a dish, a design. Ask two people for honest feedback." },
    { id: "gen-volunteer", reach: "Local", type: "volunteering", title: "Use your skill to help at a local group or event", how: "Real work for real people is the best proof." },
    { id: "gen-talk", reach: "Local", type: "talk", title: "Give a short talk or demonstration locally", how: "Teach one thing in ten minutes at a school, club, library or work meeting." },
    { id: "gen-article", reach: "Local", type: "article", title: "Write about something you solved", how: "Say what the problem was, what you tried and what you would change." },
    { id: "gen-compete", reach: "Regional", type: "competition", title: "Enter a competition or open call", how: "Read the rules, including who owns your entry and any fee, before you send it." },
    { id: "gen-wider", reach: "National", type: "talk", title: "Present at a national event or publication", how: "Offer work that has already had feedback and been improved." },
    { id: "gen-award", reach: "National", type: "award", title: "Apply for an award or ask to be nominated", how: "Attach the work you listed here. Not winning is normal and you can try again." },
  ],
};

export const PACK_WARNINGS: Record<PackId, string> = {
  medicine:
    "Patient confidentiality: never share names, photos, dates, places or rare details that could identify a patient, even in a “removed names” story. Follow your workplace and journal rules on consent.",
  sport: "Before you post photos or results of other people, especially children, get permission from them or a parent. Do not share injury or health details you would not want a selector to read.",
  general: "Ask before you share photos, names or work belonging to other people, pupils, customers or your employer.",
};

export const ONLINE_SAFETY =
  "Be careful what you put online. Leave out your home address, phone number, date of birth, school and daily routine. If you are under 18, ask a parent or trusted adult before you share anything.";
