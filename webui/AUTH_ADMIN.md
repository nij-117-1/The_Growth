# Sign-in, dashboard, settings and admin

## Before you deploy
- **`JWT_SECRET` is required in production.** Without it, or with a placeholder, password sign-in fails on purpose. Generate one with `openssl rand -hex 32`.
- **SSO needs `SSO_HEADER_AUTH=true`.** Identity headers are ignored in production otherwise. Turn it on only when a proxy sets them and the app cannot be reached around that proxy.
- Outside production, a visitor with no session still gets an admin fallback user. Do not expose a dev server to people you do not trust.

## Where things live
- `src/features/identity/lib/auth-guard.ts`: who is asking. Every page and Server Action goes through it.
- `src/features/auth/lib/`: account rules (`policy.ts`), attempt limits (`throttle.ts`), audit log (`audit.ts`), user store.
- `src/proxy.ts`: records the requested path so sign-in can return to it. It authorises nothing.
- `src/features/announcement/`, `src/features/settings/`: announcement and account page.

A new admin Server Action must check the role itself. A layout or page check does not protect it.

## Security fixes
- The user list, including password hashes, could be requested without signing in. It now requires an admin and never contains hashes.
- Adding, editing and deleting pages had no permission check.
- In production, a meaningless `auth_token` cookie produced an admin identity.
- SSO headers were trusted even with SSO not switched on.
- Sessions now re-read the account on each request, so deactivation, deletion, role changes and password resets take effect at once.
- Sign-in logs no longer contain hash fragments or password check results.
- A broken `users.json` is now an error. Before, it read as empty and the next write erased the accounts. Writes are atomic and queued.
- Page links must be a site path or an `http(s)` URL.
- Registration and admin user actions now use the configured store, so they work with `USER_DB_TYPE=mongo`.

## Behaviour changes
- Three wrong passwords used to deactivate an account for good. Now five wrong passwords pause sign-in for 15 minutes. An admin can unlock it.
- Wrong username and wrong password give the same message. Account status is shown only after a correct password.
- Passwords need 8 or more characters with upper case, lower case, a number and a symbol, checked on the server too. Existing passwords still work.
- Registration has no "confirm password" field. A show/hide button replaces it.
- The sign-in method screen is skipped in production when SSO is off.
- Accounts that registered before this change show as "Inactive", not "Needs approval".

## Added
- Return to the requested page after sign-in; notices for an expired session and for signing out.
- Account page: roles explained, password change, sign out other devices, theme.
- Admin user list: search, status filters, approve, unlock, reset password, sign out everywhere, confirmations, last-admin and self-lockout protection, recent activity.
- Dashboard: open and overdue tasks and goals, AI model status, accounts waiting for approval, loading placeholder, admin-only notice.
- Workspace announcement, written in Markdown under Admin > System Settings. Raw HTML is not rendered and unsafe links are removed.

## Limits
- Attempt limits and used CAPTCHA codes live in memory. They reset on restart and are not shared between replicas.
- Anyone can pause sign-in for a known username by guessing wrong five times.
- The CAPTCHA code is sent to the browser as text, so it stops only simple bots.
- There is no email, so no self-service password reset.

## Tests
From `webui/`:

```bash
node -e "require('jiti')(process.cwd())('./src/features/auth/lib/auth.test.ts')"
```
