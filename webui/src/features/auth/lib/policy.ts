/**
 * Account rules shared by the browser forms and the Server Actions, so both sides
 * always agree. Pure module: no imports, safe on the client, tested with node:test.
 */
export const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "One lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "One number", test: (p: string) => /\d/.test(p) },
  { label: "One special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

/** bcrypt ignores everything after 72 bytes. */
const MAX_PASSWORD_BYTES = 72;

export function passwordError(password: string): string | null {
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return "Password is too long (72 bytes at most).";
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password));
  return missing.length ? `Password needs: ${missing.map((r) => r.label.toLowerCase()).join(", ")}.` : null;
}

export function usernameError(username: string): string | null {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{1,31}$/.test(username)
    ? null
    : "Use 2 to 32 letters, numbers, dots, dashes or underscores, starting with a letter or number.";
}

export function emailError(email: string): string | null {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+$/.test(email) ? null : "Enter a valid email address.";
}

/** Trims, lowercases the built-in names, removes duplicates. Returns null if any name is unusable. */
export function normalizeRoles(roles: string[]): string[] | null {
  const out = new Set<string>();
  for (const raw of roles) {
    const role = raw.trim();
    if (!role) continue;
    if (!/^[A-Za-z0-9._-]{1,32}$/.test(role)) return null;
    const lower = role.toLowerCase();
    out.add(lower === "admin" || lower === "user" ? lower : role);
  }
  return [...out];
}

export function hasAdminRole(roles: string[]): boolean {
  return roles.some((role) => role.toLowerCase() === "admin");
}

/** Only same-site paths are allowed as a post-login destination (no open redirect). */
export function safeNextPath(raw: string | null | undefined): string {
  const fallback = "/dashboard";
  if (!raw || raw.length > 500 || !raw.startsWith("/") || raw.startsWith("//") || /[\\\u0000-\u001f]/.test(raw)) {
    return fallback;
  }
  const path = raw.split(/[?#]/)[0];
  return path === "/login" || path === "/register" || path === "/select-mode" || path === "/" ? fallback : raw;
}
