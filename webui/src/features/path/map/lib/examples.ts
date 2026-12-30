/** Real example goals for the setup form. Tapping one fills the goal and field, so nobody starts from a blank box. */
import type { PackId } from "../../types";

export interface GoalExample {
  goal: string;
  field: string;
}

export const GOAL_EXAMPLES: Record<PackId, GoalExample[]> = {
  medicine: [
    { goal: "Become a heart surgeon", field: "Medicine" },
    { goal: "Become a pharmacist", field: "Pharmacy" },
  ],
  sport: [
    { goal: "Run 800 m at national level", field: "Athletics" },
    { goal: "Play football for a professional club", field: "Football" },
  ],
  general: [
    { goal: "Become a great chef", field: "Cooking" },
    { goal: "Open my own small bakery", field: "Baking" },
  ],
};
