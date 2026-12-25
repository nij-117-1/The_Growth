// src/features/linguistic/roleplay/types/index.ts
/**
 * Zod schemas + TypeScript types for the Roleplay Module API
 * (Backend/linguistic/roleplay_module/api.md).
 */
import { z } from "zod";
import { CefrLevelSchema } from "@/features/linguistic/language-tester/types";
import { HINT_MAX, INSTRUCTIONS_MAX, MESSAGE_MAX, PERSONA_MAX, ROLE_NAME_MAX } from "../lib/scene";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export const ChatMessageSchema = z.object({
  role: z.string(),
  content: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/** Coach feedback on the learner's latest line, shown under the character's reply. */
export const RoleplayCoachFeedbackSchema = z.object({
  linguistic_critique: z.string().default(""),
  fluency_score: z.number().int().min(1).max(10).default(1),
  suggested_strategies: z.array(z.string()).default([]),
  is_goal_achieved: z.boolean().default(false),
});
export type RoleplayCoachFeedback = z.infer<typeof RoleplayCoachFeedbackSchema>;

export const RoleplayUiMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  feedback: RoleplayCoachFeedbackSchema.optional(),
  /** Help for a character line. Missing on chats saved before they were added. */
  reading: z.string().optional(),
  translation: z.string().optional(),
  /** Target language when the line was written. Missing on chats saved before it was added. */
  language: z.string().optional(),
});
export type RoleplayUiMessage = z.infer<typeof RoleplayUiMessageSchema>;

export const RoleplayChatRequestSchema = z.object({
  system_prompt: z.string().trim().min(1).max(PERSONA_MAX),
  history: z.array(ChatMessageSchema).default([]),
  message: z.string().trim().min(1).max(MESSAGE_MAX),
  language: z.string().trim().min(1),
  level: CefrLevelSchema.default("B1"),
  seed: z.string().trim().min(1),
  additional_instructions: z.string().trim().max(INSTRUCTIONS_MAX).optional(),
});
export type RoleplayChatRequest = z.infer<typeof RoleplayChatRequestSchema>;

export const RoleplayChatResponseSchema = z.object({
  response_message: z.string(),
  response_reading: z.string().default(""),
  response_translation: z.string().default(""),
  status: z.string().default("success"),
  feedback: RoleplayCoachFeedbackSchema,
});
export type RoleplayChatResponse = z.infer<typeof RoleplayChatResponseSchema>;

export const RoleplayScenarioRequestSchema = z.object({
  hint: z.string().trim().max(HINT_MAX).default(""),
  language: z.string().trim().min(1).max(100),
});
export type RoleplayScenarioRequest = z.infer<typeof RoleplayScenarioRequestSchema>;

export const RoleplayScenarioResponseSchema = z.object({
  title: z.string().min(1).max(120),
  system_prompt: z.string().min(1).max(2000),
});
export type RoleplayScenarioResponse = z.infer<typeof RoleplayScenarioResponseSchema>;

export const RoleRecordSchema = z.object({
  name: z.string(),
  prompt: z.string(),
});
export type RoleRecord = z.infer<typeof RoleRecordSchema>;

export const RoleSaveSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(ROLE_NAME_MAX, "Name is too long"),
  prompt: z.string().trim().min(1, "Prompt is required").max(PERSONA_MAX, "Prompt is too long"),
});
export type RoleSaveValues = z.infer<typeof RoleSaveSchema>;

export const RoleGenerateRequestSchema = z.object({
  idea: z.string().trim().max(HINT_MAX).default(""),
});
export type RoleGenerateRequest = z.infer<typeof RoleGenerateRequestSchema>;

export const RoleGenerateResponseSchema = z.object({
  name: z.string().min(1).max(200),
  prompt: z.string().min(1).max(5000),
});
export type RoleGenerateResponse = z.infer<typeof RoleGenerateResponseSchema>;

export const RoleUpdateSchema = z.object({
  prompt: z.string().trim().min(1, "Prompt is required").max(PERSONA_MAX, "Prompt is too long"),
});
export type RoleUpdateValues = z.infer<typeof RoleUpdateSchema>;
