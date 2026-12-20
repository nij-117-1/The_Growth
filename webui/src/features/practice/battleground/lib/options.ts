// src/features/practice/battleground/lib/options.ts
/**
 * Form options for the Battleground Simulator. "Random" lets the model choose. The custom fields
 * add an "Other / Custom" entry (via CustomSelectField) that takes free text.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "../types";

export const difficultyOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
];

export const domainOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "cybersecurity ransomware attack", label: "Ransomware attack" },
  { value: "phishing and social engineering campaign", label: "Phishing and social engineering" },
  { value: "insider threat inside a company", label: "Insider threat" },
  { value: "supply-chain compromise", label: "Supply-chain compromise" },
  { value: "urban defence", label: "Urban defence" },
  { value: "naval blockade", label: "Naval blockade" },
  { value: "hostile corporate takeover", label: "Hostile takeover" },
  { value: "market price war", label: "Market price war" },
  { value: "disaster response logistics", label: "Disaster response logistics" },
];

export const expertiseOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "cybersecurity", label: "Cybersecurity" },
  { value: "military tactics", label: "Military tactics" },
  { value: "crisis management", label: "Crisis management" },
  { value: "intelligence analysis", label: "Intelligence analysis" },
  { value: "logistics and operations", label: "Logistics and operations" },
  { value: "corporate strategy", label: "Corporate strategy" },
  { value: "emergency response", label: "Emergency response" },
];

export const combatStyleOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "aggressive", label: "Aggressive" },
  { value: "defensive", label: "Defensive" },
  { value: "stealth and covert", label: "Stealth and covert" },
  { value: "deception-led", label: "Deception-led" },
  { value: "methodical and patient", label: "Methodical and patient" },
  { value: "adaptive and improvising", label: "Adaptive and improvising" },
];
