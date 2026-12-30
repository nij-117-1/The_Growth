# 161 Sign in and register: password in the URL before hydration

## Cause
`LoginForm` and `RegisterForm` had no `method`, and their submit handler only runs after hydration. A submit before hydration fell back to a native GET, which put `username` and `password` in the query string (`/login?username=...&password=...`).

## Changes
- `webui/src/features/auth/components/login-form.tsx`: `method="post"` on the form. The submit button is disabled until the component has mounted (`hydrated` state set in an effect). Fields, labels, messages, redirect (`router.replace(next)`), and the `loginUser` call are unchanged.
- `webui/src/features/auth/components/register-form.tsx`: same two changes. Fields, validation, captcha, and `registerUser` are unchanged.
- No change to `actions/`, `lib/`, or auth policy. The public API is the same.

## Checks
- `npx tsc --noEmit -p .` in `webui`: exit 0, no output.
- Throwaway script `/tmp/opencode/qa/work/login161/check.mjs`, one Chromium, one worker, QA server on 8120 (not restarted):
  - App JS blocked so hydration never happens. Submit button is disabled in the server HTML. Enter pressed with filled fields: URL stays `/login`, no password in any request or URL.
  - Immediate click right after load: nothing submitted, URL stays `/login`, no password in any URL.
  - Normal sign-in as qa001 after hydration: lands on `/dashboard`, no password in any URL.

## Not verified
- Register form in the browser (only tsc and code reading). Same pattern as login.
- A pre-hydration POST to `/login` is not handled by the page, so it would not sign in. It cannot happen while the button is disabled, and Enter does not submit a form whose default button is disabled.
- Dark mode and phone widths for the disabled state. The button looks the same apart from the disabled style.
- `PROGRESS.md` item 161 not changed (owner to close).

## Owner notes
- Failed sign-ins before hydration now wait for JS; the button is visibly disabled until then.
- Shared request 149 in `162-shared-requests.md` and the item in `150-menu-hubs.md` are resolved by this change.
