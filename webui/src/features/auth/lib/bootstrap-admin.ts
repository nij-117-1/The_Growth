// src/features/auth/lib/bootstrap-admin.ts
/**
 * Creates the first administrator when the user store has no accounts (for example, users.json
 * is missing on a fresh install). It only runs when both environment variables are set:
 *
 *   INITIAL_ADMIN_USERNAME       the admin's username
 *   INITIAL_ADMIN_PASSWORD       the first password (or INITIAL_ADMIN_PASSWORD_HASH_BASE64, see below)
 *   INITIAL_ADMIN_EMAIL          optional; defaults to admin@localhost
 *
 * The account is active and must change its password at the first sign-in. It is only created
 * when there are no users at all, so deleting the admin later does not bring it back.
 */
import "server-only";
import { addUser, getUsers } from "./user-store";
import { recordAudit } from "./audit";
import { hashPassword } from "./password";
import { passwordError, usernameError } from "./policy";

/**
 * Safe to call on every sign-in and at startup: it reads the store and does nothing once any
 * account exists. Not cached, so a users.json that goes missing while the server runs is handled too.
 */
export async function ensureBootstrapAdmin(): Promise<void> {
  try {
    await create();
  } catch (error) {
    console.error("[bootstrap-admin] Could not create the first admin:", error);
  }
}

/**
 * The password comes from one of these, in order:
 *   INITIAL_ADMIN_PASSWORD_HASH_BASE64  a bcrypt hash, base64-encoded (a bare hash cannot be put in .env:
 *                                       the env loader expands its "$" signs)
 *   INITIAL_ADMIN_PASSWORD              the password itself; it is hashed here and never stored as plain text
 */
async function passwordHashFromEnv(): Promise<string | null> {
  const encoded = (process.env.INITIAL_ADMIN_PASSWORD_HASH_BASE64 ?? "").trim();
  if (encoded) {
    const hash = Buffer.from(encoded, "base64").toString("utf8").trim();
    if (/^\$2[aby]\$\d{2}\$/.test(hash)) return hash;
    console.error("[bootstrap-admin] INITIAL_ADMIN_PASSWORD_HASH_BASE64 does not decode to a bcrypt hash.");
    return null;
  }
  const password = process.env.INITIAL_ADMIN_PASSWORD ?? "";
  if (!password) return null;
  const problem = passwordError(password);
  if (problem) {
    console.error(`[bootstrap-admin] INITIAL_ADMIN_PASSWORD is not strong enough: ${problem}`);
    return null;
  }
  return hashPassword(password);
}

async function create(): Promise<void> {
  const username = (process.env.INITIAL_ADMIN_USERNAME ?? "").trim();
  if (!username) return;

  if ((await getUsers()).length > 0) return;

  const problem = usernameError(username);
  if (problem) {
    console.error(`[bootstrap-admin] INITIAL_ADMIN_USERNAME is not valid: ${problem}`);
    return;
  }
  const passwordHash = await passwordHashFromEnv();
  if (!passwordHash) return;

  try {
    await addUser({
      username,
      email: (process.env.INITIAL_ADMIN_EMAIL ?? "").trim() || "admin@localhost",
      passwordHash,
      roles: ["admin"],
      active: true,
      createdAt: new Date().toISOString(),
      mustChangePassword: true,
    });
  } catch (error) {
    // Another request created the account first. That is the outcome we wanted.
    if (error instanceof Error && error.message.includes("already exists")) return;
    throw error;
  }

  await recordAudit({ actor: "system", action: "Created the first admin account", target: username });
  console.info(`[bootstrap-admin] Created the first admin "${username}". Sign in and change the password.`);
}
