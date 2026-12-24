/**
 * Server Actions for admin user management.
 * Every export checks for an admin itself: Server Actions can be called directly,
 * without ever loading an admin page.
 */

'use server';

import { addUser, findUserByUsername, getUsers, updateUser } from '../lib/user-store';
import { validateIdentity } from '@/features/identity/lib/auth-guard';
import type { PublicUser, UserRecord } from '@/features/identity/types';
import { emailError, hasAdminRole, normalizeRoles, passwordError, usernameError } from '../lib/policy';
import { hashPassword } from '../lib/password';
import { limiters, loginKey } from '../lib/throttle';
import { readAudit, recordAudit, type AuditEntry } from '../lib/audit';

export type AdminResult = { success: true } | { success: false; error: string };

async function requireAdmin() {
  const identity = await validateIdentity();
  if (!hasAdminRole(identity.groups)) throw new AdminError('Admin access is required.');
  return identity;
}

/** Errors whose message is safe to show. Anything else becomes a generic message. */
class AdminError extends Error {}

async function run(task: (actor: string) => Promise<void>): Promise<AdminResult> {
  // Outside the try: the guard signals "not signed in" by throwing a redirect.
  const identity = await validateIdentity();
  if (!hasAdminRole(identity.groups)) return { success: false, error: 'Admin access is required.' };
  try {
    await task(identity.username);
    return { success: true };
  } catch (error) {
    if (error instanceof AdminError) return { success: false, error: error.message };
    console.error('[ADMIN] action failed:', error);
    return { success: false, error: 'The change could not be saved. Try again.' };
  }
}

async function mustFind(username: string): Promise<UserRecord> {
  const user = await findUserByUsername(username);
  if (!user) throw new AdminError('User not found.');
  return user;
}

/** Refuses changes that would leave nobody able to administer the app. */
async function keepAnAdmin(target: UserRecord) {
  if (!target.active || !hasAdminRole(target.roles)) return;
  const others = (await getUsers()).filter(
    (u) => u.username !== target.username && u.active && hasAdminRole(u.roles)
  );
  if (others.length === 0) throw new AdminError('This is the only active admin. Make another admin first.');
}

export async function listUsers(): Promise<PublicUser[]> {
  await requireAdmin();
  return (await getUsers()).map((u) => ({
    username: u.username,
    email: u.email,
    roles: u.roles,
    status: u.active ? 'active' : u.pendingApproval ? 'pending' : 'inactive',
    locked: limiters.login.retryAfter(loginKey(u.username)) > 0,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt ?? null,
  }));
}

export async function getAuditLog(): Promise<AuditEntry[]> {
  await requireAdmin();
  return readAudit(30);
}

export async function createUserByAdmin(input: {
  username: string;
  email: string;
  password: string;
  admin: boolean;
}): Promise<AdminResult> {
  return run(async (actor) => {
    const username = input.username.trim();
    const email = input.email.trim();
    const invalid = usernameError(username) ?? emailError(email) ?? passwordError(input.password);
    if (invalid) throw new AdminError(invalid);
    if ((await getUsers()).some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      throw new AdminError('Username already exists.');
    }
    await addUser({
      username,
      email,
      passwordHash: await hashPassword(input.password),
      roles: input.admin ? ['user', 'admin'] : ['user'],
      active: true,
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
    });
    await recordAudit({ actor, action: input.admin ? 'Created an admin account' : 'Created an account', target: username });
  });
}

export async function resetUserPassword(username: string, password: string): Promise<AdminResult> {
  return run(async (actor) => {
    const invalid = passwordError(password);
    if (invalid) throw new AdminError(invalid);
    const user = await mustFind(username);
    if (actor === user.username) throw new AdminError('Change your own password in Settings > Account.');
    await updateUser(username, {
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
      sessionVersion: (user.sessionVersion ?? 0) + 1,
      failedLoginAttempts: 0,
    });
    limiters.login.reset(loginKey(username));
    await recordAudit({ actor, action: 'Reset password and signed the user out', target: username });
  });
}

export async function updateUserRoles(username: string, roles: string[]): Promise<AdminResult> {
  return run(async (actor) => {
    const next = normalizeRoles(roles);
    if (!next) throw new AdminError('Role names use letters, numbers, dots, dashes or underscores.');
    const user = await mustFind(username);
    if (hasAdminRole(user.roles) && !hasAdminRole(next)) {
      if (actor === username) throw new AdminError('You cannot remove your own admin role.');
      await keepAnAdmin(user);
    }
    await updateUser(username, { roles: next });
    await recordAudit({ actor, action: 'Changed roles', target: username, detail: next.join(', ') || 'none' });
  });
}

export async function setUserActive(username: string, active: boolean): Promise<AdminResult> {
  return run(async (actor) => {
    const user = await mustFind(username);
    if (!active) {
      if (actor === username) throw new AdminError('You cannot deactivate your own account.');
      await keepAnAdmin(user);
    }
    await updateUser(
      username,
      active
        ? { active: true, pendingApproval: false, failedLoginAttempts: 0 }
        : { active: false, sessionVersion: (user.sessionVersion ?? 0) + 1 }
    );
    if (active) limiters.login.reset(loginKey(username));
    await recordAudit({ actor, action: active ? 'Activated account' : 'Deactivated account', target: username });
  });
}

export async function unlockUser(username: string): Promise<AdminResult> {
  return run(async (actor) => {
    limiters.login.reset(loginKey(username));
    await recordAudit({ actor, action: 'Unlocked sign-in', target: username });
  });
}

export async function signOutUser(username: string): Promise<AdminResult> {
  return run(async (actor) => {
    const user = await mustFind(username);
    await updateUser(username, { sessionVersion: (user.sessionVersion ?? 0) + 1 });
    await recordAudit({ actor, action: 'Signed user out everywhere', target: username });
  });
}
