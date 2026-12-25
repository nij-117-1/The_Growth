// src/instrumentation.ts
/**
 * Runs once when the Node.js server starts (Next.js calls register()).
 * Refuses to start in production without a real JWT_SECRET. Without this check the app
 * would start, every sign-in would fail, and the user would only see a silent sign-out.
 * A clear startup error is easier to diagnose.
 */

const DEV_SECRET = "change-this-secret-in-production";

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "production") return;
  // SSO deployments take identity from the proxy headers, so the local secret is not used for sign-in.
  if (process.env.SSO_HEADER_AUTH === "true") return;

  const secret = process.env.JWT_SECRET;
  if (!secret || secret === DEV_SECRET || secret.startsWith("replace-with")) {
    throw new Error(
      "JWT_SECRET must be set to a private random value in production. Generate one with: openssl rand -hex 32"
    );
  }
}
