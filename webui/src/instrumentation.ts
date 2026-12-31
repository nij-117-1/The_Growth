// src/instrumentation.ts
/**
 * Runs once when the Node.js server starts (Next.js calls register()).
 * Refuses to start in production without a real JWT_SECRET. Without this check the app
 * would start, every sign-in would fail, and the user would only see a silent sign-out.
 * A clear startup error is easier to diagnose.
 */

const DEV_SECRET = "change-this-secret-in-production";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  if (process.env.NODE_ENV === "production") {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret === DEV_SECRET || secret.startsWith("replace-with")) {
      throw new Error(
        "JWT_SECRET must be set to a private random value in production. Generate one with: openssl rand -hex 32"
      );
    }
  }

  // If no accounts exist (for example users.json is missing), create the first admin from
  // INITIAL_ADMIN_USERNAME and INITIAL_ADMIN_PASSWORD_HASH. Does nothing when those are not set.
  const { ensureBootstrapAdmin } = await import("./features/auth/lib/bootstrap-admin");
  await ensureBootstrapAdmin();
}
