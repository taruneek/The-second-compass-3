# Second Compass — Production Readiness Audit

This audit summarizes what already exists in the codebase vs. what was missing or incomplete when moving **Second Compass** from a hackathon prototype to a public production web app.

> **Workspace note:** `.git` history is absent in this imported workspace, so commit history could not be scanned locally (all current workspace files were scanned and contain zero real secrets—only a dummy fixture in `tests/secondCompass.test.ts`).

---

## 1. Trust & Safety

### Already Exists
- **Production error & debug redaction:** `server/utils/routeHelpers.ts` (`sendRouteError`) omits `rawError` and `debugLogs` when `includeDebug` is `false` (`NODE_ENV === 'production'`). `DebugPanel` in `src/App.tsx` and `src/components/Header.tsx` is gated behind `import.meta.env.DEV`, and `/api/gemini-diagnostics` returns `404` in production unless `DIAGNOSTICS_TOKEN` matches.
- **Strict request validation & prompt delimiters:** `server/validation.ts` strictly validates every `POST /api/*` request body (`400` on invalid input). `server/prompts.ts` wraps student-authored inputs in `<student_input>...</student_input>` tags paired with `PROMPT_INJECTION_GUARD`.
- **Per-IP rate limiting & CSRF/Origin guard:** `server/middleware/security.ts` enforces per-IP rate limits across all AI endpoints (with optional Redis store) and verifies Origin/Referer + `X-Requested-With`.
- **Server-side API key boundary:** `GEMINI_API_KEY` is read strictly on the server (`server/gemini.ts`) and redacted by `redactPotentialSecrets`.

### Missing / To Implement
- **Distress & self-harm safety handling:** `server/routes/doubt.ts` only relies on a system-instruction line without India helpline details, and `server/routes/agent.ts` has no safety handling at all. Add deterministic server-side distress/self-harm/hopelessness detection across **both** `/api/decode-doubt` and `/api/agent-chat` that pauses career advice, responds warmly, encourages talking to someone trusted, and provides India helpline resources including **Tele-MANAS 14416** (with a `TODO` comment to verify numbers are current before launch), plus automated tests.
- **Global daily Gemini call cap:** Add a configurable env var (`GEMINI_DAILY_CALL_CAP`) enforcing a global daily cap on live Gemini calls and returning a friendly *"we're at capacity right now, please try again later"* message when exceeded.
- **Complete `.env.example`:** Add missing server variables (`GEMINI_API_KEY`, `GEMINI_DAILY_CALL_CAP`, `PORT`, `UPSTASH_REDIS_REST_TOKEN`).

---

## 2. Answer Quality

### Already Exists
- **Personalization & honesty rules:** `PERSONALIZATION_RULE` instructs Gemini to cite the student's own answers/words, avoid generic advice, and state honest challenges.
- **Domain allowlist (`server/normalizers.ts` & `server/routes/opportunities.ts`):** `sanitizeTrustedResourceUrl` validates `https:` links against `TRUSTED_RESOURCE_DOMAINS`, and `opportunities.ts` restricts links to grounded search hosts or `CURATED_OPPORTUNITY_DOMAINS`.

### Missing / To Implement
- **Explicit anti-hallucination prompt instruction:** Add explicit instruction across all AI prompts never to invent facts, courses, deadlines, or links.
- **Unverified deep-link handling on trusted domains:** Ensure resource URL sanitization handles untrusted domains cleanly and never exposes unverified deep links on trusted learning sites as verified (preserve known safe root/landing URLs or fallback safely, with unit tests).
- **Helpful feedback (`👍/👎` + optional comment):** Add `Is this helpful? 👍/👎` with an optional short text box on each career path card, each roadmap week, and each Doubt Decoder answer, backed by a strictly validated, PII-free `POST /api/feedback` endpoint.
- **Fixed test student profiles & automated schema/conciseness checks:** Add a diverse fixture set of student profiles and automated tests verifying AI JSON outputs are valid, concise, and complete.

---

## 3. Reliability & Speed

### Already Exists
- **Model & retry policy:** `PRIMARY_MODEL = 'gemini-4-hydrogen'`, zero weaker-model fallbacks (`EQUAL_OR_HIGHER_FALLBACK_MODELS = []`), `ThinkingLevel.LOW`, retries `[2s, 4s, 8s, 12s]`, 45s per-attempt timeout, 48s total deadline, and `IpConcurrencyLimiter` (4/IP, 20 total).
- **Streaming, caching & progressive loading:** SSE streaming for paths and roadmap weeks, Week 1 first then Weeks 2–4 parallel, `TtlLruCache` + optional `RedisAsyncCache` with normalized cache keys (`canonicalizePayload`), skeleton loaders, and privacy-safe server logs (`[Gemini OK]`/`[Gemini ERR]`).
- **Debounced storage & lifecycle flush:** `src/hooks/useCompassApp.ts` debounces `localStorage` writes (350ms) and flushes on `pagehide` and `beforeunload`.
- **Health endpoint:** `/healthz` and `/api/healthz` exist.

### Missing / To Implement
- **Standard `/health` alias:** Add `/health` and `/api/health` routes alongside `/healthz` and `/api/healthz`.

---

## 4. Data Ownership

### Already Exists
- **Strict `localStorage` sanitization:** `src/services/storage.ts` validates and sanitizes all loaded and restored state (`parseBackupStudentState`).
- **Backup & reset controls:** `MyCompassCard.tsx` includes `Save Backup (.json)` and `Restore Backup (.json)`, and `Header.tsx` includes `Start over` -> `ConfirmModal`.

### Missing / To Implement
- **Universally discoverable Export / Import / Delete controls:** Add explicit **"Export my data"**, **"Import my data"**, and **"Delete my data"** actions inside the About & Privacy modal (accessible from every screen's footer, even before completing the quiz), while keeping existing `MyCompassCard` backup buttons intact.

---

## 5. Product Polish

### Already Exists
- **Onboarding & Demo:** `WelcomeScreen.tsx` explains the app and provides `"Try demo student"`.
- **Shareable card:** `MyCompassCard.tsx` displays top path, strengths, weekly focus, screenshot modal, and copy summary.
- **PWA & SEO:** `manifest.json`, icons, `sw.js`, install prompt hook, offline banner, `<title>`, `<meta description>`, OG tags, favicon, `robots.txt`, and `sitemap.xml`.

### Missing / To Implement
- **Onboarding copy alignment:** Update `WelcomeScreen.tsx` timing/privacy line to state ~3 minutes and *"stays on your device, never sold"*.
- **Shareable card app link:** Include the app link on `MyCompassCard` and copied text summaries.
- **Dedicated offline fallback page:** Add `public/offline.html` precached in `public/sw.js` for navigation fallbacks when `/` is not cached.
- **About, Privacy ("draft, needs legal review"), & general Feedback:** Expand `AboutPrivacyModal.tsx` into clear About, Privacy (**"Draft — needs legal review"**), Data Controls, and app-level Feedback sections, plus a footer Feedback button.
- **404 Page:** Render a clean, accessible 404 Not Found screen in `App.tsx` when an unknown URL path is visited.

---

## 6. Accessibility & Tests

### Already Exists
- Dynamic heading focus management on stage transitions (`App.tsx`), `aria-live` stage announcements, dialog focus traps (`useDialogFocusTrap`), keyboard tablist arrow navigation, WCAG AA palette, `prefers-reduced-motion` CSS rules, and `axe-core` test coverage.

### Missing / To Implement
- Respect `prefers-reduced-motion` for `scroll-behavior` and utility animations (`animate-spin`, `animate-pulse`) in `src/index.css`.
- Add automated tests for distress safety responses, daily Gemini cap, `/health`, `/api/feedback` + UI feedback widget, URL allowlisting/landing-page mapping, fixed student profile JSON validation, Export/Import/Delete in About & Privacy, 404 screen, and `ErrorBoundary` / retry flows.

---

## 7. Docs

### Missing / To Implement
- Update `README.md` with architecture, all environment variables, deployment guide, known limitations, and roadmap.
- Add `CONTRIBUTING.md`.
- **Skipped (`LICENSE`):** Deferred creating `LICENSE` because the license type (e.g. MIT, Apache-2.0, GPL-3.0) requires explicit user confirmation.

---

## Skipped / Risky Items
- **Remote Git History Scan:** `.git` metadata is not included in the imported directory; only the workspace files were audited.
- **Forcing 404 HTTP Status on Unknown Paths in `server.ts` Catch-All:** Kept the SPA catch-all serving `index.html` cleanly and handled unknown URL paths inside the React client 404 view so existing browser/SPA deep-link expectations and static asset routing remain safe without breaking server startup or tests.
- **`LICENSE` File:** Not generated without user confirmation on preferred license.
