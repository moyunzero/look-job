# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** 6 — Production Readiness & Project Polish (review fixes shipped)
**Last completed:** Code review remediation — ESLint clean, MATCH_THRESHOLD, API `{ success }` contract, URL job import, Resume Tailoring chart, docs sync
**Next:** Deploy

---

## Progress

### Phase 1 — Foundation

- [x] 01 Homepage
- [x] 02 Auth
- [x] 03 PostHog Initialization
- [x] 04 Database Schema

### Phase 2 — Profile Page

- [x] 05 Profile Page — Full UI
- [x] 06 Profile Save Logic
- [x] 07 AI Profile Extraction from Resume
- [x] 08 Resume PDF Generation from Profile

### Phase 3 — Find Jobs Page

- [x] 09 Find Jobs Page — Full UI
- [x] 10 Adzuna Job Discovery
- [x] 11 Filter + Sort + Pagination (server-side, 20/page)

### Phase 4 — Job Details Page

- [x] 12 Job Details Page — Full UI (real DB data + match sections; company research empty state only)
- [x] 13 Company Research Agent (Browserbase + Stagehand single session, homepage + ≤3 subpages, LLM synthesis via lib/llm, saved to company_research; job details now renders full 9-field dossier + re-research)

### Phase 5 — Dashboard

- [x] 14 Dashboard Page — Full UI
- [x] 15 Stats Bar — Real Data (with week-over-week trends)
- [x] 16 Recent Activity — Real Data (deep links for research items)
- [x] 17 Analytics Charts — DB-backed (reliable, no PostHog dependency) + empty states + further polish

### Phase 6 — Production Readiness & Project Polish (当前阶段)

- [x] 全量验证脚本通过（verify:ai 包含 LLM / 简历提取 / 存储端到端）
- [x] 生产构建 + TypeScript 零错误
- [x] 修复文档审计遗留的小一致性问题
- [x] 重写根 README.md（平实语言 + 完整上手指南）
- [x] 自定义 Not Found 页面（匹配设计系统 + Logo header + CTAs）
- [x] Root Error Boundary（app/error.tsx，绝不暴露原始错误）
- [x] 关键页面 Loading 骨架（dashboard / find-jobs / profile，减少布局偏移）
- [x] 更新 ui-registry.md 记录新错误/加载状态模式
- Phase 6 收尾完成：核心应用现具备良好生产就绪体验（错误处理、空状态、加载、文档）

---

## Decisions Made During Build

- Homepage marketing CTAs use `bg-overlay-dark` (dark buttons per landing design) instead of `bg-accent` (app interior primary).
- Hero and bottom CTA gradients defined as `--background-image-hero-gradient` in globals.css.
- Auth redirect logic deferred — all CTAs link to `/login` until Feature 02 Auth is built. _(Superseded: Auth complete — homepage redirects logged-in users to `/dashboard`.)_
- InsForge SDK is `@insforge/sdk` with SSR helpers from `@insforge/sdk/ssr` (not `@insforge/ssr` npm package).
- OAuth uses server-side flow: `actions/auth.ts` → `/api/auth/callback` with httpOnly refresh cookie.
- `proxy.ts` guards protected routes (migrated from deprecated `middleware.ts` per Next.js 16).
- PostHog skips init when `NEXT_PUBLIC_POSTHOG_KEY` / `HOST` are unset; no-op until env is configured.
- DB schema in `migrations/20260627083202_jobpilot-schema.sql` — profiles, agent_runs, jobs, agent_logs + RLS; `jobs.researched_at` in `20260628020000_add_jobs_researched_at.sql`; `tailored_resume_at` / `applied_at` in `20260628100000_add_jobs_tailored_applied.sql`. Storage bucket `resumes` (private), path `{user_id}/resume.pdf` and `{user_id}/tailored/{job_id}.pdf`.
- Profile save: `actions/profile.ts` (`saveProfile`, `uploadResume`); completion computed in `lib/profile.ts`; data loaded via `lib/profile-server.ts`.
- InsForge storage `.upload(path, file)` accepts 2 args only (File/Blob); PUT overwrites existing object at path.
- First-time `is_complete` triggers server-side PostHog `profile_completed` event.
- Resume extraction: `POST /api/resume/extract` — pdf-parse + AI SDK `generateObject` via `lib/llm.ts`; default `openai/gpt-oss-20b:free`.
- LLM architecture: Vercel AI SDK; default Groq `openai/gpt-oss-20b` + fallback `openai/gpt-oss-120b` (strict JSON Schema).
- Acceptance: `npm run verify:ai` — LLM smoke, text extract, storage PDF path.
- `generateObject` may fail on free models → `generateText` JSON fallback; array responses merged in `normalizeParsedJson`.
- `pdf-parse` import via `pdf-parse/lib/pdf-parse.js` (avoids CLI debug self-test outside Next); pinned v1.1.1; `serverExternalPackages` in `next.config.ts`.
- Resume generation: `POST /api/resume/generate` → storage + `GET /api/resume/download`; PDF layout uses Modern two-column template in `lib/resume-pdf-document.tsx` (sidebar: contact/skills/education; main: summary/experience).
- Resume tailoring: `POST /api/resume/tailor` → `resumes/{user_id}/tailored/{job_id}.pdf`
- One-click apply: `POST /api/jobs/apply` — tailor if needed, download PDF, open external URL, `jobs.applied_at`
- Find Jobs UI: mock data in `lib/mock-jobs.ts`; list loads from DB via `lib/jobs-server.ts`.
- Job discovery: `POST /api/agent/find` → `agent/adzuna.ts` + `lib/adzuna.ts` + `agent/matcher.ts`; supports **up to 100 jobs** (Adzuna multi-page, 50/page) using **chunked LLM scoring** (8 jobs/call + 400ms delay). On rate limit: fallback neutral scores (40) are assigned so search succeeds with partial AI quality; run completes instead of failing.
- Feature 11: Filter + Sort + Pagination moved to server (`getJobsForUser` with options + InsForge query: ilike/or, gte/lt, order, range + count). Pagination=20. UI controls in FindJobsPageClient now drive URL params (`?q=..&filter=high&sort=match&page=2`); server page parses searchParams. After search, list view resets to page 1. Client no longer does in-memory filtering.
- Feature 12: `/find-jobs/[id]` now loads real job row (user-scoped), renders header with score + actions, info cards, AI match reasoning, matched/missing skill badges, description, empty-state Company Research card, and Apply button. Reuses AppNavbar, MatchScoreBar, JobSourceBadge. Research button disabled (Feature 13).
- Feature 13: Full agent implemented. `agent/research.ts` + `POST /api/agent/research`. Derives clean homepage from Adzuna redirect, single Browserbase session, Stagehand extract (homepage schema + up to 3 prioritized subpages), graceful bail if no content, LLM synthesis (0.4 temp) via existing `lib/llm.ts` + companyResearchSchema, always produces 9-field dossier (with fallbacks), saves to `jobs.company_research`, logs + PostHog `company_researched`. UI: new `CompanyResearch` client island handles POST + refresh; renders structured sections when present. Packages @browserbasehq/sdk + stagehand added.
- Dashboard (14-17) perfected: Charts use DB data (`found_at`, `match_score`, `researched_at`) instead of fragile PostHog query API. Added "Done" badge + re-research, activity links, quick actions, "Based on your activity" label, per-chart empty states. Always works even if PostHog is not configured.
- Dashboard extra polish pass: week-over-week delta trends on "Jobs This Week", "X strong matches (≥70%)" insight (links to /find-jobs?filter=high), prominent first-time empty state with big CTA, Suspense + skeleton loaders for stats/activity/analytics (better perceived perf), research activity items deep-link to `/find-jobs/[id]`, improved chart empty state copy.
- Phase 6 开始：把核心功能视为已完成，重点转向「可验证 + 可部署 + 文档友好」。运行并修复了 resume-extract-storage 的 generateText fallback（加强 prompt + 更鲁棒的 JSON 提取器），现在全量 verify:ai 通过。重写了 README，修复了 Job Details 页面布局一致性及微标签使用。
- UX optimization pass (2026-06-28): RelativeTime + Recharts mount gate fix hydration; dashboard full_name greeting; filter 0-job activity noise; Find Jobs profile defaults + debounced filter + pagination ellipsis + clickable rows + formatSalaryDisplay; guest-aware 404 + homepage Navbar CTA-only.
- UX polish round 2 (2026-06-28): Company Research accordion; Profile single download button; `/privacy` + `/terms`; AppNavbar mobile menu + Settings; BYOK settings page + `user_llm_settings` migration.
- Dashboard chart UX (2026-06-28): custom recharts tooltips, period summaries, score-range color coding, hover highlight — display only, no drill-down navigation.
- Review remediation (2026-06-28): `lib/utils.ts` + `MATCH_THRESHOLD`; ESLint zero errors; API routes return `{ success, error? }`; `POST /api/jobs/from-url` + Find Jobs UI; Resume Tailoring Activity chart (`tailored_resume_at`); dashboard single stats fetch; `lib/api-response.ts`, `lib/use-is-client.ts`.

---

## Notes

_Add notes here as the build progresses — workarounds, patterns, anything that differs from the context files._
