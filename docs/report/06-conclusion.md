<sub>[← Chapter 5 · Results](05-results.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Bibliography →](bibliography.md)</sub>

# Chapter 6 · Conclusion

> 📄 Starts on **page 35** of the [PDF report](Campus_OS_Project_Report.pdf)

<details><summary><b>Sections in this chapter</b></summary>

- [6.1 Conclusion](#61-conclusion) — p. 35
- [6.2 Limitations](#62-limitations) — p. 35
- [6.3 Future Scope](#63-future-scope) — p. 35

</details>

## 6.1 Conclusion

Campus OS brings the campus placement process, skill measurement and peer learning together in one college-hosted platform. Students connect their coding profiles once and receive a transparent, capped score, refreshed every night, that drives the leaderboard, analytics, tiers and badges. Approved companies run drives with their own eligibility rules and ordered rounds, and students see why they are or are not eligible and follow every round of their applications.

Technically, the project combines Server Components and Server Actions in Next.js 15, a 28-model schema managed with Prisma on PostgreSQL 17, JWT sessions with two-layer role-based access control and a fault-tolerant scheduled integration with external APIs. All objectives listed in Chapter 1 have been met.

## 6.2 Limitations

- GeeksforGeeks has no public API, so its figures are currently estimated; CodeChef data depends on the layout of its public profile page and may break if the page changes.
- LeetCode's GraphQL endpoint is not an officially documented public API and may impose rate limits.
- Notifications are delivered inside the application only; there is no e-mail or SMS channel yet.

## 6.3 Future Scope

- Integrate official partner APIs or browser-extension based verification for platforms without public APIs.
- Add e-mail, WhatsApp and push notifications for urgent drive updates.
- Use the historical snapshots to predict placement readiness and to recommend topics and problems to each student.
- Add resume generation from verified data, interview slot booking and multi-college support with an inter-college leaderboard.

---
<sub>[← Chapter 5 · Results](05-results.md) &nbsp;·&nbsp; [📑 Contents](README.md) &nbsp;·&nbsp; [Bibliography →](bibliography.md)</sub>
