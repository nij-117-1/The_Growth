// src/features/linguistic/roleplay/lib/roles-store.ts
/**
 * Per-user storage for roleplay personas. Replaces the Python YAML-file store. Each user has
 * one JSON file, keyed by the persona name. Keys follow the old file-name rule (lower case,
 * spaces become underscores), so "Captain Bob" and "captain_bob" are the same persona.
 * Server-only.
 */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { RoleRecordSchema, type RoleRecord } from "../types";

const NAMESPACE = "linguistic.roleplay-roles";

type RoleMap = Record<string, RoleRecord>;

/** The storage key for a persona name. */
export function roleKey(name: string): string {
  return name.toLowerCase().replace(/ /g, "_");
}

function rolesFrom(raw: unknown): RoleMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const roles: RoleMap = {};
  for (const [key, value] of Object.entries(raw)) {
    const parsed = RoleRecordSchema.safeParse(value);
    if (parsed.success) roles[key] = parsed.data;
  }
  return roles;
}

export async function listRoleNames(username: string): Promise<string[]> {
  const roles = rolesFrom(await readUserData<unknown>(username, NAMESPACE, {}));
  return Object.keys(roles).sort();
}

export async function getRole(username: string, name: string): Promise<RoleRecord> {
  const role = rolesFrom(await readUserData<unknown>(username, NAMESPACE, {}))[roleKey(name)];
  if (!role) throw new Error("Role not found");
  return role;
}

/** Throws "Role already exists" when the name is taken. Nothing is written in that case. */
export async function createRole(username: string, role: RoleRecord): Promise<RoleRecord> {
  await updateUserData<unknown>(username, NAMESPACE, {}, (raw) => {
    const roles = rolesFrom(raw);
    const key = roleKey(role.name);
    if (roles[key]) throw new Error("Role already exists");
    return { ...roles, [key]: role };
  });
  return role;
}

/** Throws "Role not found" when the persona does not exist. */
export async function updateRole(username: string, name: string, prompt: string): Promise<RoleRecord> {
  let updated: RoleRecord | undefined;
  await updateUserData<unknown>(username, NAMESPACE, {}, (raw) => {
    const roles = rolesFrom(raw);
    const key = roleKey(name);
    const current = roles[key];
    if (!current) throw new Error("Role not found");
    updated = { ...current, prompt };
    return { ...roles, [key]: updated };
  });
  if (!updated) throw new Error("Role not found");
  return updated;
}

/** Throws "Role not found" when the persona does not exist. */
export async function deleteRole(username: string, name: string): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, {}, (raw) => {
    const roles = rolesFrom(raw);
    const key = roleKey(name);
    if (!roles[key]) throw new Error("Role not found");
    const rest: RoleMap = { ...roles };
    delete rest[key];
    return rest;
  });
}
