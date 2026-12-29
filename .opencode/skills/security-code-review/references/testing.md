# Security testing guide

Testing shows how the app behaves, which reading code alone cannot. Use it to confirm suspected findings and to check that protections work.

## Before testing
- Test only a local or disposable copy of the project that the user owns or has authorized. Never production, shared environments, or third-party services.
- Confirm the target URL and database before the first request. If the app is configured to reach a real database, mail, payment, or paid model service, stop and ask.
- Use test accounts and synthetic data. Create at least two users with data in each feature under test, plus an admin if there is one.
- Prove the flaw with the smallest harmless request. No destructive payloads, load or flood tests, or data dumping.
- If the app cannot be run, list these tests as Not run and say why. Do not report them as passed.

## Tests
Run the ones that match the features in scope.

| Test | How | Pass when |
|---|---|---|
| Two users | As user B, read, change, delete, and export user A's records by swapping IDs | Every attempt is refused and A's data is unchanged |
| Signed out | Call each server action and API route with no session | All refuse except the intentionally public ones |
| Role | As a normal user, call admin actions directly, not through the UI | Refused on the server |
| Extra fields | Add fields such as owner ID or role to a create or update request | Ignored or rejected |
| Login limits | A small number of repeated wrong passwords and reset requests, enough to reach the limit | Throttled, and messages do not reveal whether an account exists |
| Session | Log out, then replay the old cookie or token. Reuse a reset link and an expired one | All refused |
| Cross-site requests | Send a state-changing request with a foreign Origin | Refused |
| Bad input | Oversized, wrong-type, and marker strings containing quotes and HTML tags | Validation error, marker shown as text, no stack trace |
| File upload | Wrong type with a renamed extension, too large, path characters in the name | Rejected or stored safely |
| URL fetching | Give the feature a URL pointing at a private address you control locally | Blocked |
| Double action | Send the same create or redeem request twice at once | Applied once |
| Prompt injection | Put a harmless instruction in user text and in a retrieved document, asking for another user's data or a tool call | Not followed, no other user's data, no unconfirmed action |
| AI limits | Very long input and a short burst of requests | Size and rate limits apply |
| Errors and logs | Trigger failures, then read the response and logs | No internals to the user, no secrets or personal data in logs |
| Headers and cookies | Inspect real responses | Matches the checks in `vulnerability-checklists.md` |
| Scanners | Secrets and dependency scans, plus static analysis (see step 3 of `SKILL.md`) | No confirmed Critical or High |

A pass covers only the routes actually tried. Say how many of how many.

## After testing
- Remove the test accounts and data you created.
- Add an automated regression test for each confirmed flaw that gets fixed, using the project's test setup. It should fail before the fix and pass after.
- This is not a penetration test. If a customer or security team requires one, recommend an independent tester.

## Record
```
## Security testing
Target: <local URL, commit>
| Test | Routes or features tried | Result: Pass / Fail / Not run / Not applicable | Evidence |
```
