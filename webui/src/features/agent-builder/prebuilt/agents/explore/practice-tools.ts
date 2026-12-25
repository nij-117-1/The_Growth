/** Read-only tools for the interview coach and the language tutor. */
import { z } from "zod";
import { getActiveProfile, normalizeProfilesState } from "@/features/linguistic/language-profiles/lib/profiles";
import { listProfiles } from "@/features/practice/interview/lib/profile-db";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { readTool } from "../../define";
import { clip } from "./text";

export function interviewTools(username: string) {
  return {
    interview_list_profiles: readTool({
      id: "interview_list_profiles",
      description: "List the saved interview profiles with experience, skills and recent scores.",
      input: z.object({}),
      run: async () => ({
        profiles: (await listProfiles(username)).slice(0, 20).map((p) => ({
          id: p.id,
          name: p.name,
          experience: clip(p.experience, 600),
          skills: clip(p.skills, 600),
          interviews: (p.interviews ?? []).slice(0, 5).map((i) => ({
            finished: i.finishedAt.slice(0, 10), score_out_of_10: i.overallScore, answered: i.questionsAnswered,
            trend: i.trend, strong: i.strongAreas.slice(0, 6), weak: i.weakAreas.slice(0, 6),
          })),
        })),
      }),
    }),
    interview_read_history: readTool({
      id: "interview_read_history",
      description: "Read the questions, scores and weaknesses of one profile's past interviews.",
      input: z.object({
        profile_id: z.string().min(1).max(64).describe("Profile id from interview_list_profiles"),
        interviews: z.number().int().min(1).max(5).default(2).describe("How many recent interviews"),
      }),
      run: async ({ profile_id, interviews }) => {
        const profile = (await listProfiles(username)).find((p) => p.id === profile_id);
        if (!profile) throw new Error("No such profile.");
        return {
          interviews: (profile.interviews ?? []).slice(0, interviews).map((i) => ({
            finished: i.finishedAt.slice(0, 10),
            score_out_of_10: i.overallScore,
            questions: i.log.slice(0, 20).map((q) => ({
              question: clip(q.question, 300), topic: q.topic, difficulty: q.difficulty, score: q.score,
              weaknesses: q.weaknesses.slice(0, 3).map((w) => clip(w, 200)),
            })),
          })),
        };
      },
    }),
  };
}

export function languageTools(username: string) {
  return {
    language_get_pair: readTool({
      id: "language_get_pair",
      description: "Get the user's active language pair: the language they speak and the one they are learning.",
      input: z.object({}),
      run: async () => {
        const state = normalizeProfilesState(await readUserData<unknown>(username, "language-profiles", null));
        if (!state.chosen) return { chosen: false, link: "/linguistic/language-profiles" };
        const { nativeLanguage, targetLanguage } = getActiveProfile(state);
        return { chosen: true, native_language: nativeLanguage, target_language: targetLanguage };
      },
    }),
  };
}
