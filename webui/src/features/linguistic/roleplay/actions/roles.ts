// src/features/linguistic/roleplay/actions/roles.ts
/**
 * Server Actions for the roleplay personas, stored per user (replaces the Python
 * /linguistic/roleplay_module/roles endpoints: list, get, create, update, delete).
 */
"use server";

import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { parseOrThrow } from "../lib/input";
import { createRole, deleteRole, getRole, listRoleNames, updateRole } from "../lib/roles-store";
import {
  RoleSaveSchema,
  RoleUpdateSchema,
  type RoleRecord,
  type RoleSaveValues,
  type RoleUpdateValues,
} from "../types";

async function currentUsername(): Promise<string> {
  return (await getCurrentIdentity()).username;
}

export async function listRoleplayRolesAction(): Promise<string[]> {
  return listRoleNames(await currentUsername());
}

export async function getRoleplayRoleAction(name: string): Promise<RoleRecord> {
  return getRole(await currentUsername(), name);
}

export async function createRoleplayRoleAction(input: RoleSaveValues): Promise<RoleRecord> {
  const role = parseOrThrow(RoleSaveSchema, input, "Invalid roleplay role payload");
  return createRole(await currentUsername(), { name: role.name, prompt: role.prompt });
}

export async function updateRoleplayRoleAction(name: string, input: RoleUpdateValues): Promise<RoleRecord> {
  const update = parseOrThrow(RoleUpdateSchema, input, "Invalid roleplay role update");
  return updateRole(await currentUsername(), name, update.prompt);
}

export async function deleteRoleplayRoleAction(name: string): Promise<void> {
  await deleteRole(await currentUsername(), name);
}
