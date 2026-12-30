// src/features/agent-builder/components/chat/chat-model.ts
/**
 * The label an agent gets when no model is set for it. Pure, so the server that
 * builds the agent list and the chat screens that check it use the same text.
 */

export const NO_MODEL_LABEL = "No model set";

/** True when the agent has no model, so a message cannot be answered yet. */
export function isNoModel(model: string | undefined): boolean {
  return model === NO_MODEL_LABEL;
}
