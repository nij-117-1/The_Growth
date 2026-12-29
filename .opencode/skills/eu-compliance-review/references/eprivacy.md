# Cookies and consent guide (ePrivacy and GDPR consent)

## When it applies
The product reads or writes anything on the user's device (cookies, localStorage, sessionStorage, IndexedDB, fingerprinting) or loads third-party scripts, embeds, or fonts. National rules differ, so name the member state assumed.

## Checks
### A. Cookies, trackers, consent (ePrivacy Art. 5(3), GDPR Art. 4(11), Art. 7)
- No non-essential cookie, localStorage item, pixel, or script runs before consent. Check on first load with an empty profile.
- Consent banner: "Reject all" on the first layer with equal prominence to "Accept all". No pre-ticked boxes. No dark patterns (low-contrast reject, hidden reject, nudging).
- Granular categories (necessary, analytics, marketing). Only necessary cookies are on by default.
- Consent is recorded with timestamp and version, stored separately from profile data.
- Withdrawal is as easy as consent: a persistent "Cookie settings" link in the footer.
- Honour Global Privacy Control (GPC) where required by national law.
- The ePrivacy rule covers any read or write on the device, not only cookies: localStorage, sessionStorage, IndexedDB, fingerprinting. Strictly necessary storage (login session, security, remembering the consent choice itself) is exempt; theme, language, and analytics preferences need a case-by-case look, and analytics generally needs consent unless a national regulator's exemption clearly applies.
- Consent is re-asked at sensible intervals and when purposes change, and a refusal is not re-prompted on every visit.
- Essential cookies are truly necessary (session, CSRF, auth). Document each one.

## How to test
1. List every storage key and cookie in the code, including those set by libraries.
2. Open the app in an empty browser profile. Before touching anything, record cookies, storage, and every request to another host.
3. Choose "Reject all", use the main journeys, and record again.
4. Choose "Accept all", then withdraw, and confirm non-essential items stop and are removed.
5. Sign in and repeat for authenticated pages.

## What counts as a pass
- Pass: the browser run shows only strictly necessary items before consent and after rejection, and each one has a stated reason.
- A code search alone cannot pass this area. Mark it Partial or Not checked.
- A banner is not required if only strictly necessary storage is used. Say so instead of recommending one.

## Needs counsel
Whether a given item is strictly necessary when in doubt, national analytics exemptions, and consent wording.
