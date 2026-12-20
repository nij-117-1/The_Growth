// src/features/auth/lib/user-store.ts
/**
 * Unified user store facade.
 * Selects the storage backend based on the USER_DB_TYPE environment variable:
 *   - "json"  (default) -> JSON file at DATA_DIR/users.json (or USERS_JSON_PATH)
 *   - "mongo"           -> MongoDB via MONGODB_URI / MONGODB_DB_NAME
 *
 * All auth actions must import from this module instead of a concrete backend.
 */

import type { UserRecord } from '@/features/identity/types';
import * as jsonDb from './json-db';
import * as mongoDb from './mongo-db';

export type UserStore = {
  getUsers(): Promise<UserRecord[]>;
  findUserByUsername(username: string): Promise<UserRecord | undefined>;
  addUser(user: UserRecord): Promise<void>;
  updateUser(
    username: string,
    updates: Partial<Pick<UserRecord, 'email' | 'passwordHash' | 'roles' | 'active' | 'failedLoginAttempts'>>
  ): Promise<UserRecord>;
};

export function getUserDbType(): 'json' | 'mongo' {
  return process.env.USER_DB_TYPE === 'mongo' ? 'mongo' : 'json';
}

function getStore(): UserStore {
  if (getUserDbType() === 'mongo') {
    return mongoDb;
  }
  return jsonDb;
}

export async function getUsers(): Promise<UserRecord[]> {
  return getStore().getUsers();
}

export async function findUserByUsername(username: string): Promise<UserRecord | undefined> {
  return getStore().findUserByUsername(username);
}

export async function addUser(user: UserRecord): Promise<void> {
  await getStore().addUser(user);
}

export async function updateUser(
  username: string,
  updates: Partial<Pick<UserRecord, 'email' | 'passwordHash' | 'roles' | 'active' | 'failedLoginAttempts'>>
): Promise<UserRecord> {
  return getStore().updateUser(username, updates);
}
