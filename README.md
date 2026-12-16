<div align="center">

# 🎓 Campus OS

### One login. Three portals. The whole campus placement journey — gamified.

A college-hosted platform that brings **students**, the **Training & Placement cell** and **recruiting companies** together: live coding scores from GitHub, LeetCode and Codeforces, a campus leaderboard, placement drives with custom rounds, and peer learning — all behind one role-based login.

<p>
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white">
  <img alt="PostgreSQL 17" src="https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
</p>

<p>
  <a href="docs/report/README.md"><img alt="Read the project report" src="https://img.shields.io/badge/📘_Read_the-Project_Report-1f4e79?style=for-the-badge"></a>
  <a href="docs/report/Campus_OS_Project_Report.pdf"><img alt="Download PDF" src="https://img.shields.io/badge/📄_Download-PDF_(50_pages)-c0392b?style=for-the-badge"></a>
  <a href="docs/demo/campus-os-demo.mp4"><img alt="Watch demo" src="https://img.shields.io/badge/▶_Watch-Demo_Video-e84393?style=for-the-badge"></a>
</p>

**[Demo](#-demo)** · **[Screenshots](#-screenshots)** · **[Features](#-features)** · **[How it works](#-how-it-works)** · **[Run locally](#-run-it-locally)** · **[Demo logins](#-demo-logins)** · **[Project report](#-project-report)** · **[Structure](#-project-structure)**

</div>

---

## 🎬 Demo

<div align="center">
  <img src="docs/demo/campus-os-demo.gif" alt="Campus OS walkthrough: landing page, student login, dashboard, platforms, leaderboard, analytics, opening, P2P duel, admin portal and company pipeline" width="100%">
  <p><sub>Landing → student login → dashboard → platforms → leaderboard → analytics → opening → P2P duel → admin portal → company pipeline (sped up).<br>
  Full-speed recording: <a href="docs/demo/campus-os-demo.mp4"><b>campus-os-demo.mp4</b></a> (1 min 32 s)</sub></p>
</div>

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/01-landing.jpg" alt="Landing page"><p align="center"><b>Landing page</b></p></td>
    <td width="50%"><img src="docs/screenshots/02-signup-college-email.jpg" alt="Sign-up with college e-mail check"><p align="center"><b>Sign-up only with a college e-mail</b></p></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/03-student-dashboard.jpg" alt="Student dashboard"><p align="center"><b>Student dashboard</b> — tier, rank, streak, points trend</p></td>
    <td><img src="docs/screenshots/04-coding-platforms.jpg" alt="Coding platforms"><p align="center"><b>Connected coding platforms</b> — live stats</p></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/05-leaderboard.jpg" alt="Leaderboard"><p align="center"><b>Campus leaderboard</b> — branch &amp; batch filters</p></td>
    <td><img src="docs/screenshots/06-analytics.jpg" alt="Analytics"><p align="center"><b>Analytics</b> — rank trend, skill radar, batch comparison</p></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/07-opening-eligibility.jpg" alt="Opening with eligibility check"><p align="center"><b>Openings</b> — automatic eligibility check</p></td>
    <td><img src="docs/screenshots/08-p2p-duel.jpg" alt="P2P duel"><p align="center"><b>P2P quiz duel</b> in progress</p></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/09-admin-overview.jpg" alt="Admin overview"><p align="center"><b>Placement cell</b> — overview dashboard</p></td>
    <td><img src="docs/screenshots/10-company-credentials.jpg" alt="Company credentials"><p align="center"><b>Company approval</b> with generated login</p></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/11-company-pipeline.jpg" alt="Company pipeline"><p align="center"><b>Company portal</b> — drive pipeline with round-wise scores</p></td>
  </tr>
</table>

---

## ✨ Features

<table>
<tr>
<th width="34%">🧑‍🎓 Student portal <sub>(gamified)</sub></th>
<th width="33%">🏛️ College admin portal</th>
<th width="33%">🏢 Company portal</th>
</tr>
<tr valign="top">
<td>

- Connect **GitHub, LeetCode, Codeforces, CodeChef, HackerRank, GFG**
- Transparent **points score**, tiers, badges, daily streak and quests
- **Leaderboard**: college, branch and batch
- **Analytics**: points and rank history, skill radar
- **Openings** with automatic eligibility check
- **Application tracking** round by round
- **Achievements** with proof, verified by the college
- **P2P quiz duels** and custom quizzes
- **Study groups** with shared problems and chat
- **Q&A forum** with votes and accepted answers
- **Sheet tracker** — Striver A2Z, NeetCode 150, Love Babbar, SQL 50 or your own
- Results and notifications

</td>
<td>

- Live **overview**: students, placements, CTC, tiers, hiring funnel
- **Approve companies** and issue login credentials (shown only here)
- **Student directory** — IDs, activation, profiles
- **Verify achievements** and award points
- **Drive tracking**: which stage each company is at and who is being hired
- **Results**: create, evaluate and release
- **Announcements** to all or some students
- **Settings**: allowed e-mail domains, sync schedule

</td>
<td>

- Log in with credentials from the college
- **Create drives** with eligibility: branches, batches, CGPA, backlogs, minimum points
- **Custom ordered rounds**: online assessment, QA testing, AI interview, technical, HR…
- **Pipeline** in a table or board view
- **Score each round** and advance or reject (also in bulk)
- **Talent search** across the campus
- **Selected candidates** with CSV export

</td>
</tr>
</table>

**Common to all:** one login page with role-based redirection, registration restricted to the college e-mail domain (`@rungta.com`), JWT sessions in httpOnly cookies, bcrypt passwords and role checks in both the middleware and every server action.

---

## 🧠 How it works

<div align="center">
  <img src="docs/report/figures/fig_architecture.png" alt="Layered system architecture" width="80%">
  <p><sub>Layered architecture — from <a href="docs/report/04-methodology.md#42-system-architecture">Chapter 4.2 of the report</a></sub></p>
</div>

- **Live coding data.** GitHub (REST), LeetCode (GraphQL), Codeforces (API), CodeChef (profile page) and HackerRank (REST) are fetched live. GeeksforGeeks has no public API, so its stats are an estimate generated from the username; any platform falls back to an estimate if its live call fails.
- **Sync.** A `node-cron` job refreshes every student daily at 02:00 IST (editable in Admin → Settings). Students can also press **Refresh** for an instant live fetch.
- **Points engine.** Every source (platforms, achievements, sheets, duels, Q&A, groups, academics) has its own capped formula, so no single activity dominates. The total sets the tier: **Rookie 0 · Explorer 300 · Challenger 700 · Elite 1200 · Legend 1900 · Mythic 2800**. The formulae are in [Chapter 4.8](docs/report/04-methodology.md#48-points-engine-tiers-and-ranking).
- **Placement workflow.** Students apply when eligible → companies score each round → cleared candidates move on, the rest are rejected → the last round marks them selected, and the student is notified at every step. See [Chapter 4.9](docs/report/04-methodology.md#49-placement-drive-and-application-workflow).

---

## 🚀 Run it locally

**Requirements:** Node.js 20+, PostgreSQL 17 installed (the app starts its own database instance from it).

```bash
git clone https://github.com/prakhar1304/CampusOS.git
cd CampusOS
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `.env`: set `AUTH_SECRET` and `CRON_SECRET` to long random strings, and set `PG_BIN` to your PostgreSQL `bin` folder (Windows default: `C:\Program Files\PostgreSQL\17\bin`).

```bash
npm run setup     # first time: create local DB on port 5433, push schema, seed demo data
npm run dev       # http://localhost:3000
```

Next time, just run `npm run db:start` and then `npm run dev`.

| Script | What it does |
|---|---|
| `npm run db:start` / `db:stop` | Start / stop the project's own PostgreSQL (port 5433, data in `.pgdata`) |
| `npm run db:seed` | Reset to fresh demo data |
| `npm run db:reset` | Drop and recreate the schema, then seed |
| `npm run typecheck` | TypeScript check |

> Already have PostgreSQL running? Point `DATABASE_URL` in `.env` at it and run `npm run db:push && npm run db:seed` instead of `setup`.
> Optional: set `GITHUB_TOKEN` to avoid GitHub's 60 requests/hour limit.

---

## 🔑 Demo logins

All roles use the same page: **http://localhost:3000/login**

| Role | Email | Password |
|---|---|---|
| 🧑‍🎓 Student | `aarav.sharma@rungta.com` <sub>(any of 60 seeded students)</sub> | `Student@123` |
| 🏛️ College admin | `admin@rungta.com` or `tpo@rungta.com` | `Admin@123` |
| 🏢 Company | `hr@technova.io` <sub>(6 approved companies)</sub> | `Company@123` |

Two companies (Orbitly AI and Zentrix) are waiting for approval in **Admin → Companies**; approving one generates its login.

---

## 📘 Project report

This project was submitted as the **B.Tech CSE Semester VII minor project** at Rungta College of Engineering & Technology, Bhilai (CSVTU), session 2026-27.

<p>
  <a href="docs/report/README.md"><img alt="Read online" src="https://img.shields.io/badge/Read_online-chapter_by_chapter-1f4e79?style=flat-square"></a>
  <a href="docs/report/Campus_OS_Project_Report.pdf"><img alt="PDF" src="https://img.shields.io/badge/PDF-50_pages-c0392b?style=flat-square"></a>
</p>

| # | Chapter | What it covers | PDF page |
|:-:|---|---|:-:|
| 1 | [Introduction](docs/report/01-introduction.md) | Background, motivation, objectives, scope | 1 |
| 2 | [Literature Review](docs/report/02-literature-review.md) | Placement systems, coding platforms, gamification, peer learning, security, research gap | 4 |
| 3 | [Problem Identification](docs/report/03-problem-identification.md) | Problem statement, requirements, feasibility | 7 |
| 4 | [Methodology](docs/report/04-methodology.md) | Architecture, use-case & data flow diagrams, ER design, RBAC, platform sync, points engine, workflows | 10 |
| 5 | [Results](docs/report/05-results.md) | Test cases, live endpoint checks, worked example, screenshots | 26 |
| 6 | [Conclusion](docs/report/06-conclusion.md) | Conclusion, limitations, future scope | 35 |
| — | [Bibliography](docs/report/bibliography.md) | 27 references | 37 |
| — | [Appendix](docs/report/appendix.md) | Folder structure, installation, LeetCode query | 39 |

Every section with its page number is listed in the [report contents](docs/report/README.md#contents).

---

## 🗂️ Project structure

```text
CampusOS/
├── app/
│   ├── (auth)/          login, signup, partners (company access request)
│   ├── student/         dashboard, platforms, leaderboard, analytics, openings, applications,
│   │                    achievements, groups, challenges, qna, sheets, results, profile
│   ├── admin/           overview, students, companies, drives, verifications, results,
│   │                    announcements, settings
│   ├── company/         dashboard, drives (new / edit / pipeline), talent, selected, account
│   ├── actions/         server actions: auth, student, social, sheets, admin, company
│   └── api/             notifications, cron sync trigger
├── components/          student (gamified UI), pro (admin/company UI), charts, shared
├── lib/                 auth & sessions, points engine, eligibility, platform fetchers, sync, cron
├── prisma/              schema.prisma, seed.ts, data.ts (sheet templates, quiz bank)
├── scripts/db.mjs       local PostgreSQL helper
├── middleware.ts        role-based route protection
└── docs/                report (PDF + Markdown), screenshots, demo recording
```

---

<div align="center">

**Prakhar Madharia** · B.Tech Computer Science & Engineering, Semester VII
Rungta College of Engineering & Technology, Bhilai · Chhattisgarh Swami Vivekanand Technical University

Guided by **Mr. Mahendra Soni**, Assistant Professor

</div>
