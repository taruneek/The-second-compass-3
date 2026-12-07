# Second Compass

**An AI career companion for first-year engineering students in India who feel unsure about their direction.**

Second Compass replaces noisy peer pressure (*"grind DSA"*, *"chase AI hype"*, *"drop creative hobbies"*) with a calm, practical companion. Students answer 8 plain questions, test real careers in 15 minutes, explore a 4-week starter roadmap, and talk through doubts without judgment.

---

## Who It Is For

- First-year engineering students across CSE, IT, ECE, EEE, Mechanical, Civil, and allied branches who feel unsure whether their branch fits how they think and create.
- Students switching from rote school exams into self-directed college learning who need one small, honest next step instead of overwhelming 200-video playlists.

---

## Key Features

- **8-Question Check-In (`Discover`)**: Combines tappable chips and own-words notes (branch, semester, hobbies, creative interests, skills, study dislikes, weekly hours, imagined work). Takes about 3 minutes; includes a **Demo Student** mode.
- **3 Personalized Paths (`Suggest`)**: Streams 3 creative-tech and engineering directions tailored to the student's actual words, with *"Why this fits you"*, *"Skills it needs"*, and *"What's hard about this path"*.
- **Explore & Try It (15 min)**: Curated career deep-dives plus 15-minute hands-on micro-tasks with AI feedback.
- **4-Week Starter Roadmap**: Generates Week 1 via SSE and builds Weeks 2–4 progressively, pairing each skill with allowlisted free learning resources, a mini-project, and a GitHub README tip.
- **AI Career Agent & Honest Mode**: Weekly checklist, end-of-week plan adaptation based on completed vs. skipped tasks, `.ics` weekly schedule export, and contextual chat.
- **Doubt Decoder & Safety Support**: Untangles messy worries (*What you're really asking*, *Honest answer*, *Try this today*). Automatically pauses career advice and surfaces India helpline numbers (**Tele-MANAS `14416`**, **Kiran `1800-599-0019`**) if a message indicates serious distress or self-harm.
- **Hackathons & Internships Radar**: Uses Google Search grounding to find current first-year-friendly opportunities with verified links and bookmark tracking.
- **Data Ownership & Offline PWA**: Progress saves locally in `localStorage` with **Export my data** (JSON + Markdown study log), **Import my data**, **Delete my data**, an installable PWA manifest, and an offline fallback page.

---

## Architecture

```text
├── server.ts                  # HTTP entrypoint (Express + Vite dev middleware / dist static serving)
├── server/
│   ├── app.ts                 # Helmet CSP, compression, CORS/Origin+CSRF guard, /health, /api routes
│   ├── cache.ts               # TtlLruCache + optional Redis-backed cache & rate-limit stores
│   ├── concurrency.ts         # Per-IP and global concurrency semaphores
│   ├── dailyQuota.ts          # Configurable UTC daily cap on total Gemini API calls
│   ├── gemini.ts              # @google/genai client (gemini-4-hydrogen), backoff retries, deadline budget
│   ├── geminiErrors.ts        # API key redaction & user-safe error mapping
│   ├── normalizers.ts         # Structured output clamping & trusted-domain URL allowlist
│   ├── prompts.ts             # Prompt templates with <student_input> delimiters & honesty rules
│   ├── safety.ts              # Distress detection & India helpline responses
│   ├── validation.ts          # Strict schemas for all POST /api/* endpoints
│   ├── routes/                # Express routers (/suggest-paths*, /roadmap*, /agent*, /decode-doubt, /explore*, /try-it*, /find-opportunities, /feedback)
│   └── services/              # Career paths, roadmap, and agent context helpers
├── src/
│   ├── App.tsx                # Stage router, 404 route handling, focus management, modals
│   ├── components/            # Accessible React 19 UI components + Tailwind CSS v4
│   ├── hooks/                 # Custom state/action hooks (debounced localStorage + pagehide flush)
│   ├── services/              # Typed fetch/SSE clients & strict storage sanitization
│   └── utils/                 # Roadmap helpers, skill-gap derivation, ICS/Markdown builders, PWA hook
├── public/                    # PWA manifest, icons, service worker (sw.js), offline.html, robots.txt, sitemap.xml
└── tests/                     # Node test runner suite (unit, HTTP server integration, jsdom + axe-core UI)
```

---

## Environment Variables

Copy `.env.example` to `.env` before running locally or deploying:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for live AI) | — | Server-side Gemini API key. Never exposed to the browser. |
| `GEMINI_DAILY_CALL_CAP` | No | `1000` | Daily UTC cap on total live Gemini calls across all users (`unlimited` disables). Returns a friendly capacity message when reached. |
| `PORT` | No | `3000` | HTTP server listening port. |
| `ALLOWED_ORIGINS` | Recommended in prod | `""` | Comma-separated allowed origins or hostnames for `POST /api/*` origin verification. |
| `ALLOWED_ORIGIN_HOSTS` | No | `""` | Additional trusted hostnames for deployment proxies. |
| `DIAGNOSTICS_TOKEN` | Recommended in prod | `""` | Secret header (`x-diagnostics-token`) required to inspect `/api/gemini-diagnostics` in production. |
| `REDIS_URL` | No | `""` | Redis or Upstash REST URL for shared multi-instance rate limiting & response caching. |
| `UPSTASH_REDIS_REST_TOKEN` | If using Upstash REST | `""` | Bearer token for Upstash REST Redis URLs. |

---

## Setup, Test & Deployment

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure `.env`**
   ```bash
   cp .env.example .env
   # Set GEMINI_API_KEY in .env
   ```
3. **Run development server** (port `3000`)
   ```bash
   npm run dev
   ```
4. **Lint, typecheck & format check**
   ```bash
   npm run lint
   ```
5. **Run automated test suite** (unit, server integration, and React + `axe-core` accessibility tests)
   ```bash
   npm test
   ```
6. **Build and run in production**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```
   Health checks are served at `GET /health` and `GET /api/health` (plus `/healthz` aliases).

---

## Known Limitations

- **Browser-local persistence**: Until user accounts are introduced, progress lives in `localStorage`. Students switching phones should use **Export my data** / **Import my data** in **About & Privacy** or **My Compass**.
- **In-memory feedback log**: `POST /api/feedback` records ratings and optional anonymous notes in bounded memory and metadata logs; wire an external store before running multi-replica analytics.
- **Estimates & external portals**: Salary bands, study durations, and hackathon/internship dates are AI-assisted estimates—always check official portals before applying.
- **Automated crisis detection**: Pattern-based screening covers clear distress phrases in English and pauses career advice to show India helplines, but cannot detect every nuanced phrasing or replace human/professional support.
- **Privacy notice**: Currently marked **Draft — needs legal review** in the UI until formally reviewed before public launch.

---

## Roadmap

- Verify India helpline numbers and update canonical domain/sitemap URLs ahead of public launch.
- Persist anonymous helpfulness feedback to durable storage for aggregate quality review.
- Add optional end-of-semester portfolio export bundle (Markdown + project checklist links).
- Optional student accounts / encrypted cross-device sync if requested by users.

---

## Contributing & License

- See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for guidelines on running checks, adding tests, and preserving safety/accessibility invariants.
- **License**: Pending maintainer decision (`LICENSE` file to be added once chosen).
