/** Pure rules for the practice driving logbook. */
import { z } from "zod";
import { isDateKey } from "@/features/tools/tasks/lib/dates";

export const CONDITIONS = ["Daylight", "Dark", "Rain", "Ice or fog", "Town", "Country road", "Fast road"] as const;
export const SKILLS = ["Cockpit checks and mirrors", "Moving off and stopping", "Junctions", "Roundabouts", "Parking", "Reversing", "Hill starts", "Overtaking and lane changes", "Emergency stop", "Independent driving"] as const;
export const MAX_DRIVES = 1000;

export const driveSchema = z.object({
  day: z.string().refine(isDateKey, "Choose a date."),
  minutes: z.number().int().min(5, "At least 5 minutes.").max(600, "At most 600 minutes."),
  conditions: z.array(z.enum(CONDITIONS)).max(CONDITIONS.length),
  skills: z.array(z.enum(SKILLS)).max(SKILLS.length),
  supervisor: z.string().trim().max(60),
  note: z.string().trim().max(500),
  confirmed: z.boolean(),
});
export type DriveInput = z.infer<typeof driveSchema>;
export type Drive = DriveInput & { id: string };

export function totals(drives: readonly Drive[]) {
  const sum = (list: readonly Drive[]) => list.reduce((total, drive) => total + drive.minutes, 0);
  return {
    all: sum(drives),
    confirmed: sum(drives.filter((drive) => drive.confirmed)),
    dark: sum(drives.filter((drive) => drive.conditions.includes("Dark"))),
  };
}

export const hours = (minutes: number) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
