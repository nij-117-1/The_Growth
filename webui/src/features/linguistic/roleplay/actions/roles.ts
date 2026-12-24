/**
 * Server Actions for the roleplay personas, stored per user. The owner always comes from the
 * signed-in identity. Expected failures are returned, not thrown.
 */
"use server";

import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { toResult } from "../lib/action-result";
import { parseOrThrow } from "../lib/input";
import { generateRoleplayRole } from "../lib/role-generate";
import { createRole, deleteRole, listRoles, updateRole } from "../lib/roles-store";
import {
  RoleGenerateRequestSchema,
  RoleSaveSchema,
  RoleUpdateSchema,
  type ActionResult,
  type RoleGenerateResponse,
  type RoleRecord,
  type RoleSaveValues,
  type RoleUpdateValues,
} from "../types";

async function currentUsername(): Promise<string> {
  return (await getCurrentIdentity()).username;
}

export async function listRoleplayRolesAction(): Promise<ActionResult<RoleRecord[]>> {
  return toResult(async () => listRoles(await currentUsername()));
}

export async function createRoleplayRoleAction(input: RoleSaveValues): Promise<ActionResult<RoleRecord>> {
  return toResult(async () => {
    const role = parseOrThrow(RoleSaveSchema, input, "Check the name and prompt, then try again.");
    return createRole(await currentUsername(), { name: role.name, prompt: role.prompt });
  });
}

export async function updateRoleplayRoleAction(
  name: string,
  input: RoleUpdateValues,
): Promise<ActionResult<RoleRecord>> {
  return toResult(async () => {
    const update = parseOrThrow(RoleUpdateSchema, input, "Check the prompt, then try again.");
    return updateRole(await currentUsername(), name, update.prompt);
  });
}

export async function deleteRoleplayRoleAction(name: string): Promise<ActionResult<null>> {
  return toResult(async () => {
    await deleteRole(await currentUsername(), name);
    return null;
  });
}

/** Drafts a persona with the AI. Nothing is saved; the form shows the draft for review. */
export async function generateRoleplayRoleAction(input: {
  idea: string;
}): Promise<ActionResult<RoleGenerateResponse>> {
  return toResult(async () => {
    const request = parseOrThrow(RoleGenerateRequestSchema, input, "The idea is too long.");
    const existing = await listRoles(await currentUsername());
    return generateRoleplayRole({ idea: request.idea, existingNames: existing.map((role) => role.name) });
  });
}
