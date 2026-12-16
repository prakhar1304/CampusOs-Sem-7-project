<sub>[← Chapter 1 · Introduction](01-introduction.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 3 · Problem Identification →](03-problem-identification.md)</sub>

# Chapter 2 · Literature Review

> 📄 Starts on **page 4** of the [PDF report](Campus_OS_Project_Report.pdf)

<details><summary><b>Sections in this chapter</b></summary>

- [2.1 Campus Placement Management Systems](#21-campus-placement-management-systems) — p. 4
- [2.2 Competitive Programming Platforms and Profile Aggregators](#22-competitive-programming-platforms-and-profile-aggregators) — p. 4
- [2.3 Gamification in Education](#23-gamification-in-education) — p. 5
- [2.4 Peer Learning and Community Q&A](#24-peer-learning-and-community-qa) — p. 5
- [2.5 Security of Web Applications](#25-security-of-web-applications) — p. 5
- [2.6 Modern Full-Stack Web Frameworks](#26-modern-full-stack-web-frameworks) — p. 6
- [2.7 Comparison of Existing Approaches and Research Gap](#27-comparison-of-existing-approaches-and-research-gap) — p. 6

</details>

This chapter studies the systems and published work related to the different parts of Campus OS, to understand which problems are already solved and where a college-centred platform can add value.

## 2.1 Campus Placement Management Systems

Most colleges begin with spreadsheets and e-mail. Some later adopt the training and placement module of a college ERP, which typically stores student records, company visits and final offers. Such modules are designed around administration rather than the student: they rarely explain eligibility, do not track a company's internal rounds, and know nothing about coding ability beyond what the student types into a form.

Commercial campus-hiring portals such as Superset [[25]](bibliography.md#ref-25) and opportunity platforms such as Unstop [[26]](bibliography.md#ref-26) provide richer workflows, including job postings, application forms and interview scheduling across many colleges. They are well suited to large recruiters and multi-campus hiring. However, they are external services operated by a third party, they treat coding skill mostly through resumes or their own assessments, and they do not offer the college a continuously updated internal ranking built from the platforms students already use.

## 2.2 Competitive Programming Platforms and Profile Aggregators

LeetCode, Codeforces and CodeChef measure problem-solving ability through solved-problem counts and contest ratings. Contest ratings on these sites belong to the Elo family of rating systems, where a participant's rating rises or falls depending on performance relative to expected performance [[19]](bibliography.md#ref-19). GitHub reflects a different dimension of skill: building and maintaining software projects. GitHub and Codeforces expose official public APIs [[17]](bibliography.md#ref-17), [[18]](bibliography.md#ref-18), LeetCode serves profile data through a GraphQL endpoint used by its own website, while CodeChef and GeeksforGeeks do not offer a stable public API.

Portfolio aggregators such as Codolio [[27]](bibliography.md#ref-27) combine several coding profiles into a single personal page. This is helpful for an individual student, but the data stays personal: it is not connected to the college's academic records, eligibility rules or placement drives, and it does not create a common ranking that a placement cell can trust and act upon.

## 2.3 Gamification in Education

Deterding et al. define gamification as the use of game design elements in non-game contexts [[10]](bibliography.md#ref-10). A widely cited review by Hamari, Koivisto and Sarsa examined empirical studies and found that gamification generally produces positive effects on motivation and engagement, but that the effects depend strongly on the context and on how meaningful the game elements are to the users [[11]](bibliography.md#ref-11). Campus OS therefore links points only to real learning outcomes, publishes every scoring rule to students and caps each source so that no single activity dominates the total.

## 2.4 Peer Learning and Community Q&A

Topping describes peer learning as students helping each other learn while also learning themselves by teaching, and reports benefits for both the helper and the helped [[12]](bibliography.md#ref-12). Online communities such as Stack Overflow have shown that a reputation system based on upvotes and accepted answers can sustain a large volume of high-quality help [[20]](bibliography.md#ref-20). Campus OS adapts these ideas at the scale of a single college through study groups with shared problem lists, a subject-wise Q&A forum with upvotes and accepted answers, and friendly peer-to-peer quiz duels.

## 2.5 Security of Web Applications

Because Campus OS stores academic data and gives different powers to students, staff and companies, its access control must be dependable. Role-Based Access Control (RBAC), formalised by Sandhu et al. [[8]](bibliography.md#ref-8), assigns permissions to roles instead of individual users, which matches the three user types of the platform. Stateless sessions are implemented with JSON Web Tokens (JWT) defined in RFC 7519 [[5]](bibliography.md#ref-5), stored in cookies [[6]](bibliography.md#ref-6) marked `httpOnly` so that client-side scripts cannot read them. Passwords are stored as bcrypt hashes, an adaptive hashing scheme designed to stay slow against brute-force attacks as hardware improves [[7]](bibliography.md#ref-7). The OWASP Top 10 [[9]](bibliography.md#ref-9) lists broken access control as the most serious web application risk, which is why Campus OS checks roles both in middleware and again inside every server action.

## 2.6 Modern Full-Stack Web Frameworks

Next.js 15 with the App Router allows pages to be written as React Server Components that run on the server and send ready HTML to the browser, while Server Actions let forms call server functions directly without writing a separate REST layer [[1]](bibliography.md#ref-1), [[2]](bibliography.md#ref-2). Prisma provides a type-safe database client generated from a declarative schema [[3]](bibliography.md#ref-3), and PostgreSQL offers a mature relational database with native support for arrays and JSON columns [[4]](bibliography.md#ref-4), both of which Campus OS uses for drive eligibility lists and cached platform statistics.

## 2.7 Comparison of Existing Approaches and Research Gap

Table 2.1 compares the main categories of existing solutions with the proposed system on the features that matter to a college placement cell.

**Table 2.1** Comparison of existing approaches with Campus OS

| Feature | Spreadsheet / ERP module | Placement SaaS portal | Coding platforms | Profile aggregator | Campus OS |
|---|---|---|---|---|---|
| One login for students, college and companies | No | Yes | No | No | Yes |
| Live multi-platform coding score | No | No | Own site only | Yes | Yes |
| College / branch / batch leaderboard | No | No | No | No | Yes |
| Automatic eligibility check with reasons | Partial | Partial | No | No | Yes |
| Company-defined ordered rounds and scores | No | Yes | No | No | Yes |
| Peer learning (groups, duels, Q&A) | No | No | Partial | No | Yes |
| Gamification (tiers, badges, streaks) | No | No | Partial | Partial | Yes |
| Hosted and controlled by the college | Yes | No | No | No | Yes |

The review shows that each existing approach solves one part of the problem. Administrative tools manage records but ignore skill; coding platforms measure skill but know nothing about the college; hiring portals manage applications but are external and generic. No reviewed solution combines verified multi-platform skill data, college-level ranking, automatic eligibility, company-run multi-round pipelines and peer learning in a single system owned by the college. Campus OS is designed to fill this gap.

---
<sub>[← Chapter 1 · Introduction](01-introduction.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Chapter 3 · Problem Identification →](03-problem-identification.md)</sub>
