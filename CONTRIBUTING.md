# Contributing to Second Compass

Thank you for helping improve **Second Compass** for first-year engineering students!

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`.
3. Start the full-stack app (Express + Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```

---

## Required Checks Before Opening a PR

All pull requests must pass formatting, linting, typechecking, automated tests, and the production build:

```bash
npm run lint
npm test
npm run build
```

If Prettier formatting differs, run:

```bash
npx prettier --write "src/**/*.{ts,tsx}" "server/**/*.ts" "tests/**/*.{ts,tsx}"
```

---

## Non-Negotiable Project Standards

1. **Trust & Safety First**:
   - Keep `GEMINI_API_KEY` and any secrets strictly server-side (`server/*`). Never expose secrets in client code or logs.
   - Maintain distress/self-harm safeguards in Doubt Decoder and AI Career Agent routes (`server/safety.ts`) so crisis messages pause career advice and surface India helplines (**Tele-MANAS 14416**).
   - Wrap all client-supplied inputs in `<student_input>` delimiters and validate all `POST /api/*` request bodies in `server/validation.ts`.
   - Never leak raw server errors, stack traces, or student text in production responses or logs.

2. **Answer Quality**:
   - Do not invent facts, links, or fake courses. Validate recommended learning URLs through `sanitizeTrustedResourceUrl` (`server/normalizers.ts`).
   - Do not add a fallback to weaker AI models—keep retries within the configured deadline budget and surface friendly errors cleanly.

3. **Calm UX & Accessibility**:
   - Preserve the calm visual palette and WCAG 2.1 AA color contrast.
   - Label every interactive control, manage keyboard focus across stage transitions/modals, and respect `prefers-reduced-motion`.
   - Keep `tests/frontend.test.tsx` (`axe-core` audits) passing with zero violations.

4. **Tests**:
   - Add unit, server integration, or UI/accessibility tests in `tests/` whenever adding or modifying routes, validation, sanitization, or components.
