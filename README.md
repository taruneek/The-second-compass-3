# Second Compass

**An AI career companion for first-year engineering students who feel unsure about their career direction.**

---

## The Problem

First-year engineering students rarely lack ambition—they lack clarity. Many picked a branch based on rank or family advice, dislike rote exam theory, and immediately get hit with conflicting advice (*"grind DSA"*, *"learn AI"*, *"give up art"*). Existing job portals and static course lists don't help a confused 18-year-old figure out what actually fits how they think and create.

## The Solution

**Second Compass** replaces generic career checklists with a calm, step-by-step companion powered by Gemini:

1. **Discover (8-question check-in)**: One short question per screen mixing tappable options with free-text notes (branch, semester, free time, creative interests, existing skills, study dislikes, weekly hours, and imagined work).
2. **Doubt Decoder (`Ask` tab)**: For students who can't even put their worry into words—tap feeling cards or type messy thoughts to get *What you're really asking*, *Honest answer*, *Try this today*, and follow-up prompts.
3. **Suggest (3 tailored career paths)**: Streams 3 personalized paths (including creative-tech directions like Design Engineering, Indie Game Dev, and Creative Coding) with *"Why this fits you"* tied directly to the student's answers and *"What's hard about this path"*.
4. **4-Week Starter Roadmap**: Generates Week 1 immediately and builds Weeks 2–4 in parallel, each with 3 focused skills, free resources, 1 mini-project, and a *"Put this on GitHub"* tip.
5. **AI Career Agent**: Tracks weekly checklist tasks, adapts next week based on what was done vs. skipped (plus past doubts), answers questions with full context, includes an **Honest mode** toggle for frank feedback, and provides a shareable **My Compass** summary card.

---

## CareerOS Blocks Covered

Out of the 8 CareerOS building blocks:

- **Block 1 — Discover**: 8-step interactive interest/strengths check-in + Doubt Decoder.
- **Block 2 — Roadmap**: Progressive 4-week milestone plan calibrated to weekly hours.
- **Block 3 — Learn & Upskill**: 3 targeted skills per week paired with free online resources.
- **Block 4 — Build & Showcase**: Scoped weekly mini-projects with concrete GitHub repo & README tips.
- **Block 8 — Your AI Career Agent**: Persistent memory, task checklist, end-of-week plan adaptation with reasoning, and contextual chat.

---

## How the AI Agent Remembers & Adapts

- **Browser persistence (`localStorage`)**: Saves the student's 8 answers, cached career paths, per-path 4-week roadmaps, task completion ticks, past doubts, adaptation history, and chat messages locally on the device.
- **End-of-week adaptation**: When the student clicks *Finish Week & adapt next week*, the agent reads completed tasks, skipped tasks, quiz answers, and past doubts from Doubt Decoder, adjusts the next week's workload/bridge steps accordingly, and explains **why** it changed the plan.

---

## How Gemini Is Used

- All Gemini calls run **server-side** through Express routes (`/api/*`) using `@google/genai` (`gemini-4-hydrogen`) with `GEMINI_API_KEY` read strictly from server environment variables.
- **Low-latency reasoning & structured JSON**: Uses `ThinkingLevel.LOW` and strict `responseSchema` definitions (`Type`) so outputs are concise, structured, and fast.
- **Streaming & parallelism**:
  - `POST /api/suggest-paths-stream` streams career path cards via Server-Sent Events (SSE) as each object finishes generating.
  - `POST /api/generate-roadmap-week` generates Week 1 first and dispatches Weeks 2–4 in parallel with `Promise.all`.
- **Resilient retries**: Automatically retries transient `503` / overload errors up to 4 times with exponential backoff and jitter (`2s → 4s → 8s → 12s`) without downgrading to a weaker model, falling back cleanly to a labelled sample result if live Gemini remains unavailable.

---

## Setup & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set your Gemini API key in `.env` (see `.env.example`):
   ```bash
   GEMINI_API_KEY="your_api_key_here"
   ```
3. Start the full-stack development server (port 3000):
   ```bash
   npm run dev
   ```
4. For production build and start:
   ```bash
   npm run build
   npm start
   ```

---

## How to Run Tests

Automated unit tests cover safe JSON parsing, incremental streaming JSON extraction, input sanitization, `localStorage` persistence & stage recovery, task completion & weekly adaptation logic, and `503` exponential-backoff retry behavior:

```bash
npm test
```

You can also run TypeScript type-checking and Vite build verification:

```bash
npm run lint
npm run build
```

---

## Future Scope

- Optional college-club & beginner hackathon radar matched to the student's 4-week project stack.
- GitHub OAuth check-in to auto-verify pushed weekly mini-project repositories.
- Exportable Markdown/PDF study log for end-of-semester reflection.
