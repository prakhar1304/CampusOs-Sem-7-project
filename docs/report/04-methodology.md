<sub>[← Chapter 3 · Problem Identification](03-problem-identification.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 5 · Results →](05-results.md)</sub>

# Chapter 4 · Methodology

> 📄 Starts on **page 10** of the [PDF report](Campus_OS_Project_Report.pdf)

<details><summary><b>Sections in this chapter</b></summary>

- [4.1 Development Approach](#41-development-approach) — p. 10
- [4.2 System Architecture](#42-system-architecture) — p. 10
- [4.3 Use-Case Model](#43-use-case-model) — p. 12
- [4.4 Data Flow Diagrams](#44-data-flow-diagrams) — p. 12
- [4.5 Database Design](#45-database-design) — p. 14
- [4.6 Authentication and Role-Based Access Control](#46-authentication-and-role-based-access-control) — p. 17
- [4.7 Coding Platform Integration and Synchronisation](#47-coding-platform-integration-and-synchronisation) — p. 18
- [4.8 Points Engine, Tiers and Ranking](#48-points-engine-tiers-and-ranking) — p. 20
- [4.9 Placement Drive and Application Workflow](#49-placement-drive-and-application-workflow) — p. 22
- [4.10 Collaboration Modules](#410-collaboration-modules) — p. 24
- [4.11 Administration Modules](#411-administration-modules) — p. 25
- [4.12 Notifications and User Interface Design](#412-notifications-and-user-interface-design) — p. 25

</details>

This chapter describes how Campus OS was designed and built: the development approach, the overall architecture, the behavioural and data-flow models, the database, and the algorithms behind authentication, data synchronisation, scoring, eligibility and the selection pipeline.

## 4.1 Development Approach

An iterative and incremental model was followed (Fig. 4.1), as described in standard software engineering texts [[15]](bibliography.md#ref-15), [[16]](bibliography.md#ref-16). In each increment the requirements of one portal were refined, the screens and tables were designed, the module was implemented and tested, and the result was reviewed before the next increment started. The student portal was built first because it produces the data used by the other portals; the admin and company portals followed, and the collaboration features were added last.

<p align="center"><img src="figures/fig_methodology.png" alt="Iterative and incremental development model followed for Campus OS" width="85%"></p>
<p align="center"><b>Fig. 4.1</b> Iterative and incremental development model followed for Campus OS</p>

## 4.2 System Architecture

Campus OS follows a layered architecture inside a single Next.js application (Fig. 4.2). The browser renders three portals that share one login. Every request to a protected area first passes through the Next.js middleware, which verifies the session token and redirects users who try to open another role's portal. Pages are React Server Components that read data directly through Prisma, and every form submits to a Server Action. Business rules live in small library modules (authentication, points, eligibility, platform fetchers, synchronisation, notifications and settings), so that the same rule is reused by all portals. PostgreSQL stores all data. A node-cron job started when the server boots runs the nightly synchronisation, and the same job can be triggered from the admin panel or by an external scheduler through a secret-protected route.

<p align="center"><img src="figures/fig_architecture.png" alt="Layered system architecture of Campus OS" width="85%"></p>
<p align="center"><b>Fig. 4.2</b> Layered system architecture of Campus OS</p>

**Table 4.1** Technology stack

| Layer | Technology | Purpose in Campus OS |
|---|---|---|
| Front end | React 19, Tailwind CSS 3 [[24]](bibliography.md#ref-24), lucide-react, Recharts [[23]](bibliography.md#ref-23) | Student gamified UI, admin and company dashboards, charts |
| Application | Next.js 15 App Router, Server Components, Server Actions | Routing, server rendering, form handling, CSV export routes |
| Language | TypeScript 5, zod | Type safety across UI, actions and database |
| Security | jose (HS256 JWT) [[22]](bibliography.md#ref-22), bcryptjs, middleware | Sessions, password hashing, role-based access |
| Data | Prisma ORM 6, PostgreSQL 17 | Schema, migrations (db push), queries, JSON and array columns |
| Scheduling | node-cron [[21]](bibliography.md#ref-21) (Asia/Kolkata time zone) | Nightly platform sync at 02:00 by default |
| External data | GitHub REST, LeetCode GraphQL, Codeforces API, CodeChef and HackerRank profiles | Live coding statistics |

## 4.3 Use-Case Model

Fig. 4.3 shows the main use cases of the three actors. Students interact with the largest set of features, from connecting platforms to duelling classmates. The college administrator governs data quality and the relationship with companies, while the company actor runs its own drives end to end once approved.

<p align="center"><img src="figures/fig_usecase.png" alt="Use-case diagram of Campus OS" width="85%"></p>
<p align="center"><b>Fig. 4.3</b> Use-case diagram of Campus OS</p>

## 4.4 Data Flow Diagrams

### 4.4.1 Context Diagram (Level 0)

Data flow diagrams follow the structured analysis notation of DeMarco [[14]](bibliography.md#ref-14). The context diagram in Fig. 4.4 treats Campus OS as a single process that exchanges data with four external entities: students, the college administrator, company recruiters and the external coding platforms.

<p align="center"><img src="figures/fig_dfd0.png" alt="Level 0 data flow (context) diagram" width="85%"></p>
<p align="center"><b>Fig. 4.4</b> Level 0 data flow (context) diagram</p>

### 4.4.2 Level 1 DFD

Fig. 4.5 expands the system into seven processes. Process 1.0 authenticates every actor against the user store. Process 2.0 reads public statistics from the coding platforms and updates the student and platform stores, from which 3.0 produces rankings and analytics. Process 4.0 handles drives and applications, 5.0 the collaborative features, 6.0 administrative tasks such as verification and results, and 7.0 writes notifications raised by the other processes.

<p align="center"><img src="figures/fig_dfd1.png" alt="Level 1 data flow diagram" width="85%"></p>
<p align="center"><b>Fig. 4.5</b> Level 1 data flow diagram</p>

## 4.5 Database Design

The database was designed with entity-relationship modelling [[13]](bibliography.md#ref-13) from the entities identified in the requirements and is defined in a single Prisma schema containing 28 models. A `User` row holds login data and the role; a student or company profile is linked to it one-to-one. Fig. 4.6 shows the identity and placement entities and Fig. 4.7 the collaboration and academic entities. Composite unique keys enforce rules directly in the database: a student can connect each platform only once (`studentId`, `platform`), apply to a drive only once (`driveId`, `studentId`), and have only one result per round (`applicationId`, `roundId`).

<p align="center"><img src="figures/fig_er_core.png" alt="ER diagram: identity, scoring and placement entities" width="85%"></p>
<p align="center"><b>Fig. 4.6</b> ER diagram: identity, scoring and placement entities</p>

<p align="center"><img src="figures/fig_er_social.png" alt="ER diagram: collaboration and academic entities" width="85%"></p>
<p align="center"><b>Fig. 4.7</b> ER diagram: collaboration and academic entities</p>

**Table 4.2** Summary of main database tables

| Group | Tables | Key design points |
|---|---|---|
| Identity | User, StudentProfile, Company | role enum; unique e-mail, roll number and company contact e-mail |
| Scoring | PlatformAccount, PointsSnapshot, Achievement | platform stats cached as JSON; one snapshot per student per day; achievement status PENDING / VERIFIED / REJECTED |
| Placement | Drive, Round, Application, RoundResult | branches[] and batches[] arrays; ordered rounds with max and pass score; currentRoundId pointer |
| Collaboration | Group, GroupMember, GroupProblem, GroupProblemSolve, GroupMessage, Challenge, QuizQuestion, ForumQuestion, ForumAnswer, ForumVote | join codes; challenge questions stored as JSON; one vote per student per answer |
| Practice | SheetTemplate, Sheet, SheetProblem | four built-in templates plus custom sheets; TODO / SOLVED / REVISIT status |
| Academics and system | ResultSet, ResultEntry, Announcement, Notification, Setting | marks stored as JSON per subject; key-value settings for domains and cron |

## 4.6 Authentication and Role-Based Access Control

All users sign in on the same page. The login action finds the user by e-mail, compares the password with the stored bcrypt hash and refuses deactivated accounts. Students and administrators must additionally use an e-mail address on one of the allowed college domains, which the administrator can edit in settings; companies must have status APPROVED. On success a JWT signed with HS256 and valid for seven days is placed in the `ascend_session` cookie with `httpOnly` and `SameSite=Lax` flags.

Authorisation is enforced in two layers (Fig. 4.8). The middleware protects the URL prefixes `/student`, `/admin` and `/company`: a missing or invalid token redirects to the login page, and a valid token with the wrong role redirects the user to his or her own home. Inside the application, every page and Server Action calls `requireRole()`, which re-reads the user from the database so that a deactivated account cannot use any page or action, and company queries are always filtered by the logged-in company's ID so that one recruiter can never read or modify another company's drive.

<p align="center"><img src="figures/fig_rbac.png" alt="Login and role-based access control flow" width="85%"></p>
<p align="center"><b>Fig. 4.8</b> Login and role-based access control flow</p>

**Listing 4.1  Role check in middleware.ts (excerpt)**

```text
const area = AREAS.find((a) =>
  pathname === a.prefix || pathname.startsWith(a.prefix + "/"));
if (!area) return NextResponse.next();
if (!session) {                                   // not logged in
  const url = new URL("/login", req.url);
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}
if (session.role !== area.role)                   // wrong portal for this role
  return NextResponse.redirect(new URL(homeFor(session.role), req.url));
return NextResponse.next();
```

## 4.7 Coding Platform Integration and Synchronisation

Each platform has a dedicated fetcher in `lib/platforms.ts`. Table 4.3 lists the data source and the statistics used for scoring. Every call has a 10-second timeout. When a student connects a username for the first time, GitHub, LeetCode and Codeforces are asked whether the account exists, and an unknown username is rejected with a clear message. During later synchronisations a failed call never erases data: the previous statistics are kept, and for a platform that cannot be reached at all a stable estimate derived from the username is shown so that the profile and leaderboard remain consistent.

**Table 4.3** Coding platform data sources

| Platform | Source used | Statistics used for points |
|---|---|---|
| GitHub | Official REST API (users, repositories) | public repositories, stars on own repositories, followers, top languages |
| LeetCode | GraphQL endpoint of leetcode.com | easy / medium / hard solved, contest rating, contests attended |
| Codeforces | Official API: user.info, user.rating, user.status | current rating, unique accepted problems, rated contests, rating history |
| CodeChef | Public profile page (HTML parsing) | rating, stars, problems solved, contests |
| HackerRank | Public badges endpoint | badges, stars |
| GeeksforGeeks | No public API: stable estimate | problems solved, coding score |

The synchronisation flow is shown in Fig. 4.9. `syncAll()` can be started by the cron job, by the administrator's *Sync all now* button or by an external scheduler calling `/api/cron/sync` with a secret. A module-level flag prevents two runs from overlapping. All active students are placed in a queue that is consumed by three asynchronous workers; for each student every connected account is refreshed, the points are recomputed and one snapshot per day is stored with the current rank. The summary of the run (students synced, failures and duration) is saved in settings and shown on the admin settings page.

<p align="center"><img src="figures/fig_sync.png" alt="Platform synchronisation and scheduling flow" width="85%"></p>
<p align="center"><b>Fig. 4.9</b> Platform synchronisation and scheduling flow</p>

**Listing 4.2  Scheduling the nightly sync in lib/cron.ts (excerpt)**

```text
g.__ascendCron = cron.schedule(
  s.syncCron,                      // "0 2 * * *" by default, editable by admin
  () => {
    syncAll("cron").catch((e) => console.error("[ascend] scheduled sync failed", e));
  },
  { timezone: "Asia/Kolkata" },
);
```

## 4.8 Points Engine, Tiers and Ranking

The points engine in `lib/points.ts` converts raw statistics into eleven point sources. Each source is capped so that one platform cannot dominate the score, and all values are rounded and never negative. Let R be public repositories, S stars and F followers on GitHub; E, M and H the easy, medium and hard problems on LeetCode with contest rating C; r the rating, s the solved count and c the contests on Codeforces or CodeChef; st the CodeChef stars; and b, st and ce the HackerRank badges, stars and certificates. The platform scores are:

<p align="center"><i>P<sub>GH</sub> = min(400,  4·min(R, 40) + 3·S + min(F, 100))</i> &emsp; (4.1)</p>

<p align="center"><i>P<sub>LC</sub> = min(1200,  E + 3M + 6H + max(0, (C − 1400) / 5))</i> &emsp; (4.2)</p>

<p align="center"><i>P<sub>CF</sub> = min(700,  max(0, (r − 800) / 8) + s + 3c)</i> &emsp; (4.3)</p>

<p align="center"><i>P<sub>CC</sub> = min(500,  max(0, (r − 1000) / 10) + 25·st + s)</i> &emsp; (4.4)</p>

<p align="center"><i>P<sub>GFG</sub> = min(300,  s + score / 20)</i> &emsp; (4.5)</p>

<p align="center"><i>P<sub>HR</sub> = min(250,  10·b + 3·st + 15·ce)</i> &emsp; (4.6)</p>

The remaining sources reward practice, collaboration and academics. With n solved sheet problems, W duels won, D duels played, Q correct answers in custom quizzes received, A answers posted of which A<sub>acc</sub> were accepted, V upvotes received, G group problems solved, CGPA the cumulative grade point average and BL the active backlogs:

<p align="center"><i>P<sub>SH</sub> = min(600,  2n);      P<sub>CH</sub> = 25W + 8D + 3Q</i> &emsp; (4.7)</p>

<p align="center"><i>P<sub>CM</sub> = 15·A<sub>acc</sub> + 3A + V + 5G</i> &emsp; (4.8)</p>

<p align="center"><i>P<sub>AC</sub> = min(250,  max(0, 25·CGPA − 20·BL))</i> &emsp; (4.9)</p>

<p align="center"><i>P<sub>total</sub> = Σ P<sub>k</sub>,   k = GH, LC, CF, CC, GFG, HR, ACH, SH, CH, CM, AC</i> &emsp; (4.10)</p>

Here P<sub>ACH</sub> is the sum of points awarded by the college for verified achievements. When a student submits an achievement, the system suggests a value equal to a base value for the category (for example 60 for a hackathon or 90 for a publication) multiplied by a level factor (1, 1.5, 2.2 and 3 for college, state, national and international level) and by 1.6 for a winner or 1.3 for a runner-up or finalist; the administrator may accept or change it while verifying. The caps of the capped sources are compared in Fig. 4.10.

<p align="center"><img src="figures/fig_caps.png" alt="Maximum contribution of each capped points source" width="85%"></p>
<p align="center"><b>Fig. 4.10</b> Maximum contribution of each capped points source</p>

The total decides the student's tier (Fig. 4.11): Rookie (0), Explorer (300), Challenger (700), Elite (1200), Legend (1900) and Mythic (2800). The progress bar towards the next tier and the rank are computed as follows, where T<sub>i</sub> is the threshold of the current tier, N the number of active students in the chosen scope (college, branch or batch) and h the number of those students with strictly more points:

<p align="center"><i>progress = (P<sub>total</sub> − T<sub>i</sub>) / (T<sub>i+1</sub> − T<sub>i</sub>),  clipped to [0, 1]</i> &emsp; (4.11)</p>

<p align="center"><i>rank = h + 1;      percentile = round( (N − h − 1) / (N − 1) × 100 )</i> &emsp; (4.12)</p>

<p align="center"><img src="figures/fig_tiers.png" alt="Tier thresholds on the total points scale" width="85%"></p>
<p align="center"><b>Fig. 4.11</b> Tier thresholds on the total points scale</p>

Badges such as *Century* (100 LeetCode problems), *Rated* (Codeforces 1400+), *Duelist* (three duels won) and *Top 10* are derived from current data without extra tables. A daily streak counter is updated on the first visit of each day, and five quests on the dashboard guide new students towards connecting platforms, verifying an achievement, solving sheet problems, playing a duel and joining a group.

## 4.9 Placement Drive and Application Workflow

A company creates a drive with the role, job type, CTC, location, deadline, required skills and eligibility rules, and then builds an ordered list of rounds using the round builder. Seven round types are available: Online Assessment, QA Testing, AI Interview, Technical Interview, Group Discussion, HR Interview and Other; each round has a maximum score, an optional pass score and an optional date. As soon as the drive is created, every active student who satisfies the rules is notified.

Eligibility is checked by one shared function on five rules (Table 4.4). The student sees each rule with his or her own value and a pass or fail mark, so the reason for ineligibility is always visible. A student can apply only if all rules pass, the drive is OPEN and the deadline has not passed.

**Table 4.4** Eligibility rules checked for every drive

| Rule | Condition for pass | Shown to student |
|---|---|---|
| CGPA | student CGPA ≥ drive minimum CGPA | own CGPA (two decimals) |
| Backlogs | active backlogs ≤ maximum allowed | own backlog count |
| Branch | branch list empty or contains the student's branch | own branch |
| Batch | batch list empty or contains the student's graduation year | own batch |
| Campus OS points | total points ≥ drive minimum points | own points |

The life cycle of an application is the state machine in Fig. 4.12. An application starts as APPLIED and becomes IN_PROCESS when the company starts the process or saves the first score. Clearing a round moves the candidate's pointer to the next round and notifies the student; clearing the last round, or using *Select directly*, marks the application SELECTED, records the offer CTC and marks the student as placed. Failing a round or rejecting the candidate ends in REJECTED. A student may withdraw only while the status is APPLIED and may re-apply before the deadline.

<p align="center"><img src="figures/fig_states.png" alt="State machine of a placement application" width="85%"></p>
<p align="center"><b>Fig. 4.12</b> State machine of a placement application</p>

For large drives the company can use bulk actions (advance, fail, reject or select the chosen candidates) or *auto-evaluate* a round: every candidate in that round who has a saved score is cleared if the score reaches the cut-off and failed otherwise, where the cut-off is

<p align="center"><i>cut-off = pass score,  or round(max score / 2) when no pass score is set</i> &emsp; (4.13)</p>

The total score of an application is the sum of its round scores and is used to sort candidates. The pipeline can be viewed as a table or as a linear board of rounds, and the final list of selected candidates can be exported as a CSV file.

**Listing 4.3  Round evaluation in app/actions/company.ts (excerpt)**

```text
if (decision === "CLEAR") {
  const next = rounds.find((r) => r.order > round.order);
  if (next) {
    await db.application.update({ where: { id: app.id },
      data: { status: "IN_PROCESS", currentRoundId: next.id } });
    await notifyStudents([app.studentId], { type: "APPLICATION",
      title: `${app.drive.company.name}: you cleared ${round.name}`, ... });
  } else await selectApp(app);    // last round cleared -> SELECTED, student placed
} else if (decision === "FAIL") { ... rejectApp(app, round.name); }
```

## 4.10 Collaboration Modules

**Study groups.** A student creates a group with a topic and receives a unique join code to share. Members add problems with links and difficulty, mark them solved (5 points each) and chat inside the group.

**P2P challenges.** In a DUEL, the challenger chooses a subject and an opponent by college e-mail or roll number, and between three and ten random questions are copied from the question bank. Both players answer the same questions against a timer; the higher score wins and a tie goes to the player with the lower total time. In a CUSTOM challenge the challenger writes the questions, and only the opponent plays. The flow is summarised in Fig. 4.13.

<p align="center"><img src="figures/fig_duel.png" alt="P2P challenge flow" width="85%"></p>
<p align="center"><b>Fig. 4.13</b> P2P challenge flow</p>

**Q&A forum.** Questions are tagged by subject; answers can be upvoted once per student, and the author of a question can accept one answer, which marks the question solved and earns the answerer 15 points.

**Sheet tracker.** Students can add the built-in Striver A2Z, NeetCode 150, Love Babbar and SQL 50 templates, or bring their own list by pasting problem links, using `Title | URL | Topic | Difficulty` lines, pasting CSV rows or giving a public Google Sheet link, which is converted to its CSV export address. Up to 500 problems are imported per sheet, each with TODO, SOLVED or REVISIT status and personal notes.

## 4.11 Administration Modules

The admin overview presents counts and charts of students, platforms, drives and placements. Students can be added one at a time or imported from CSV rows (name, e-mail, roll number, branch, batch, CGPA); each row is validated for a college e-mail, a known branch, a valid batch and duplicate e-mail or roll number, and the reasons for skipped rows are reported. When the administrator approves a company, a random ten-character password containing a symbol and a digit is generated, a COMPANY user is created with the bcrypt hash, and the plain password is shown in the admin panel until the company changes it.

For academic results the administrator creates a result set with subjects and maximum marks, enters marks or imports them as CSV, and publishes it. If the SGPA is not entered manually, it is estimated from the average marks of the subjects and rounded to two decimals, and any subject below 33 percent marks the entry as FAIL:

<p align="center"><i>SGPA = min(10,  10.5 × average marks / maximum marks)</i> &emsp; (4.14)</p>

Announcements can target all students, one batch or one branch. The settings page lets the administrator edit the allowed e-mail domains, enable or disable the scheduled sync, change its cron expression and start a sync immediately.

## 4.12 Notifications and User Interface Design

A single helper writes notification rows for one or many users, with a type (DRIVE, APPLICATION, CHALLENGE, ACHIEVEMENT, RESULT, GROUP, ANNOUNCEMENT or SYSTEM), a title, a body and a link. A bell icon in every portal polls the unread count, and the notification page groups items by type.

Two visual languages were used deliberately. The student portal follows a playful style inspired by koncepts.school, with pastel gradients, the Bricolage Grotesque display typeface, thick outlined neo-brutalist cards, emojis and progress bars, because students should enjoy returning to it. The admin and company portals use a calm, neutral dashboard style with tables, filters and compact cards, because staff and recruiters need to scan large amounts of data quickly.

---
<sub>[← Chapter 3 · Problem Identification](03-problem-identification.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 5 · Results →](05-results.md)</sub>
