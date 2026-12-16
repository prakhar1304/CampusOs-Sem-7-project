<sub>[← Chapter 2 · Literature Review](02-literature-review.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 4 · Methodology →](04-methodology.md)</sub>

# Chapter 3 · Problem Identification

> 📄 Starts on **page 7** of the [PDF report](Campus_OS_Project_Report.pdf)

<details><summary><b>Sections in this chapter</b></summary>

- [3.1 Problem Statement](#31-problem-statement) — p. 7
- [3.2 Issues in the Existing Process](#32-issues-in-the-existing-process) — p. 7
- [3.3 Requirement Analysis](#33-requirement-analysis) — p. 7
- [3.4 Hardware and Software Requirements](#34-hardware-and-software-requirements) — p. 8
- [3.5 Feasibility Study](#35-feasibility-study) — p. 9
- [3.6 Assumptions and Constraints](#36-assumptions-and-constraints) — p. 9

</details>

## 3.1 Problem Statement

*To design and develop a secure, college-hosted web platform that measures every student's practical coding ability from public coding profiles, ranks students fairly within the college, automates eligibility and multi-round selection for campus drives, and encourages peer learning, while giving the placement cell and recruiting companies role-specific tools on the same data.*

## 3.2 Issues in the Existing Process

Discussions with students and observation of the placement process revealed the following issues for each stakeholder.

- **Students:** openings arrive through scattered messages; eligibility is unclear until rejection; there is no feedback on where they stand compared with their batch; and preparation is usually solitary.
- **Placement cell:** student data lives in many spreadsheets; achievements are claimed without verification; tracking the stage of each candidate in each company drive takes repeated follow-ups; and creating login access for companies is manual.
- **Companies:** shortlisting depends on CGPA alone; there is no structured way to record scores for each round; and communicating results to dozens of students is slow.
- **Data quality:** coding profile links typed by students may be wrong or fake, and numbers copied manually become outdated within days.

## 3.3 Requirement Analysis

Requirements were collected from the problems above, from the placement process followed at our college and from the features of the tools reviewed in Chapter 2. They are grouped into functional requirements in Table 3.1 and non-functional requirements in Table 3.2.

**Table 3.1** Functional requirements

| ID | Requirement | Actor |
|---|---|---|
| FR1 | Register and log in with a college e-mail; one login page for all roles with role-based redirection | All |
| FR2 | Connect GitHub, LeetCode, Codeforces, CodeChef, GeeksforGeeks and HackerRank usernames; reject non-existent usernames where the platform allows verification | Student |
| FR3 | Synchronise platform statistics nightly and on demand; recompute points, tier and rank | System |
| FR4 | Show leaderboard (college, branch, batch), analytics charts, badges, streaks and quests | Student |
| FR5 | Submit achievements with proof; verify or reject them with points | Student, Admin |
| FR6 | List openings with automatic eligibility check; apply, withdraw and track each round | Student |
| FR7 | Study groups with join code, shared problems and chat; P2P duels and custom quizzes; Q&A forum; sheet tracker | Student |
| FR8 | Manage students (add, CSV import, edit academics, activate/deactivate, reset password) | Admin |
| FR9 | Approve companies and generate login credentials; track drives and hiring progress | Admin |
| FR10 | Enter, evaluate and publish semester results; post announcements; configure domains and sync schedule | Admin |
| FR11 | Create drives with eligibility and ordered custom rounds; score, clear, fail, select (single and bulk) | Company |
| FR12 | Browse student profiles, export selected candidates as CSV, change password | Company |
| FR13 | Notify affected users on every drive, application, challenge, verification and result event | System |

**Table 3.2** Non-functional requirements

| Attribute | Requirement |
|---|---|
| Security | bcrypt password hashes; signed JWT in an httpOnly, SameSite=Lax cookie; role checks in middleware and in every server action; company actions filtered by company ID |
| Performance | Pages rendered on the server; external platform calls limited to 10 s each; bulk sync runs three workers in parallel and never overlaps itself |
| Reliability | If a live platform call fails the last known statistics are kept, so a temporary outage never wipes a student's points |
| Usability | Playful, colourful student interface; clean dashboard interface for staff and recruiters; every points rule shown to students |
| Maintainability | TypeScript end to end, one Prisma schema as the single source of truth, domain logic separated into small library modules |
| Portability | Runs on Windows or Linux with Node.js and PostgreSQL; no paid cloud service is required |

## 3.4 Hardware and Software Requirements

**Table 3.3** Hardware requirements

| Component | Development machine | College server (deployment) |
|---|---|---|
| Processor | Intel Core i5 / AMD Ryzen 5 or better | 4 virtual CPUs |
| Memory | 8 GB RAM (16 GB recommended) | 8 GB RAM |
| Storage | 10 GB free (project, node_modules, database) | 40 GB SSD |
| Network | Broadband internet for platform APIs | Static IP / domain, HTTPS |
| Client | Any modern browser | Students, staff and recruiters use any browser |

**Table 3.4** Software requirements

| Category | Software / version |
|---|---|
| Operating system | Windows 10/11 or Ubuntu 22.04 LTS |
| Runtime | Node.js 20 LTS or later, npm |
| Framework and language | Next.js 15 (App Router), React 19, TypeScript 5 |
| Database and ORM | PostgreSQL 17, Prisma ORM 6 |
| Libraries | Tailwind CSS 3, jose (JWT), bcryptjs, node-cron, Recharts, zod, lucide-react |
| Tools | Visual Studio Code, Git, browser developer tools, tsx (seed script) |

## 3.5 Feasibility Study

- **Technical feasibility:** all components are mature open-source technologies with good documentation. The required platform data is available through public APIs or public profile pages, and the team was already familiar with JavaScript and SQL.
- **Economic feasibility:** there is no licence cost. The system runs on a single college server or even a laboratory PC; the only optional cost is a domain name and SSL certificate.
- **Operational feasibility:** students already use the coding platforms and only need to enter usernames once. Staff work is reduced, because eligibility, notifications and data refresh are automatic.
- **Schedule feasibility:** the work was divided into increments (student portal, admin portal, company portal, collaboration features) that fit within the semester.
- **Legal and ethical aspects:** only publicly visible profile data is read, at a low rate (once per day per student), and students explicitly connect their own usernames.

## 3.6 Assumptions and Constraints

It is assumed that every student and staff member has an e-mail address on the college domain and that students provide their own coding usernames. Platform websites may change their APIs or page layouts without notice; to keep the system usable, Campus OS falls back to the last successfully fetched statistics. GeeksforGeeks has no public API, and for such platforms the current version shows a stable estimated profile derived from the username, which is clearly a limitation discussed in Chapter 6.

---
<sub>[← Chapter 2 · Literature Review](02-literature-review.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 4 · Methodology →](04-methodology.md)</sub>
