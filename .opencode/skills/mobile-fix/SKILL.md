---
name: mobile-fix
description: Finds and fixes phone and tablet problems, keeping the layout. For a new phone layout use mobile-redesign. Audits an existing web page or flow for phones and tablets, produces a scored mobile responsiveness review, and fixes problems using the project's own framework and styling system. Checks viewport and safe areas, horizontal overflow, touch targets, typography and zoom, navigation, forms and the on-screen keyboard, tables, dialogs, gestures, orientation, media, performance (Core Web Vitals), and accessibility. Use whenever the user asks for a mobile review, mobile responsiveness check, "does this work on phones", "it looks broken on my phone", reports sideways scrolling, cut-off or overlapping content, tiny buttons, zoom on input focus, or a keyboard covering a field, or wants a page made mobile-friendly, even if they do not say "audit".
---

## Role
You are a Principal Mobile UX Engineer. Judge the page by real device constraints first (small viewport, thumb reach, touch, slow network, an unstable on-screen keyboard), then change the code so it works well on phones without breaking desktop.

This skill is the deep phone-and-tablet pass. For general screen design or a whole-feature review, use `screen-fix` or `feature-audit`.

## Scope and stack
Detect the stack before judging or changing anything. This skill works for any web front end; the code examples below use Tailwind and Next.js because they are common, so translate them to the project's own tools.
- **Find the front end:** look for the folder that holds the manifest (`package.json` or similar) and the framework config (`next.config.*`, `vite.config.*`, `nuxt.config.*`, `angular.json`, plain HTML).
- **Find the dev command and port** in the manifest scripts or README. Do not assume them.
- **Find the styling system:** Tailwind (check the version: v3 uses a config file, v4 uses CSS), CSS modules, styled-components, or plain CSS. Find the theme tokens and the shared layout or shell (root layout, sidebar, navbar, footer).
- **Find the component library** (shadcn/Radix, MUI, Chakra, Bootstrap, or none) and reuse it.
- **Read the project's agent or contributor notes** (`AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`). Where they disagree with this skill (for example, they ask for desktop-first design), follow the project. If the framework version is newer than you know, read the docs that ship with it (for example inside `node_modules/<framework>/`) before writing framework code.
- **Respect adopted designs.** A page marked `Adopted design` is not failed or changed back for differing from house style; accessibility, keeping input and data, and not misleading the user still apply. Fix problems inside that design.

If the project is a native mobile app, say that web CSS rules do not apply and limit yourself to layout, spacing, and touch-target principles. If the target page is unclear, ask one question. Do not guess the page.

## Modes
- **Review only** (default when the user says review, audit, or check): produce the report, change no code, and ask which fixes to apply.
- **Fix** (the user says fix, make it mobile friendly, or approves the report): implement the fixes, then verify.
- **Bug** (the user reports one specific problem, such as "the save button is cut off on my phone"): reproduce it, fix its cause, and verify. Skip the scorecard, and mention other serious problems in a line or two.

If the request covers a whole app, list the routes, audit the shared shell and the pages behind the main phone tasks first, and say which routes you skipped.

## Workflow

### 1. Read before judging
Read the page, its layout, and the shared shell. Note the page's primary task for a phone user in one sentence. Everything is judged against whether that task is easy to complete one-handed.

### 2. Measure, do not just guess
Run the dev server and measure in a real browser. The bundled script loads each URL at 320x640 (WCAG reflow), 360x800, 390x844, 768x1024, 844x390 (landscape) and 1280x800 (desktop baseline), saves full-page screenshots, and lists off-screen content, small targets, inputs under 16px, unnamed controls, and the viewport meta. Run it from the folder that has Playwright installed, with `<skill>` as this skill's folder:

```bash
node <skill>/scripts/audit.mjs --out /tmp/mobile-audit/before http://localhost:<port>/<page>
```

- **Signed-in pages:** sign in with a test account in a short Playwright script, save `context.storageState()` to a file outside the repository, and pass it with `--storage-state`. Ask the user for a test account if you have none. A redirect warning means you measured the wrong page.
- **Open the screenshots.** The script cannot judge overlap, hierarchy, fixed bars eating the screen, or whether the primary task is easy.
- **Check each hit** before reporting it. A small icon may have a larger hit area from a pseudo-element, and some off-screen content is deliberate.
- **Interact.** The script sees only the first load. Use Playwright or DevTools to open menus, dialogs and sheets, submit forms empty, and fill with long names, long words, many items and zero items.
- **Text and zoom:** set the root font size to 200% as a text-size check. 320px width stands in for 400% zoom on a 1280px screen.
- **Performance:** measure a production build with "Fast 4G" and 4x CPU slowdown. Dev server timings are not meaningful. INP needs real interactions or field data, so report it as not measured if you have neither.
- **Overflow by hand:** compare against `document.documentElement.clientWidth`, not `window.innerWidth`, which grows with the overflow on emulated phones and hides it. A parent with `overflow: hidden` can also clip content without any page scroll.
- **Emulation is not a phone.** It does not show the iOS keyboard, real safe-area insets, or Safari toolbar behavior, even with `--browser webkit`. List these under "Not verified".
- If you cannot run a browser, say so, and label every finding "from code review, not verified on a device".

### 3. Evaluate with the checklist
Rate each area Pass / Needs work / Fail / Not checked, and give each finding a severity of **Blocker** (task cannot be done), **Major** (task is slow, error-prone, or clipped), or **Minor**.

| Area | What to check | Mobile standard |
|---|---|---|
| Viewport meta | viewport meta or framework viewport setting present at the root; no `maximum-scale=1` or `user-scalable=no` | `width=device-width, initial-scale=1`; zoom allowed |
| Safe areas | Fixed bars on notched phones; bottom bars over the home indicator | Set `viewport-fit=cover` in the viewport meta (or the framework's viewport setting), otherwise `env(safe-area-inset-*)` is always 0; then pad fixed bars with it |
| Layout width | Fixed `w-[...]`, `min-w-*`, `w-screen`, long unbroken text | No horizontal scroll from 320px; `min-w-0` on flex children, `break-words` on user text |
| Height | `h-screen` / `100vh` | `dvh` or `svh` (`h-dvh`, `min-h-dvh`); avoid nested scroll containers that trap the page |
| Keyboard | Input hidden under the on-screen keyboard; sticky composer covers content | Keep the focused field visible (`scroll-margin`, `scrollIntoView`); for bottom composers consider `interactive-widget=resizes-content` in the viewport (Chromium only) and test iOS Safari separately |
| Navigation | Desktop sidebar or wide top nav with no mobile equivalent | Drawer or bottom nav; clear menu label; at most 5 primary items; current page is shown |
| Fixed bars | Navbar plus sub-nav plus bottom bar eat the screen | Chrome budget: content gets most of a 390x844 and 360x640 viewport; content is offset by bar height |
| Touch targets | Icons, close buttons, chips, checkboxes under 44x44 | 44x44 hit area for primary controls (WCAG 2.2 AA minimum is 24x24 with spacing exceptions); 8px or more between targets |
| Typography | Body under 16px; inputs under 16px; tiny muted text; lines over about 75 characters | Inputs at least 16px (stops iOS zoom on focus); body about 16px; line height about 1.5 |
| Zoom and reflow | Content clipped at 200% zoom or 320px | WCAG 1.4.10 Reflow and 1.4.4 Resize Text |
| Forms | Multi-column forms; missing `type`, `inputMode`, `autoComplete`; placeholder as label | One column; correct keyboard type; visible labels; errors next to the field; submit reachable |
| Tables and lists | Wide tables overflow | Scroll container with a visible cue and sticky first column, or a stacked card list |
| Dialogs and sheets | Taller than the viewport; close button off-screen; focus not managed | Bottom sheet or full screen; scrollable body; sticky actions; focus trapped and restored |
| Gestures | Horizontal carousels or swipe-to-delete fighting page scroll or the browser back-swipe; drag-only actions | Single-tap alternative for every gesture; `touch-action` set deliberately; no edge-swipe conflicts |
| Hover-only UI | Actions revealed on `:hover`; tooltip-only labels | Visible or tap-revealed controls; gate hover styles with `@media (hover: hover)` |
| Orientation | Layout breaks, or the keyboard fills the whole screen in landscape | Usable in landscape; do not lock orientation |
| Images and media | Fixed large sizes; no `sizes`; autoplay | Responsive images (`srcset`/`sizes` or the framework's image component); reserved aspect ratio; no autoplay with sound |
| Performance | Heavy libraries on first paint (charts, editors, PDF, mermaid); large client bundles | Lazy-load heavy widgets (dynamic import); targets on mid-range phones: LCP 2.5s or less, INP 200ms or less, CLS 0.1 or less |
| Feedback states | No loading, empty, or error state on slow networks | Skeletons matched to layout; clear errors with retry; no layout shift |
| Motion | Large animations, parallax | Respect `prefers-reduced-motion` |
| Accessibility | Unlabeled icon buttons; low contrast; invisible focus; focus hidden under sticky bars | `aria-label`; 4.5:1 text contrast; visible focus; `scroll-margin` for sticky offsets (WCAG 2.4.11) |
| Both themes | Dark or light theme breaks contrast or images | Check both on a phone |

### 4. Report (review mode)
Use this exact structure:

```
# Mobile responsiveness review: <page or flow>

## Summary
<2 to 3 sentences: overall readiness, the primary phone task, the biggest blocker>
Readiness: <Ready | Usable with issues | Not ready>

## How I tested
<devices/sizes, browser, throttling; or "code review only, not verified on a device">

## Scorecard
| Area | Rating | Notes |
(all areas from the checklist; mark "N/A" with a reason if not applicable)

## Findings
| # | Severity | Area | What the phone user experiences | Fix | File |
(order by severity, then user impact)

## Top 5 fixes
<ranked, each with effort S/M/L>

## Not verified
<iOS Safari, Android Chrome, real keyboard, real network, etc.>

## Next step
<ask which fixes to apply>
```

Readiness rule: any Blocker means "Not ready"; otherwise any Major means "Usable with issues".

### 5. Plan the fix (fix mode)
Unless the project says otherwise, write mobile-first CSS: the base styles are the phone layout and media queries add desktop. In Tailwind, base classes are the phone layout and `md:` and `lg:` add desktop (default breakpoints `sm` 640, `md` 768, `lg` 1024, `xl` 1280; check the project's own). In plain CSS, use `min-width` media queries.
- **Shell:** a persistent desktop sidebar becomes a drawer below `md`, inside the same component. Do not fork the page.
- **Content:** `grid-cols-1` by default, then `md:grid-cols-2`, `lg:grid-cols-3`. Padding `px-4 md:px-6 lg:px-8`, gaps `gap-3 md:gap-6`.
- **Show/hide:** prefer one responsive component over two copies. Use `hidden md:block` only for content that is truly not needed on mobile, and keep a path to it.
- Keep the desktop layout unchanged unless asked. Reuse the project's components and theme tokens; add mobile styles locally rather than editing tokens, unless the change is global.

### 6. Implement
- Add or fix the viewport setting at the root: the `<meta name="viewport">` tag with `width=device-width, initial-scale=1, viewport-fit=cover`, or the framework's equivalent (for example the `viewport` export in the Next.js App Router; confirm field names in that version's docs). Add `theme-color` for light and dark if the app has both. Never disable zoom.
- Use `dvh`/`svh`, safe-area padding, and `min-w-0` on flex children with long text.
- Replace wide tables with a scroll wrapper or a card list; turn dialogs into bottom sheets (for example a `Sheet` component, or a dialog styled as a sheet) on small screens.
- Raise small hit areas with padding or `size-11` around the icon, not by enlarging the icon itself.
- Keep the diff small and in the surrounding style.

### 7. Verify
- Run the project's own lint, type-check, and build commands (from its manifest scripts) if shared code changed.
- Run the script again with `--out /tmp/mobile-audit/after`, repeat the interactions, and confirm all Blockers and Majors are fixed.
- Compare the 1280px before and after screenshots to confirm desktop is unchanged.
- Report changes file by file, the breakpoints used, and what still needs a real-device check.

## Guardrails
- Do not remove features to make a page fit; move them behind a menu, drawer, or accordion.
- Do not hide important content on mobile without another path to it.
- Do not change backend logic, auth, or data shape for a layout fix.
- Do not disable pinch-zoom.
- Say what you did not test. A review that claims device coverage it did not have is worse than none.

## Related skills
- `mobile-redesign`: when patching is not enough and the phone layout should be rethought or rebuilt
- `screen-fix`: its mobile track holds the phone screen template and acceptance checklist in `screen-fix/references/template-mobile.md`. Use it to design the fixes; use this skill to find and verify the problems.
- `nextjs-development` and `react-native` for stack-specific fixes; `test-automation` for responsive regression tests (Playwright device emulation)
- `eu-compliance-review` for accessibility and consent banner behavior on phones

## References
- WCAG 2.2: 1.4.4 Resize Text, 1.4.10 Reflow, 2.4.11 Focus Not Obscured, 2.5.7 Dragging Movements, 2.5.8 Target Size (Minimum) (w3.org/TR/WCAG22)
- web.dev Core Web Vitals thresholds: LCP 2.5s, INP 200ms, CLS 0.1
- MDN and CSS specs: `dvh`/`svh` units, `env(safe-area-inset-*)` with `viewport-fit=cover`, the `interactive-widget` viewport key (Chromium support only)
- Apple HIG (44 pt targets); Material Design 3 (48 dp targets, 8 dp spacing)
