/** Client-safe types, choices and limits for Feel. */
import { z } from "zod";

export const FAMILIES = [
  { id: "happy", label: "Happy", words: ["Content", "Glad", "Excited", "Proud", "Grateful", "Hopeful", "Relieved"] },
  { id: "sad", label: "Sad", words: ["Disappointed", "Lonely", "Hurt", "Discouraged", "Grieving", "Flat", "Regretful"] },
  { id: "angry", label: "Angry", words: ["Annoyed", "Frustrated", "Resentful", "Irritated", "Furious", "Jealous", "Disrespected"] },
  { id: "afraid", label: "Afraid", words: ["Nervous", "Worried", "Anxious", "Overwhelmed", "Insecure", "Panicked", "Uneasy"] },
  { id: "ashamed", label: "Ashamed", words: ["Embarrassed", "Guilty", "Awkward", "Inadequate", "Self-conscious"] },
  { id: "calm", label: "Calm", words: ["Peaceful", "Settled", "Safe", "Rested", "Curious"] },
  { id: "unsure", label: "Not sure", words: ["Mixed", "Confused", "Numb", "Restless", "Tired"] },
] as const;

export const NEEDS = ["Rest", "Space", "To be heard", "Support", "Clarity", "Respect", "Connection", "To act"] as const;

export const INTENSITY = ["Very mild", "Mild", "Medium", "Strong", "Very strong"] as const;

export const checkInSchema = z
  .object({
    family: z.enum(FAMILIES.map((family) => family.id)),
    feeling: z.string().max(40),
    intensity: z.number().int().min(1).max(INTENSITY.length),
    trigger: z.string().trim().max(1000),
    need: z.string().trim().max(200),
  })
  .refine((value) => FAMILIES.some((f) => f.id === value.family && (f.words as readonly string[]).includes(value.feeling)));

export type CheckInInput = z.input<typeof checkInSchema>;
export type CheckIn = z.output<typeof checkInSchema> & { id: string; createdAt: string };

export const PEOPLE = [
  { id: "partner", label: "Partner", example: "We keep arguing about who does the housework." },
  { id: "parent", label: "Parent", example: "I want to say I can't visit this weekend." },
  { id: "friend", label: "Friend", example: "My friend often cancels on me at the last minute." },
  { id: "colleague", label: "Colleague", example: "A colleague presented my idea as their own." },
  { id: "sibling", label: "Brother or sister", example: "My brother keeps borrowing my things without asking." },
  { id: "child", label: "Child", example: "My child shouts when it is time to stop screen time." },
  { id: "grandparent", label: "Grandparent", example: "I have not called in weeks and want to reconnect." },
  { id: "manager", label: "Manager", example: "I need to say my workload is too much." },
  { id: "neighbour", label: "Neighbour", example: "My neighbour's music is loud late at night." },
  { id: "teacher", label: "Teacher", example: "I want to ask why I got this mark." },
  { id: "housemate", label: "Housemate", example: "We need to agree how to share the cleaning." },
  { id: "other", label: "Someone else", example: "I want to thank someone who helped me through a hard month." },
] as const;

export const TALK_LIMITS = { situation: 600, message: 800, turns: 8 } as const;

export const talkSchema = z
  .object({
    who: z.enum(PEOPLE.map((person) => person.id)),
    /** "push": the other person keeps pushing after a "no". */
    push: z.boolean().optional(),
    situation: z.string().trim().min(1).max(TALK_LIMITS.situation),
    messages: z
      .array(z.object({ from: z.enum(["you", "them"]), text: z.string().trim().min(1).max(TALK_LIMITS.message * 2) }))
      .min(1)
      .max(TALK_LIMITS.turns * 2),
  })
  // Turns alternate and start with the user, whose messages have the shorter cap.
  .refine((talk) =>
    talk.messages.every((m, i) => m.from === (i % 2 ? "them" : "you") && (m.from === "them" || m.text.length <= TALK_LIMITS.message)),
  );

export type TalkInput = z.input<typeof talkSchema>;
export type TalkMessage = TalkInput["messages"][number];
export interface TalkFeedback {
  wentWell: string;
  tryInstead: string;
  sayThis: string;
  safetyConcern: boolean;
}
