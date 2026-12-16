<sub>[← Chapter 4 · Methodology](04-methodology.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 6 · Conclusion →](06-conclusion.md)</sub>

# Chapter 5 · Results

> 📄 Starts on **page 26** of the [PDF report](Campus_OS_Project_Report.pdf)

<details><summary><b>Sections in this chapter</b></summary>

- [5.1 Testing Strategy](#51-testing-strategy) — p. 26
- [5.2 Test Cases](#52-test-cases) — p. 26
- [5.3 Verification of Live Platform Endpoints](#53-verification-of-live-platform-endpoints) — p. 27
- [5.4 Worked Example of the Points Engine](#54-worked-example-of-the-points-engine) — p. 28
- [5.5 Screenshots of the System](#55-screenshots-of-the-system) — p. 28
- [5.6 Discussion](#56-discussion) — p. 34

</details>

This chapter presents the testing carried out on Campus OS and the resulting system. The application was run locally with a project-local PostgreSQL 17 cluster on port 5433, seeded with demonstration students, administrators, companies, drives, groups and question-bank data.

## 5.1 Testing Strategy

- **Unit-level checks** of pure functions: points formulae, tier calculation, eligibility checks, problem-list parsing and SGPA estimation, using known inputs and hand-calculated outputs.
- **Integration testing** of Server Actions against the database: registration, platform connection, application, evaluation and notification creation.
- **Role-based testing**: every portal URL was opened with no session and with the session of each other role.
- **Live API testing** of the platform fetchers with valid and invalid usernames.
- **User interface testing** in Chrome and Edge at desktop and mobile widths.

## 5.2 Test Cases

Table 5.1 lists the test cases for authentication, access control and platform integration, and Table 5.2 those for scoring, placement and collaboration. Every test case passed in the final build.

**Table 5.1** Test cases: authentication, access control and platform integration

| ID | Test scenario and input | Expected result | Actual result | Status |
|---|---|---|---|---|
| TC01 | Sign up with a Gmail address | Rejected: only college e-mail allowed | Error shown listing @rungta.com | Pass |
| TC02 | Sign up with valid @rungta.com e-mail, roll number, branch, batch | Account created, welcome notification, redirect to dashboard | As expected | Pass |
| TC03 | Log in with wrong password | Generic error, no session | “Incorrect email or password.” | Pass |
| TC04 | Student opens /admin | Redirect to /student | Redirected to student home | Pass |
| TC05 | Open /company/drives without login | Redirect to /login?next=/company/drives | As expected | Pass |
| TC06 | Student deactivated by admin tries to log in | Login refused | “This account has been deactivated...” | Pass |
| TC07 | Company tries to log in before approval | Login refused | “not approved yet” message | Pass |
| TC08 | Connect GitHub with a valid username | Live stats stored, points updated | Repos, stars, languages shown | Pass |
| TC09 | Connect LeetCode with a valid username | Easy/medium/hard and rating stored | Counts match profile | Pass |
| TC10 | Connect Codeforces with a valid handle | Rating, solved, contest history stored | Rating chart drawn | Pass |
| TC11 | Connect GitHub / LeetCode / Codeforces with a non-existent username | Connection refused with message | “No ... account found” shown | Pass |
| TC12 | Paste full profile URL instead of username | Username extracted from URL | As expected | Pass |
| TC13 | Admin clicks Sync all now | All students synced, summary saved | Summary with synced and failed counts shown | Pass |

**Table 5.2** Test cases: scoring, placement and collaboration

| ID | Test scenario and input | Expected result | Actual result | Status |
|---|---|---|---|---|
| TC14 | LeetCode 80 easy, 60 medium, 10 hard, rating 1520 | P<sub>LC</sub> = 80 + 180 + 60 + 24 = 344 | 344 points shown in breakdown | Pass |
| TC15 | GitHub with 55 repositories | Repositories counted only up to 40 | 160 repository points | Pass |
| TC16 | Student CGPA 6.8, drive minimum 7.0 | Not eligible; CGPA rule marked red | Apply button disabled with reason | Pass |
| TC17 | Eligible student applies after deadline | Application not created | Apply refused (drive closed) | Pass |
| TC18 | Company clears round 1 of 3 | Status IN_PROCESS, pointer at round 2, student notified | As expected | Pass |
| TC19 | Company clears last round | Status SELECTED, student marked placed | As expected; appears in Selected list | Pass |
| TC20 | Score 120 in a round with maximum 100 | Rejected with range message | “Score must be between 0 and 100.” | Pass |
| TC21 | Auto-evaluate round with pass score 60 | Scores ≥ 60 cleared, others failed, unscored skipped | Counts reported correctly | Pass |
| TC22 | Company A submits an evaluation for Company B's application ID | Refused; data untouched | “Application not found.” | Pass |
| TC23 | Duel tie on score | Faster player wins | Winner by lower time | Pass |
| TC24 | Admin verifies achievement with 90 points | Points added, student notified | Total increased by 90 | Pass |
| TC25 | Import Google Sheet link shared publicly | Problems imported from CSV export | Sheet created with all rows | Pass |

## 5.3 Verification of Live Platform Endpoints

Because the correctness of the score depends on external services, their responses for a valid and an invalid account were checked directly (December 2026). The behaviour in Table 5.3 is exactly what the fetchers rely on to accept genuine usernames and reject non-existent ones.

**Table 5.3** Observed responses of public platform endpoints

| Endpoint | Existing account | Non-existent account | Handling in Campus OS |
|---|---|---|---|
| api.github.com/users/{u} | HTTP 200 with profile JSON | HTTP 404 | 404 mapped to “account not found” |
| codeforces.com/api/user.info | status “OK” with rating | status “FAILED”, comment “not found” | FAILED + not found mapped to rejection |
| leetcode.com/graphql (matchedUser) | solved counts by difficulty | matchedUser is null with error “That user does not exist.” | null mapped to rejection |

## 5.4 Worked Example of the Points Engine

Consider an illustrative student with 12 GitHub repositories, 5 stars and 20 followers; 150 LeetCode problems (80 easy, 60 medium, 10 hard) and a contest rating of 1520; a Codeforces rating of 1240 with 95 problems and 8 contests; 30 sheet problems solved; one duel won out of two played; CGPA 8.2 with no backlog. Using Eq. (4.1), Eq. (4.2), Eq. (4.3), Eq. (4.7) and Eq. (4.9): P<sub>GH</sub> = 48 + 15 + 20 = 83, P<sub>LC</sub> = 344, P<sub>CF</sub> = 55 + 95 + 24 = 174, P<sub>SH</sub> = 60, P<sub>CH</sub> = 25 + 16 = 41 and P<sub>AC</sub> = 205. The total of 907 points places the student in the Challenger tier, 293 points short of Elite, which the dashboard shows as a progress bar of 41 percent.

## 5.5 Screenshots of the System

The following figures were captured from the running system with the seeded demonstration data. They show the public pages, the gamified student portal, the college admin portal and the company portal.

<p align="center"><img src="../screenshots/01-landing.jpg" alt="Landing page of Campus OS" width="90%"></p>
<p align="center"><b>Fig. 5.1</b> Landing page of Campus OS</p>

<p align="center"><img src="../screenshots/02-signup-college-email.jpg" alt="Student sign-up rejecting a non-college e-mail address" width="90%"></p>
<p align="center"><b>Fig. 5.2</b> Student sign-up rejecting a non-college e-mail address</p>

<p align="center"><img src="../screenshots/03-student-dashboard.jpg" alt="Student dashboard with tier, rank, quests and points trend" width="90%"></p>
<p align="center"><b>Fig. 5.3</b> Student dashboard with tier, rank, quests and points trend</p>

<p align="center"><img src="../screenshots/04-coding-platforms.jpg" alt="Connected coding platforms with live statistics" width="90%"></p>
<p align="center"><b>Fig. 5.4</b> Connected coding platforms with live statistics</p>

<p align="center"><img src="../screenshots/05-leaderboard.jpg" alt="College leaderboard with branch and batch filters" width="90%"></p>
<p align="center"><b>Fig. 5.5</b> College leaderboard with branch and batch filters</p>

<p align="center"><img src="../screenshots/06-analytics.jpg" alt="Student analytics: rank trend, skill radar and batch comparison" width="90%"></p>
<p align="center"><b>Fig. 5.6</b> Student analytics: rank trend, skill radar and batch comparison</p>

<p align="center"><img src="../screenshots/07-opening-eligibility.jpg" alt="Campus opening with automatic eligibility check" width="90%"></p>
<p align="center"><b>Fig. 5.7</b> Campus opening with automatic eligibility check</p>

<p align="center"><img src="../screenshots/08-p2p-duel.jpg" alt="P2P duel in progress" width="90%"></p>
<p align="center"><b>Fig. 5.8</b> P2P duel in progress</p>

<p align="center"><img src="../screenshots/09-admin-overview.jpg" alt="College admin overview dashboard" width="90%"></p>
<p align="center"><b>Fig. 5.9</b> College admin overview dashboard</p>

<p align="center"><img src="../screenshots/10-company-credentials.jpg" alt="Company approval with generated login credentials" width="90%"></p>
<p align="center"><b>Fig. 5.10</b> Company approval with generated login credentials</p>

<p align="center"><img src="../screenshots/11-company-pipeline.jpg" alt="Company drive pipeline with round-wise scores" width="90%"></p>
<p align="center"><b>Fig. 5.11</b> Company drive pipeline with round-wise scores</p>

## 5.6 Discussion

The tests confirm that the three portals work on one shared data model and that access control holds both at the URL level and inside actions. Live data from GitHub, LeetCode and Codeforces matched the public profiles, and non-existent usernames were rejected, which closes the most common route to fake profiles. For the placement cell the main gains are automatic eligibility, notifications sent without manual effort and a real-time view of which stage each candidate has reached in every company. For students, the visible rules, tiers and peer features turn preparation into a measurable and social activity.

---
<sub>[← Chapter 4 · Methodology](04-methodology.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 6 · Conclusion →](06-conclusion.md)</sub>
