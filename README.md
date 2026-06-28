English | [简体中文](./README.zh-CN.md)

<div align="center">

<img src="public/logo.png" width="72" alt="LookJob logo" />

# LookJob

AI-powered job hunting assistant for developers and technical job seekers.

</div>

---

### What is LookJob?

**LookJob** is a full-stack, AI-powered job hunting assistant.

The hardest part of job hunting isn't clicking "Apply" — it's reading dozens of JDs, deciding if a role fits, and researching each company from scratch. LookJob automates that prep work:

1. **Set up your profile once** (upload a PDF resume for AI extraction)
2. **Discover jobs with intelligent scoring** (0–100 with match reasoning and skill gaps)
3. **Research companies in one click** (browse public pages → structured dossier)
4. **Track everything on a dashboard** (searches, matches, research, applications)

> You decide which roles to pursue. The agent handles the homework.

### Screenshots

<p align="center">
  <img src="docs/screenshots/homepage.png" alt="LookJob homepage" width="820" />
  <br><em>Homepage — product intro and dashboard preview</em>
</p>

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/find-jobs.png" alt="Find Jobs page" width="100%" />
      <br><em>Find Jobs — multi-source search, match scores, filters</em>
    </td>
    <td width="50%">
      <img src="docs/screenshots/job-details.png" alt="Job details page" width="100%" />
      <br><em>Job details — AI match reasoning, company research, tailored resume</em>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/dashboard.png" alt="Dashboard" width="100%" />
      <br><em>Dashboard — stats, recent activity, trend charts</em>
    </td>
    <td width="50%">
      <img src="docs/screenshots/profile.png" alt="Profile page" width="100%" />
      <br><em>Profile — completion tracking, resume upload/extract/generate</em>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/login.png" alt="Login page" width="480" />
  <br><em>Login — Google / GitHub OAuth</em>
</p>

### Core Features

| Feature | Description |
|---------|-------------|
| **Smart job discovery** | Aggregates Adzuna, RemoteOK, and more; LLM scores each listing 0–100 against your real profile |
| **Company research agent** | Browserbase + Stagehand browses company sites → structured dossier (overview, tech stack, culture, interview prep) |
| **Resume management** | Upload PDF for AI extraction; generate a clean PDF from profile; tailor per job |
| **Apply with LookJob** | Downloads tailored resume and opens the external apply page (you complete the final submission) |
| **Full dashboard** | Total jobs, avg. match rate, companies researched, jobs this week; activity feed and charts |
| **Server-side filters** | Keyword search, high/low match filter, sort by score or date, 20 per page |
| **Optional BYOK** | Configure your own LLM in Settings (defaults to project free tier — zero setup) |

### Typical Flow

```
Sign in → Complete profile / upload resume → Search on Find Jobs
    → Review match scores → Research company → Tailor resume → Track on dashboard
```

### Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Backend & data**: InsForge (auth, database, storage)
- **AI**: Vercel AI SDK + Groq (default `openai/gpt-oss-20b`, strict JSON Schema)
- **Job data**: Adzuna, RemoteOK, and other public APIs
- **Browser research**: Browserbase + Stagehand
- **Charts**: Recharts · **Styling**: Tailwind CSS v4 (design tokens)
- **Analytics** (optional): PostHog

### Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Fill in INSFORGE, LLM, ADZUNA, BROWSERBASE, etc. (see .env.example)

# 3. Start dev server
npm run dev
# Open http://localhost:3000

# 4. Verify core capabilities
npm run verify:ai
npm run build
```

### Scripts

```bash
npm run dev              # Dev server
npm run build            # Production build
npm run start            # Start production build
npm run lint             # ESLint
npm run verify:ai        # End-to-end AI + resume + storage check
npm run verify:llm       # LLM connectivity only
npm run complete:profile # Dev helper: fill test profile
```

### Project Structure

```
app/           # Pages and API routes
agent/         # Business agents (discovery, matching, research)
components/    # UI components
lib/           # Shared logic
context/       # Project specs and design docs (read before contributing)
docs/          # Docs and README screenshots
```

### Deployment

Deploy on [Vercel](https://vercel.com). Set all env vars and confirm `npm run build` passes locally first.

### Status

Core features (01–17) are complete. Current phase: **Phase 6 — Production Readiness & Project Polish**.

---

### Contributing & Feedback

We'd love for you to:

- Open an **Issue** — report bugs, suggest features, share your experience
- Send a **Pull Request** — fix bugs, improve docs, polish UI/UX
- **Start a discussion** — product direction, AI matching strategy, deployment tips — all welcome

There are no "dumb questions" and no improvement too small. Every suggestion might save the next job seeker a headache.

Please read the docs in `context/` (design tokens, UI rules, code standards) before contributing to keep things consistent.
