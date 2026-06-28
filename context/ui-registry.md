# UI Registry

Living document. Updated after every component is built. Read this before building any new component — match existing patterns exactly before inventing new ones.

---

## How to Use

Before building any component:

1. Check if a similar component already exists here
2. If yes — match its exact classes
3. If no — build it following ui-rules.md and ui-tokens.md, then add it here

After building any component — update this file with the component name, file path, and exact classes used.

---

## Components

### Layout

**Logo** — `components/layout/Logo.tsx`
```
full logo image (496×168 intrinsic): h-10 w-auto, alt="LookJob"
```

**Navbar** — `components/layout/Navbar.tsx`
```
header: sticky top-0 z-50 w-full border-b border-border bg-surface
container: mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 lg:px-8
CTA only (guest marketing): rounded-md bg-overlay-dark px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90
```

**Footer** — `components/layout/Footer.tsx`
```
footer: border-t border-border bg-surface
container: mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-4 px-6 py-8 lg:px-8
links: text-sm text-text-secondary hover:text-text-primary
```

### Homepage

**CtaButtons** — `components/homepage/CtaButtons.tsx`
```
container: flex flex-wrap items-center justify-center gap-3
primary: rounded-md bg-overlay-dark px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90
secondary: rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary
```

**Hero** — `components/homepage/Hero.tsx`
```
section: bg-hero-gradient px-6 pb-16 pt-12 lg:px-8 lg:pb-24 lg:pt-16
headline: text-4xl sm:text-5xl lg:text-[56px] font-semibold text-text-primary
subhead: text-base sm:text-lg text-text-secondary
preview card: PreviewFrame wrapping DashboardPreview (StatsBar + RecentActivity + AnalyticsCharts with mock data)
```

**Features** — `components/homepage/Features.tsx`
```
section: bg-surface px-6 py-16 lg:px-8 lg:py-24
grid: lg:grid-cols-2 gap-12 lg:gap-16
heading: text-3xl sm:text-4xl font-semibold text-text-primary
feature title: text-sm font-medium text-text-primary
feature body: text-sm text-text-secondary
preview card: PreviewFrame wrapping FindJobsTablePreview (6 mock rows, real MatchScoreBar/CompanyAvatar/JobSourceBadge)
```

**HowItWorks** — `components/homepage/HowItWorks.tsx`
```
section: bg-background px-6 py-16 lg:px-8 lg:py-24
grid: lg:grid-cols-2 gap-12 lg:gap-16 (image order-2 lg:order-1, text order-1 lg:order-2)
preview card: PreviewFrame wrapping MatchScorePreview (job detail match UI with mock data)
```

**Testimonial** — `components/homepage/Testimonial.tsx`
```
section: bg-surface px-6 py-16 lg:px-8 lg:py-24
label: text-xs font-medium uppercase tracking-widest text-accent
quote: text-xl sm:text-2xl font-medium text-text-primary (no avatar block)
```

**BottomCta** — `components/homepage/BottomCta.tsx`
```
section: bg-hero-gradient px-6 py-16 lg:px-8 lg:py-24
heading: text-3xl sm:text-4xl font-semibold text-text-primary
subhead: text-base sm:text-lg text-text-secondary
```

**PreviewFrame** — `components/homepage/PreviewFrame.tsx`
```
wrapper: overflow-hidden rounded-2xl border border-border bg-surface shadow-card
inner: pointer-events-none select-none + max-h crop
```

**DashboardPreview** — `components/homepage/DashboardPreview.tsx`
```
uses StatsBar, RecentActivity, AnalyticsCharts + lib/mock-dashboard.ts
```

**FindJobsTablePreview** — `components/homepage/FindJobsTablePreview.tsx`
```
static table, MOCK_JOBS.slice(0,6), real find-jobs subcomponents
```

**MatchScorePreview** — `components/homepage/MatchScorePreview.tsx`
```
job detail match card: CompanyAvatar, MatchScoreBar, JobSourceBadge, skill badges
```

### Global utilities (globals.css)

```
bg-hero-gradient — radial gradient from accent-light + info-lightest
shadow-card — card elevation shadow
```

### Auth

**OAuthButtons** — `components/auth/OAuthButtons.tsx`
```
container: flex flex-col gap-3
button: w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-secondary
```

**Login page** — `app/(auth)/login/page.tsx`
```
layout: centered card rounded-2xl border border-border bg-surface p-6 shadow-card
errors: rounded-md bg-accent-muted px-3 py-2 text-sm text-accent
```

**SignOutButton** — `components/auth/SignOutButton.tsx`
```
calls posthog.reset() then signOut server action
text: text-sm font-medium text-text-secondary hover:text-text-primary
```

**PostHogProvider** — `components/providers/PostHogProvider.tsx`
```
client provider: initPostHog, identify(userId), reset when logged out, manual $pageview on pathname change
```

### Layout (App)

**AppNavbar** — `components/layout/AppNavbar.tsx`
```
header: border-b border-border bg-surface, h-16 max-w-[1440px]
desktop (md+): Dashboard / Find Jobs / Profile / Settings + Sign out
mobile: hamburger panel with same links
active nav: text-sm font-medium text-accent
inactive nav: text-sm font-medium text-text-dark hover:text-accent
```

### Profile

**CompletionIndicator** — `components/profile/CompletionIndicator.tsx`
```
card: rounded-2xl border border-border bg-surface p-6 shadow-card
incomplete: title "Profile needs attention", missing tags bg-accent-muted text-accent
complete (0 missing): title "Profile complete", no tags, ring stroke success green
progress ring: relative wrapper, SVG stroke by percent, percent centered inside ring (absolute overlay)
```

**ResumeUpload** — `components/profile/ResumeUpload.tsx`
```
card: rounded-2xl border border-border bg-surface p-6 shadow-card
dropzone: rounded-xl border-2 border-dashed border-border bg-surface-secondary
primary button: rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground
secondary button: rounded-md border border-border bg-surface px-4 py-2
Generate Resume from Profile: POST /api/resume/generate; success banner text only (no inline download link)
Download Resume: single download button when resume stored (replaces duplicate success link)
Extract from Resume button: visible when resume uploaded; POST /api/resume/extract; loading "Extracting..."
uploads PDF on select/drop via uploadResume server action; shows resume.pdf when stored
```

**JobApplyPanel** — `components/job-details/JobApplyPanel.tsx`
```
Tailored Resume card: Tailored/Applied badges
Tailor Resume for This Role: POST /api/resume/tailor
Download Tailored Resume: GET /api/resume/download?jobId=
Apply with LookJob: POST /api/jobs/apply
View Job Post: external link
```

**ProfilePageClient** — `components/profile/ProfilePageClient.tsx`
```
client wrapper: CompletionIndicator + ResumeUpload + ProfileForm
updates completion banner after extraction; passes extractedData to ProfileForm
```

**SettingsPageClient** — `components/settings/SettingsPageClient.tsx`
```
card: rounded-2xl border border-border bg-surface p-6 shadow-card
radio: project default LLM vs custom BYOK (OpenRouter / Agnes / OpenAI)
api key: password field, write-only; placeholder when key already saved
save via actions/settings.ts → user_llm_settings (encrypted api_key)
```

**CompanyResearch** — `components/job-details/CompanyResearch.tsx`
```
card: rounded-2xl border border-border bg-surface p-6 shadow-card
sections: CollapsibleSection accordion (Overview + Tech Stack open by default)
Done badge + Re-research link when dossier exists
```

### Legal (public)

**Privacy** — `app/privacy/page.tsx` · **Terms** — `app/terms/page.tsx`
```
Logo header + prose sections + Footer; linked from Footer
```

**ProfileForm** — `components/profile/ProfileForm.tsx`
```
card: rounded-2xl border border-border bg-surface p-6 shadow-card
section title: text-sm font-medium text-text-primary
label: text-xs font-medium uppercase tracking-wide text-text-secondary
input: rounded-md border border-border px-3 py-2 text-sm focus:ring-1 ring-accent
tags: rounded-full bg-surface-secondary px-2 py-0.5 text-xs
save button: w-full sm:w-auto rounded-md bg-accent px-4 py-2.5 text-accent-foreground
save via saveProfile server action; success/error feedback; router.refresh on save
```

### Find Jobs

**FindJobsPageClient** — `components/find-jobs/FindJobsPageClient.tsx`
```
search card: rounded-2xl border border-border bg-surface p-6 shadow-card
success banner: rounded-md bg-success-lightest text-success-foreground
jobs table card: rounded-2xl border border-border bg-surface shadow-card
table headers: uppercase text-xs text-text-secondary; rows hover:bg-surface-secondary
pagination: accent active page button; Previous/Next border buttons
Provider credit footer: text-xs text-text-muted, generic multi-source text (no hard-coded single provider)
```

**MatchScoreBar** — `components/find-jobs/MatchScoreBar.tsx`
```
track: h-1 bg-border-light rounded-full; fill bg-success (80+), bg-info (60–79), bg-warning (&lt;60)
```

**CompanyAvatar** — `components/find-jobs/CompanyAvatar.tsx`
```
h-8 w-8 rounded-md text-xs font-semibold; token background variants by index
```

**JobSourceBadge** — `components/find-jobs/JobSourceBadge.tsx`
```
Search: bg-info-lightest text-info-foreground; URL: bg-surface-secondary text-text-secondary
```

### Dashboard

**StatsCard** — `components/dashboard/StatsCard.tsx`
```
card: rounded-2xl border border-border bg-surface p-6 shadow-card
label: text-xs uppercase tracking-wide text-text-secondary
value: text-3xl font-semibold tabular-nums text-text-primary
trend: rounded-full px-2 py-0.5 text-xs; green lightest for positive
```

**StatsBar** — `components/dashboard/StatsBar.tsx`
```
grid: 1-col sm:2 lg:4 gap-4
```

**RecentActivity** — `components/dashboard/RecentActivity.tsx`
```
card: rounded-2xl border border-border bg-surface p-6 shadow-card
dot: h-2 w-2 rounded-full (info for search, success for research, accent for applied)
items are links; timestamps via RelativeTime (iso `at` prop); research items deep-link to /find-jobs/[id]
```

**RelativeTime** — `components/ui/RelativeTime.tsx`
```
client-only relative timestamp from ISO string; suppressHydrationWarning; refreshes every 60s
usage: job list Date Found, Recent Activity, job details InfoCard
```

**AnalyticsCharts** — `components/dashboard/AnalyticsCharts.tsx`
```
each chart card: rounded-2xl border border-border bg-surface p-6 shadow-card
header: title + period summary subtitle
recharts: score bars color-coded (success/info/warning/muted by range); accent research bars
custom tooltip: surface card + shadow-card; hover highlight on dots/bars (display only, no navigation)
real data from lib/analytics (DB-backed); improved empty states with guidance
```

### Error & Loading States (Phase 6 polish)

**Not Found** — `app/not-found.tsx`
```
layout: minimal header (Logo only) + centered content
card: max-w-md, rounded-2xl border border-border bg-surface (no extra padding on outer)
icon: large emoji in accent-muted circle
actions: primary bg-accent + secondary border button
typography: text-4xl heading, text-sm body, text-xs muted footer
```

**Root Error Boundary** — `app/error.tsx`
```
layout: matches not-found (minimal header + centered)
card style + icon in error tint
buttons: "Try again" (calls reset) + dashboard link
never renders raw error text to user
```

**Page Loading Skeletons**
```
dashboard/loading.tsx, find-jobs/loading.tsx, profile/loading.tsx, find-jobs/[id]/loading.tsx
use animate-pulse + surface-secondary blocks matching real layout
stats grid, table rows, form fields, job header
prevents layout shift on navigation
```
