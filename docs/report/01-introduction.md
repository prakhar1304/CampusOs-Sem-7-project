<sub>[📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 2 · Literature Review →](02-literature-review.md)</sub>

# Chapter 1 · Introduction

> 📄 Starts on **page 1** of the [PDF report](Campus_OS_Project_Report.pdf)

<details><summary><b>Sections in this chapter</b></summary>

- [1.1 Background](#11-background) — p. 1
- [1.2 Motivation](#12-motivation) — p. 1
- [1.3 Overview of Campus OS](#13-overview-of-campus-os) — p. 2
- [1.4 Objectives](#14-objectives) — p. 2
- [1.5 Scope of the Project](#15-scope-of-the-project) — p. 3
- [1.6 Organisation of the Report](#16-organisation-of-the-report) — p. 3

</details>

## 1.1 Background

Campus placement is one of the most important activities of an engineering college. For a student it is usually the first step into a professional career, and for the institution the placement record directly affects its reputation, admissions and accreditation. In most colleges affiliated to CSVTU the work is handled by a Training and Placement (T&P) cell that keeps student details in spreadsheets, collects resumes over e-mail or messaging groups, forwards company requirements to eligible students and then follows the selection process of every company by phone and paper lists.

At the same time, the way students build and show their technical skill has changed. A computer science student today solves problems on LeetCode, takes part in rated contests on Codeforces and CodeChef, practises on GeeksforGeeks and HackerRank and keeps project code on GitHub. Each of these platforms keeps its own profile, rating and history, but none of them is connected to the college. As a result the T&P cell still shortlists mainly on CGPA and backlogs, while the real practical effort of a student remains scattered across five or six websites that nobody in the college looks at together.

Recruiters face a similar gap from the other side. A company visiting the campus defines its own selection rounds such as an online assessment, a technical interview, a group discussion and an HR round. After each round it shares a list of cleared candidates with the college, and the college passes the news on to students. The process is slow, error-prone and gives students very little visibility of where they stand.

## 1.2 Motivation

The idea behind this project came from observing the placement season of our own seniors. Students who were strong programmers were often unaware of openings until the last day, while the placement cell had no easy way to identify such students beyond their marks. Many students also prepare alone, without any structured peer group, and lose motivation after a few weeks. I wanted a single campus platform that measures skill continuously and fairly, makes preparation social and enjoyable, and lets the college and recruiters run the complete drive in one place.

Gamification techniques such as points, levels, badges and leaderboards have been shown to increase engagement when they are tied to meaningful activities [[10]](bibliography.md#ref-10), [[11]](bibliography.md#ref-11). Campus OS applies these ideas to real, verifiable data pulled from the coding platforms the students already use, so the score reflects genuine work rather than time spent inside the app.

## 1.3 Overview of Campus OS

**Campus OS** is a web-based campus placement, ranking and collaboration platform built with Next.js 15, TypeScript, Prisma and PostgreSQL. It offers one common login and three role-specific portals, as shown in Fig. 1.1. Students connect their coding profiles and earn points; the college administrator verifies achievements, manages students and approves companies; and approved companies create placement drives with their own ordered rounds and evaluate candidates round by round. Every important event produces an in-app notification for the people concerned.

<p align="center"><img src="figures/fig_overview.png" alt="Stakeholders served by Campus OS through one login and three portals" width="85%"></p>
<p align="center"><b>Fig. 1.1</b> Stakeholders served by Campus OS through one login and three portals</p>

## 1.4 Objectives

The main objectives of the project are listed below.

- To build a single platform with one login and role-based access control for students, the college placement cell and recruiting companies.
- To fetch statistics from GitHub, LeetCode, Codeforces, CodeChef, GeeksforGeeks and HackerRank automatically and convert them into a transparent, capped points score.
- To rank students college-wide and within branch and batch, and to show personal analytics such as points trend, rank trend, skill radar and batch comparison.
- To automate eligibility checking for placement drives on CGPA, backlogs, branch, batch and minimum points, and to let companies run custom multi-round selection pipelines.
- To encourage peer learning through study groups, peer-to-peer quiz challenges, a question-and-answer forum and personal problem-sheet trackers.
- To give the placement cell tools for verification, analytics, result publication, announcements and scheduled data synchronisation.

## 1.5 Scope of the Project

The project covers the complete placement workflow inside one college: student registration with a college e-mail address, profile building, skill measurement, drive creation, application, round-wise evaluation, selection and result communication. It also covers academic result publication by the college and the social features that support preparation. Campus OS is designed for a single institution and is deployed on the college's own server, with the allowed e-mail domain (by default `@rungta.com`) configurable by the administrator.

Video interviews, online proctored examinations, payment handling and a native mobile application are outside the present scope. The platform records the outcome of an online assessment or an AI interview entered by the company, but it does not conduct those tests itself.

## 1.6 Organisation of the Report

Chapter 2 reviews existing placement tools, coding platforms, gamification studies and security practices, and identifies the research gap. Chapter 3 states the problem and lists the functional, non-functional, hardware and software requirements along with the feasibility study. Chapter 4 explains the methodology: architecture, UML and data-flow models, database design, the points formulae and the important algorithms. Chapter 5 presents testing and results with screenshots, and Chapter 6 concludes the report with limitations and future scope. The bibliography and appendix follow.

---
<sub>[📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 2 · Literature Review →](02-literature-review.md)</sub>
