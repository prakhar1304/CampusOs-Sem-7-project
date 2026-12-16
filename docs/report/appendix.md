<sub>[← Bibliography](bibliography.md) &nbsp;·&nbsp; [📑 Contents](README.md)</sub>

# Appendix

> 📄 Starts on **page 39** of the [PDF report](Campus_OS_Project_Report.pdf)

<details><summary><b>Sections in this chapter</b></summary>

- [A. Project Folder Structure](#a-project-folder-structure) — p. 39
- [B. Installation and Running](#b-installation-and-running) — p. 39
- [C. LeetCode Statistics Query Used by the Fetcher](#c-leetcode-statistics-query-used-by-the-fetcher) — p. 39

</details>

## A. Project Folder Structure

```text
CampusOS/
  app/              Next.js App Router
    (auth)/         login, signup, partners (company request) pages
    student/        dashboard, platforms, leaderboard, analytics, openings,
                    applications, achievements, groups, challenges, qna,
                    sheets, results, notifications, profile
    admin/          overview, students, companies, drives, verifications,
                    results, announcements, settings
    company/        overview, drives (new, edit, pipeline), talent, selected,
                    account
    actions/        Server Actions: auth, student, social, sheets, admin, company
    api/            cron/sync and notifications route handlers
  components/       shared, student, admin and company UI components
  lib/              auth, session, points, platforms, eligibility, sync, cron,
                    notify, settings, badges, utils
  prisma/           schema.prisma (28 models), seed.ts,
                    data.ts (sheet templates, question bank)
  scripts/db.mjs    manages a project-local PostgreSQL cluster (port 5433)
  middleware.ts     role-based route protection
  instrumentation.ts  starts the node-cron scheduler on server start
```

## B. Installation and Running

```text
npm install                 # install dependencies and generate Prisma client
copy .env.example .env      # then set DATABASE_URL, AUTH_SECRET, CRON_SECRET,
                            # GITHUB_TOKEN and PG_BIN
npm run setup               # start local PostgreSQL, push schema, seed demo data
npm run dev                 # start on http://localhost:3000
npm run build && npm start  # production build
```

`AUTH_SECRET` signs the session tokens and must be a long random string in production. `CRON_SECRET` protects the external sync route, and the optional `GITHUB_TOKEN` raises the GitHub API rate limit during bulk synchronisation.

## C. LeetCode Statistics Query Used by the Fetcher

```text
query p($u: String!) {
  matchedUser(username: $u) {
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
  }
  userContestRanking(username: $u) { rating attendedContestsCount }
}
```

---
<sub>[← Bibliography](bibliography.md) &nbsp;·&nbsp; [📑 Contents](README.md)</sub>
