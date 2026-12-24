// src/features/auth/lib/json-db.ts
/**
 * Low-level JSON file operations for user storage.
 * Handles both direct-array and { users: [] } JSON structures.
 * Provides read and write operations for the user database.
 */

import { dataLocationFromEnv } from "@/lib/data-dir";
import { promises as fs } from 'fs';
import nodePath from 'path';
import { UserRecord, UserUpdates } from '@/features/identity/types';

function getDbPath(): string {
  return dataLocationFromEnv("USERS_JSON_PATH", "users.json");
}

/**
 * Reads and parses the JSON database file.
 * Handles both array and { users: [] } structures.
 */
async function readDb(): Promise<UserRecord[]> {
  const path = getDbPath();
  try {
    const data = await fs.readFile(path, 'utf-8');
    const db = JSON.parse(data);
    const users = Array.isArray(db) ? db : db.users;
    return users ?? [];
  } catch (error) {
    // No file yet means no users. Any other failure must surface: treating a broken
    // file as empty would let the next write erase every account.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    console.error(`[DB] Failed to read ${path}:`, error);
    throw new Error('User database could not be read');
  }
}

/**
 * Writes the full users array back to the JSON database.
 * Preserves the original file structure (array vs object).
 * Writes to a temporary file and renames it, so a crash cannot leave half a file.
 */
async function writeDb(users: UserRecord[]): Promise<void> {
  const path = getDbPath();
  let content: unknown = users;
  try {
    const db = JSON.parse(await fs.readFile(path, 'utf-8'));
    if (!Array.isArray(db)) content = { ...db, users };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  await fs.mkdir(nodePath.dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(content, null, 2), 'utf-8');
  await fs.rename(temp, path);
}

// Read-modify-write cycles run one at a time, so two requests cannot overwrite each other.
const globalForDb = globalThis as unknown as { userDbQueue?: Promise<unknown> };

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const next = (globalForDb.userDbQueue ?? Promise.resolve()).then(task, task);
  globalForDb.userDbQueue = next.catch(() => undefined);
  return next;
}

/**
 * Retrieves all users from the JSON database.
 */
export async function getUsers(): Promise<UserRecord[]> {
  return readDb();
}

/**
 * Finds a single user by username.
 */
export async function findUserByUsername(username: string): Promise<UserRecord | undefined> {
  const users = await readDb();
  return users.find(u => u.username === username);
}

/**
 * Adds a new user to the database. Throws if username already exists.
 */
export async function addUser(user: UserRecord): Promise<void> {
  await serialize(async () => {
    const users = await readDb();
    if (users.some(u => u.username === user.username)) {
      throw new Error(`User '${user.username}' already exists`);
    }
    users.push(user);
    await writeDb(users);
  });
}

/**
 * Updates specific fields of an existing user. Throws if not found.
 */
export async function updateUser(username: string, updates: UserUpdates): Promise<UserRecord> {
  return serialize(async () => {
    const users = await readDb();
    const index = users.findIndex(u => u.username === username);
    if (index === -1) {
      throw new Error(`User '${username}' not found`);
    }
    users[index] = { ...users[index], ...updates };
    await writeDb(users);
    return users[index];
  });
}
