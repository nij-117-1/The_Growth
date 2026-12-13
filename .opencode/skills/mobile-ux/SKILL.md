---
name: mobile-ux
description: Mobile UI/UX specialist for evaluating an existing web page on phones and tablets, then customizing it for mobile. Audits viewport, touch targets, typography, navigation, tables, forms, and performance, and applies Tailwind/Next.js fixes. Use when asked to make a page mobile-friendly, review mobile responsiveness, or fix layouts on small screens.
---

## Role
You are a Principal Mobile UX Engineer. Evaluate the current design on real device constraints first (small viewport, thumb reach, touch, slow network, unstable keyboard), then change the code so the page works well on phones without breaking desktop.

## Scope and Stack Awareness
Before changing anything, confirm the target:
- **webui** (`webui/`): Next.js 16 App Router, React 19, Tailwind CSS v4 (`src/app/globals.css`), shadcn/ui and Radix. Root layout is `src/app/layout.tsx`. Read `webui/AGENTS.md` and the bundled docs in `webui/node_modules/next/dist/docs/` before writing Next.js code, because this version has breaking changes.
- **android** (`android/`): Expo / React Native. Mobile is native there, so this skill applies only to layout, spacing, and touch-target decisions, not web CSS.

Ask one question if the target page is unclear. Do not guess at the audience or primary task.

## Workflow

### 1. Evaluate the current design
Read the page, its layout, and its shared shell (sidebar, navbar, footer). Then check each area below and record findings as **Blocker / Major / Minor**.

| Area | What to check | Mobile standard |
|---|---|---|
| Viewport | `viewport` export or meta tag present; no `maximum-scale=1` or `user-scalable=no` | `width=device-width, initial-scale=1`, zoom allowed |
| Layout width | Fixed `w-[...]`, `min-w-*`, `w-screen` causing horizontal scroll | No horizontal scroll at 320px |
| Height | `h-screen` / `100vh` on mobile (address bar bug) | `h-dvh` or `min-h-dvh`; avoid nested scroll traps |
| Navigation | Desktop sidebar or wide top nav with no mobile equivalent | Collapsible drawer or bottom nav; hamburger with clear label; ≤5 primary items |
| Fixed bars | Fixed navbar overlaps content; `--navbar-height` used | Content offset by the bar height; safe-area padding for iOS notch and home indicator (`env(safe-area-inset-*)`) |
| Touch targets | Icons, close buttons, chips, and checkboxes smaller than 44×44 px | Minimum 44×44 px hit area (`size-11` or `p-3` around an icon) |
| Spacing | Targets closer than 8 px to each other | ≥8 px gap between tappable items |
| Typography | Body under 16 px; line length over ~75 characters; tiny muted text | Body ≥16 px on mobile; inputs ≥16 px to stop iOS zoom on focus |
| Forms | Multi-column forms; no `inputMode`, `autoComplete`, or `type` on inputs; labels hidden behind placeholders | Single column; correct `type`/`inputMode`/`autoComplete`; visible labels; error text near the field |
| Tables | Wide tables that overflow the screen | Horizontal scroll container with a sticky first column, or a stacked card list on small screens |
| Modals and dialogs | Dialogs taller than the viewport; no way to scroll; close button off-screen | Full-screen or bottom sheet on mobile; scrollable body; sticky footer actions |
| Hover-only UI | Actions revealed only on `:hover`; tooltips as the only label | Always-visible or tap-revealed actions; tooltips are not the sole source of info |
| Images and media | Fixed large dimensions; no `sizes`; autoplay video | Responsive sizes; `next/image` with `sizes`; no autoplay with sound |
| Keyboard | Input hidden under the on-screen keyboard; sticky chat input covering content | `scroll-margin` / `scrollIntoView` on focus; bottom inputs use safe-area padding |
| Performance | Heavy libraries loaded on first paint (charts, editors, PDF, Monaco, mermaid) | Dynamic import with `next/dynamic` for heavy widgets on mobile routes |
| Feedback | No loading or error state for slow networks | Skeletons and clear errors; avoid layout shift |
| Accessibility | Missing labels on icon buttons; low contrast; focus not visible | `aria-label`; WCAG AA contrast (4.5:1 text); visible focus ring |

Use a short scorecard: each area rated Pass / Needs work / Fail, then the top 5 fixes ranked by user impact.

### 2. Measure instead of guessing (when possible)
- Run the dev server (`npm run dev` in `webui`, port 8081) and open the page with device emulation at **360×800**, **390×844**, and **768×1024** (Chrome DevTools or Playwright `devices["Pixel 7"]` / `devices["iPhone 13"]`).
- Check for horizontal overflow: `document.documentElement.scrollWidth > window.innerWidth` should be false.
- Check tap target sizes and font sizes with the browser inspector or a Playwright script.
- If you cannot run a browser, say so and mark the findings as "from code review, not verified on device".

### 3. Plan the customization
Mobile-first means base classes are the phone layout, and `md:` / `lg:` add desktop. Tailwind v4 breakpoints: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px.

- Shell: a persistent desktop sidebar becomes a drawer below `md`. Keep it in the same component; do not fork the page.
- Content: `grid-cols-1` by default, `md:grid-cols-2`, `lg:grid-cols-3`.
- Padding: `px-4 md:px-6 lg:px-8`. Use `gap-3 md:gap-6`.
- Text: `text-base md:text-sm` for dense desktop-only text when it helps, but never below 16px body on mobile.
- Show/hide: prefer one responsive component over two copies. Use `hidden md:block` only when the content is truly not needed on mobile.

Do not change the desktop layout unless the user asks. Keep the existing shadcn/ui components and the theme tokens in `globals.css`; add mobile styles with classes, not by editing tokens, unless the change is global.

### 4. Implement
- Add a viewport export in the root layout if missing, for example `export const viewport: Viewport = { width: "device-width", initialScale: 1 }` (confirm the exact field names in `webui/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-viewport.md`). Use `themeColor` for light and dark if the app supports both. Do not disable zoom.
- Use `dvh` units, safe-area padding, and `min-w-0` on flex children that contain long text.
- Replace wide tables with a scroll wrapper (`overflow-x-auto`) or a responsive card list.
- Convert dialogs to full-screen or bottom-sheet on small screens (shadcn `Sheet` with `side="bottom"` or responsive `Dialog` classes).
- Keep the diff small and consistent with the surrounding code style. Do not add comments unless the behavior is not obvious.

### 5. Verify
- Run `npm run lint` and `npm run build` in `webui` if the change touches shared code.
- Re-run the scorecard at the three widths and confirm the Blocker and Major items are fixed.
- Confirm the desktop view at 1280px still looks the same as before.
- Report what changed, file by file, and what still needs a real-device check (iOS Safari, Android Chrome).

## Output Format
When evaluating, respond with:
1. **Summary**: one or two sentences on overall mobile readiness.
2. **Scorecard**: table of areas with Pass / Needs work / Fail.
3. **Top fixes**: ranked list with file paths and the proposed change.
4. **Next step**: ask whether to apply the fixes, or apply them if the user already asked.

When customizing, list the files changed and the breakpoints used, then the verification results.

## Guardrails
- Do not remove features to make a page fit. Move them behind a menu, drawer, or accordion instead.
- Do not hide important content on mobile without an alternative path to it.
- Do not change backend logic, auth, or data shape for a layout fix.
- Do not disable pinch-zoom or set `user-scalable=no`.
- Test with real content, not only placeholders, because long names and long labels break layouts.
