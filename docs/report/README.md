# 📘 Campus OS — Project Report

**A Minor Project Report on _Campus OS: A Campus Placement, Ranking and Collaboration Platform_**  
B.Tech Computer Science & Engineering, Semester VII · Chhattisgarh Swami Vivekanand Technical University, Bhilai  
Rungta College of Engineering & Technology, Bhilai · Session 2026-27

| | |
|---|---|
| **Submitted by** | Prakhar Madharia |
| **Guide** | Mr. Mahendra Soni, Assistant Professor |
| **Head of Department** | Dr. Tripti Sharma, HOD, CSE & DS |

<p>
  <a href="Campus_OS_Project_Report.pdf"><img alt="Read the PDF" src="https://img.shields.io/badge/Read-Full%20PDF%20(50%20pages)-c0392b?style=for-the-badge&logo=adobeacrobatreader&logoColor=white"></a>
  <a href="../../README.md"><img alt="Back to project" src="https://img.shields.io/badge/Back%20to-Project%20README-1f4e79?style=for-the-badge&logo=github"></a>
</p>

You can read the report here chapter by chapter, or open the [full PDF](Campus_OS_Project_Report.pdf). The PDF is the version that was submitted, and the page numbers below refer to it.

## Abstract

Campus placement in most engineering colleges is still managed through spreadsheets, messaging groups and paper lists, while the real programming skill of students is spread across platforms such as GitHub, LeetCode and Codeforces that the college never sees together. This project presents **Campus OS**, a college-hosted web platform that unifies skill measurement, placement drives and peer learning behind one login, with role-based access for students, the training and placement cell and recruiting companies.

Campus OS is built with Next.js 15 (App Router, React Server Components and Server Actions), TypeScript, Tailwind CSS, Prisma ORM and PostgreSQL 17. Sessions use signed JSON Web Tokens in httpOnly cookies, passwords are hashed with bcrypt, and roles are checked both in middleware and inside every server action. Students register with a college e-mail address, connect up to six coding platforms and receive a transparent points score computed from public profile data through capped formulae; a node-cron job refreshes the data every night. The score drives tiers, badges, a college, branch and batch leaderboard and personal analytics. Companies approved by the college receive generated login credentials, create drives with eligibility rules and custom ordered rounds, and evaluate candidates round by round, while eligibility is checked automatically and students are notified at every step. Study groups, peer-to-peer quiz duels, a question-and-answer forum and problem-sheet trackers make preparation collaborative.

Testing with 25 functional test cases and a direct check of the GitHub, LeetCode and Codeforces endpoints showed that the platform enforces access control, rejects non-existent usernames, computes scores as specified and moves applications through the selection pipeline correctly. Campus OS reduces the manual workload of the placement cell and gives every student a fair and visible measure of progress.

## Contents

| # | Chapter | What it covers | PDF page |
|:-:|---|---|:-:|
| 1 | [Chapter 1 · Introduction](01-introduction.md) | Background, Motivation, Overview of Campus OS, Objectives, Scope of the Project, … | 1 |
| 2 | [Chapter 2 · Literature Review](02-literature-review.md) | Campus Placement Management Systems, Competitive Programming Platforms and Profile Aggregators, Gamification in Education, Peer Learning and Community Q&A, Security of Web Applications, … | 4 |
| 3 | [Chapter 3 · Problem Identification](03-problem-identification.md) | Problem Statement, Issues in the Existing Process, Requirement Analysis, Hardware and Software Requirements, Feasibility Study, … | 7 |
| 4 | [Chapter 4 · Methodology](04-methodology.md) | Development Approach, System Architecture, Use-Case Model, Data Flow Diagrams, Database Design, … | 10 |
| 5 | [Chapter 5 · Results](05-results.md) | Testing Strategy, Test Cases, Verification of Live Platform Endpoints, Worked Example of the Points Engine, Screenshots of the System, … | 26 |
| 6 | [Chapter 6 · Conclusion](06-conclusion.md) | Conclusion, Limitations, Future Scope | 35 |
| — | [Bibliography](bibliography.md) |  | 37 |
| — | [Appendix](appendix.md) | Project Folder Structure, Installation and Running, LeetCode Statistics Query Used by the Fetcher | 39 |

<details><summary><b>Front matter (PDF only)</b></summary>

- Declaration — p. i
- Certificate — p. ii
- Certificate by the Examiners — p. iii
- Acknowledgements — p. iv
- Table of Contents — p. v
- Abstract — p. vii
- List of Tables — p. viii
- List of Figures — p. ix
- List of Abbreviations — p. x

</details>

<details><summary><b>Every section with its page number</b></summary>

- **[Chapter 1 · Introduction](01-introduction.md)** — p. 1
  - [1.1 Background](01-introduction.md#11-background) — p. 1
  - [1.2 Motivation](01-introduction.md#12-motivation) — p. 1
  - [1.3 Overview of Campus OS](01-introduction.md#13-overview-of-campus-os) — p. 2
  - [1.4 Objectives](01-introduction.md#14-objectives) — p. 2
  - [1.5 Scope of the Project](01-introduction.md#15-scope-of-the-project) — p. 3
  - [1.6 Organisation of the Report](01-introduction.md#16-organisation-of-the-report) — p. 3
- **[Chapter 2 · Literature Review](02-literature-review.md)** — p. 4
  - [2.1 Campus Placement Management Systems](02-literature-review.md#21-campus-placement-management-systems) — p. 4
  - [2.2 Competitive Programming Platforms and Profile Aggregators](02-literature-review.md#22-competitive-programming-platforms-and-profile-aggregators) — p. 4
  - [2.3 Gamification in Education](02-literature-review.md#23-gamification-in-education) — p. 5
  - [2.4 Peer Learning and Community Q&A](02-literature-review.md#24-peer-learning-and-community-qa) — p. 5
  - [2.5 Security of Web Applications](02-literature-review.md#25-security-of-web-applications) — p. 5
  - [2.6 Modern Full-Stack Web Frameworks](02-literature-review.md#26-modern-full-stack-web-frameworks) — p. 6
  - [2.7 Comparison of Existing Approaches and Research Gap](02-literature-review.md#27-comparison-of-existing-approaches-and-research-gap) — p. 6
- **[Chapter 3 · Problem Identification](03-problem-identification.md)** — p. 7
  - [3.1 Problem Statement](03-problem-identification.md#31-problem-statement) — p. 7
  - [3.2 Issues in the Existing Process](03-problem-identification.md#32-issues-in-the-existing-process) — p. 7
  - [3.3 Requirement Analysis](03-problem-identification.md#33-requirement-analysis) — p. 7
  - [3.4 Hardware and Software Requirements](03-problem-identification.md#34-hardware-and-software-requirements) — p. 8
  - [3.5 Feasibility Study](03-problem-identification.md#35-feasibility-study) — p. 9
  - [3.6 Assumptions and Constraints](03-problem-identification.md#36-assumptions-and-constraints) — p. 9
- **[Chapter 4 · Methodology](04-methodology.md)** — p. 10
  - [4.1 Development Approach](04-methodology.md#41-development-approach) — p. 10
  - [4.2 System Architecture](04-methodology.md#42-system-architecture) — p. 10
  - [4.3 Use-Case Model](04-methodology.md#43-use-case-model) — p. 12
  - [4.4 Data Flow Diagrams](04-methodology.md#44-data-flow-diagrams) — p. 12
  - [4.5 Database Design](04-methodology.md#45-database-design) — p. 14
  - [4.6 Authentication and Role-Based Access Control](04-methodology.md#46-authentication-and-role-based-access-control) — p. 17
  - [4.7 Coding Platform Integration and Synchronisation](04-methodology.md#47-coding-platform-integration-and-synchronisation) — p. 18
  - [4.8 Points Engine, Tiers and Ranking](04-methodology.md#48-points-engine-tiers-and-ranking) — p. 20
  - [4.9 Placement Drive and Application Workflow](04-methodology.md#49-placement-drive-and-application-workflow) — p. 22
  - [4.10 Collaboration Modules](04-methodology.md#410-collaboration-modules) — p. 24
  - [4.11 Administration Modules](04-methodology.md#411-administration-modules) — p. 25
  - [4.12 Notifications and User Interface Design](04-methodology.md#412-notifications-and-user-interface-design) — p. 25
- **[Chapter 5 · Results](05-results.md)** — p. 26
  - [5.1 Testing Strategy](05-results.md#51-testing-strategy) — p. 26
  - [5.2 Test Cases](05-results.md#52-test-cases) — p. 26
  - [5.3 Verification of Live Platform Endpoints](05-results.md#53-verification-of-live-platform-endpoints) — p. 27
  - [5.4 Worked Example of the Points Engine](05-results.md#54-worked-example-of-the-points-engine) — p. 28
  - [5.5 Screenshots of the System](05-results.md#55-screenshots-of-the-system) — p. 28
  - [5.6 Discussion](05-results.md#56-discussion) — p. 34
- **[Chapter 6 · Conclusion](06-conclusion.md)** — p. 35
  - [6.1 Conclusion](06-conclusion.md#61-conclusion) — p. 35
  - [6.2 Limitations](06-conclusion.md#62-limitations) — p. 35
  - [6.3 Future Scope](06-conclusion.md#63-future-scope) — p. 35
- **[Bibliography](bibliography.md)** — p. 37
- **[Appendix](appendix.md)** — p. 39
  - [A. Project Folder Structure](appendix.md#a-project-folder-structure) — p. 39
  - [B. Installation and Running](appendix.md#b-installation-and-running) — p. 39
  - [C. LeetCode Statistics Query Used by the Fetcher](appendix.md#c-leetcode-statistics-query-used-by-the-fetcher) — p. 39

</details>
