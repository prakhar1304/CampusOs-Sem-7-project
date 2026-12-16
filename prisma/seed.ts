/* Seeds Campus OS with realistic demo data. Run: npm run db:seed (wipes existing data). */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SHEET_TEMPLATES, QUIZ_BANK } from "./data";
import { estimateStats, type PlatformKey } from "../lib/platforms";
import { recomputePoints, suggestedAchievementPoints } from "../lib/points";
import { rng, hashString } from "../lib/utils";

const db = new PrismaClient();
const R = rng(20261210);
const pick = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)];
const between = (a: number, b: number) => a + (b - a) * R();
const int = (a: number, b: number) => Math.round(between(a, b));
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000);
const daysAhead = (n: number) => new Date(Date.now() + n * 86400000);
const shuffle = <T,>(a: T[]) => {
  const c = [...a];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
};

const NAMES = [
  "Aarav Sharma", "Ananya Verma", "Rohan Sahu", "Priya Dewangan", "Aditya Agrawal", "Sneha Tiwari", "Karan Patel", "Riya Gupta", "Vikas Yadav", "Neha Sinha",
  "Harsh Chandrakar", "Pooja Sahu", "Ankit Jain", "Shruti Mishra", "Yash Thakur", "Kavya Nair", "Rahul Verma", "Ishita Pandey", "Manish Kumar", "Tanvi Joshi",
  "Saurabh Dubey", "Divya Rao", "Abhishek Singh", "Nikita Soni", "Aman Bhatt", "Simran Kaur", "Deepak Netam", "Muskan Agrawal", "Gaurav Tripathi", "Aditi Shukla",
  "Prateek Chandra", "Khushi Jaiswal", "Rajat Banjare", "Sakshi Pandey", "Vivek Patel", "Payal Sahu", "Tushar Rathore", "Megha Kashyap", "Arjun Mehta", "Bhavna Dewangan",
  "Shivam Gupta", "Anjali Verma", "Kunal Sharma", "Pallavi Singh", "Nitin Sahu", "Rashmi Tiwari", "Akash Yadav", "Jyoti Patel", "Mohit Agarwal", "Swati Mishra",
  "Sahil Khan", "Ayesha Siddiqui", "Varun Nair", "Tanya Bhardwaj", "Ritesh Chandrakar", "Komal Thakur", "Siddharth Rao", "Nandini Joshi", "Uday Sinha", "Preeti Yadav",
];
const BRANCH_WEIGHTS = ["CSE", "CSE", "CSE", "CSE", "IT", "IT", "AIML", "AIML", "DS", "ECE", "EE", "ME"];

async function wipe() {
  const tables = [
    "notification", "announcement", "groupProblemSolve", "groupProblem", "groupMessage", "groupMember", "group",
    "forumVote", "forumAnswer", "forumQuestion", "challenge", "quizQuestion", "sheetProblem", "sheet", "sheetTemplate",
    "resultEntry", "resultSet", "roundResult", "application", "round", "drive", "company", "achievement",
    "pointsSnapshot", "platformAccount", "studentProfile", "user", "setting",
  ] as const;
  for (const t of tables) await (db as any)[t].deleteMany();
}

async function main() {
  console.log("Wiping old data…");
  await wipe();

  await db.setting.createMany({
    data: [
      { key: "allowedDomains", value: "rungta.com" },
      { key: "collegeName", value: "Rungta College of Engineering & Technology" },
      { key: "syncCron", value: "0 2 * * *" },
      { key: "syncEnabled", value: "true" },
    ],
  });

  // ── static content
  for (const t of SHEET_TEMPLATES) await db.sheetTemplate.create({ data: { ...t, problems: t.problems } });
  await db.quizQuestion.createMany({ data: QUIZ_BANK.map((q) => ({ ...q, difficulty: q.difficulty ?? "MEDIUM" })) });

  // ── admins
  const adminPw = await bcrypt.hash("Admin@123", 10);
  const admin = await db.user.create({ data: { email: "admin@rungta.com", name: "Dr. Meera Shrivastava", role: "ADMIN", passwordHash: adminPw } });
  await db.user.create({ data: { email: "tpo@rungta.com", name: "Rakesh Tiwari (TPO)", role: "ADMIN", passwordHash: adminPw } });

  // ── students
  console.log("Creating students…");
  const studentPw = await bcrypt.hash("Student@123", 10);
  const counters: Record<string, number> = {};
  const students: { id: string; userId: string; name: string; branch: string; batch: number; skill: number; cgpa: number }[] = [];
  for (let i = 0; i < NAMES.length; i++) {
    const name = NAMES[i];
    const [first, last] = name.toLowerCase().split(" ");
    const branch = i === 0 ? "CSE" : pick(BRANCH_WEIGHTS);
    const batch = i === 0 ? 2027 : R() < 0.78 ? 2027 : 2028;
    const key = `${batch}${branch}`;
    counters[key] = (counters[key] ?? 0) + 1;
    const rollNo = `RCET${String(batch - 4).slice(2)}${branch}${String(counters[key]).padStart(3, "0")}`;
    const skill = i === 0 ? 0.72 : R();
    const cgpa = Math.round(Math.min(9.8, 6 + skill * 2.6 + between(-0.5, 0.7)) * 100) / 100;
    const backlogs = cgpa < 6.8 && R() < 0.5 ? int(1, 2) : 0;
    const user = await db.user.create({
      data: {
        email: `${first}.${last}@rungta.com`,
        name,
        role: "STUDENT",
        passwordHash: studentPw,
        createdAt: daysAgo(int(60, 120)),
        lastLoginAt: daysAgo(int(0, 6)),
        student: {
          create: {
            rollNo,
            enrollmentNo: `BK${int(4000, 9999)}${int(100, 999)}`,
            branch,
            batch,
            semester: batch === 2027 ? 7 : 5,
            section: pick(["A", "B", "C"]),
            cgpa,
            backlogs,
            phone: `+91 9${int(100000000, 999999999)}`,
            headline: pick(["Aspiring SDE · DSA enthusiast", "Full-stack developer in the making", "ML & data nerd", "Competitive programmer", "Backend + cloud learner", "Android dev · open source", "Building cool things with React"]),
            bio: "Learning in public, one problem at a time.",
            linkedinUrl: `https://www.linkedin.com/in/${first}-${last}`,
            avatarHue: hashString(name) % 360,
            streakDays: i === 0 ? 12 : int(0, 25),
            lastActiveAt: daysAgo(int(0, 3)),
            createdAt: daysAgo(int(60, 120)),
          },
        },
      },
      include: { student: true },
    });
    students.push({ id: user.student!.id, userId: user.id, name, branch, batch, skill, cgpa });
  }
  const demo = students[0];

  // ── platforms (stable estimates for seeded demo profiles; live data replaces them on refresh)
  console.log("Connecting platforms…");
  for (const s of students) {
    const [first, last] = s.name.toLowerCase().split(" ");
    const handle = `${first}${last.slice(0, 3)}${hashString(s.name) % 97}`;
    const chosen: PlatformKey[] = ["GITHUB", "LEETCODE"];
    if (s.skill > 0.3 || R() < 0.4) chosen.push("CODEFORCES");
    if (R() < 0.6) chosen.push("CODECHEF");
    if (R() < 0.5) chosen.push("GFG");
    if (R() < 0.35) chosen.push("HACKERRANK");
    for (const p of chosen) {
      const connectedAt = daysAgo(int(20, 90));
      await db.platformAccount.create({ data: { studentId: s.id, platform: p, username: handle, stats: estimateStats(p, handle, connectedAt) as any, lastSynced: daysAgo(R() * 1), createdAt: connectedAt } });
    }
  }

  // ── achievements
  console.log("Adding achievements…");
  const ACH = [
    { title: "Smart India Hackathon — Grand Finale", category: "HACKATHON", level: "NATIONAL", position: "Winner" },
    { title: "Smart India Hackathon — Internal round", category: "HACKATHON", level: "COLLEGE", position: "Finalist" },
    { title: "AWS Certified Cloud Practitioner", category: "CERTIFICATION", level: "INTERNATIONAL", position: null },
    { title: "Google Cloud Digital Leader", category: "CERTIFICATION", level: "INTERNATIONAL", position: null },
    { title: "Summer Intern — Web Development @ local startup", category: "INTERNSHIP", level: "STATE", position: null },
    { title: "Hacktoberfest 2026 — 4 PRs merged", category: "OPEN_SOURCE", level: "INTERNATIONAL", position: "Completed" },
    { title: "CodeChef Starters — Top 500 (Div 3)", category: "COMPETITION", level: "NATIONAL", position: "Top 500" },
    { title: "IEEE paper — Crop disease detection with CNNs", category: "PUBLICATION", level: "INTERNATIONAL", position: null },
    { title: "CG State Tech Fest — Coding contest", category: "COMPETITION", level: "STATE", position: "Runner-up" },
    { title: "NPTEL — Data Structures & Algorithms (Elite)", category: "CERTIFICATION", level: "NATIONAL", position: "Elite + Silver" },
    { title: "Rungta TechFest Hackathon", category: "HACKATHON", level: "COLLEGE", position: "Winner" },
    { title: "Oracle Java SE Foundations", category: "CERTIFICATION", level: "INTERNATIONAL", position: null },
  ];
  for (const s of students) {
    const n = s === demo ? 4 : int(0, 3 + Math.round(s.skill * 2));
    for (const a of shuffle(ACH).slice(0, n)) {
      const status = s === demo ? (a.category === "INTERNSHIP" ? "PENDING" : "VERIFIED") : R() < 0.7 ? "VERIFIED" : R() < 0.7 ? "PENDING" : "REJECTED";
      const pts = suggestedAchievementPoints(a.category, a.level, a.position);
      await db.achievement.create({
        data: {
          studentId: s.id,
          ...a,
          description: "Certificate and details attached in the proof link.",
          proofUrl: "https://drive.google.com/file/d/example/view",
          date: daysAgo(int(20, 400)),
          status,
          points: status === "VERIFIED" ? pts : 0,
          reviewedAt: status === "PENDING" ? null : daysAgo(int(1, 15)),
          reviewNote: status === "REJECTED" ? "Proof link is not accessible. Please re-upload." : null,
        },
      });
    }
  }

  // ── sheets
  console.log("Creating sheets…");
  const templates = await db.sheetTemplate.findMany();
  for (const s of students) {
    const count = s === demo ? 3 : R() < 0.8 ? int(1, 2) : 0;
    for (const t of shuffle(templates).slice(0, count)) {
      const probs = t.problems as any[];
      const doneRatio = Math.min(0.95, s.skill * 0.9 + between(0, 0.25));
      await db.sheet.create({
        data: {
          ownerId: s.id,
          name: t.name,
          source: t.slug,
          color: t.color,
          createdAt: daysAgo(int(20, 70)),
          problems: {
            create: probs.map((p, i) => {
              const solved = R() < doneRatio;
              return { ...p, order: i, status: solved ? (R() < 0.12 ? "REVISIT" : "SOLVED") : "TODO", solvedAt: solved ? daysAgo(int(0, 45)) : null };
            }),
          },
        },
      });
    }
  }
  // a custom sheet for the demo student
  await db.sheet.create({
    data: {
      ownerId: demo.id,
      name: "Amazon OA prep (my list)",
      source: "CUSTOM",
      color: "#fde68a",
      problems: {
        create: [
          { title: "LRU Cache", url: "https://leetcode.com/problems/lru-cache/", topic: "Design", difficulty: "MEDIUM", order: 0, status: "SOLVED", solvedAt: daysAgo(3) },
          { title: "Rotting Oranges", url: "https://leetcode.com/problems/rotting-oranges/", topic: "Graphs", difficulty: "MEDIUM", order: 1, status: "SOLVED", solvedAt: daysAgo(2) },
          { title: "Word Ladder", url: "https://leetcode.com/problems/word-ladder/", topic: "Graphs", difficulty: "HARD", order: 2, status: "REVISIT" },
          { title: "Merge k Sorted Lists", url: "https://leetcode.com/problems/merge-k-sorted-lists/", topic: "Heap", difficulty: "HARD", order: 3, status: "TODO" },
          { title: "Top K Frequent Elements", url: "https://leetcode.com/problems/top-k-frequent-elements/", topic: "Heap", difficulty: "MEDIUM", order: 4, status: "TODO" },
        ],
      },
    },
  });

  // ── groups
  console.log("Creating groups, Q&A and challenges…");
  const GROUPS = [
    { name: "Graph Grinders", topic: "DSA", description: "Daily graph problem + weekend mock contest." },
    { name: "DBMS Crash Squad", topic: "DBMS", description: "Revising SQL & normalization before placement season." },
    { name: "Web Dev Builders", topic: "WEB", description: "Building a full-stack project together, one feature a week." },
    { name: "DP Dojo", topic: "DSA", description: "Only dynamic programming. Every. Single. Day." },
  ];
  for (let gi = 0; gi < GROUPS.length; gi++) {
    const owner = gi === 0 ? demo : pick(students);
    const members = [owner, ...shuffle(students.filter((x) => x !== owner)).slice(0, int(3, 7))];
    if (gi === 1 && !members.includes(demo)) members.push(demo);
    const g = await db.group.create({
      data: {
        ...GROUPS[gi],
        joinCode: `${GROUPS[gi].name.slice(0, 3).toUpperCase()}${int(100, 999)}`,
        ownerId: owner.id,
        targetDate: daysAhead(int(10, 40)),
        createdAt: daysAgo(int(10, 30)),
        members: { create: members.map((m) => ({ studentId: m.id, role: m === owner ? "OWNER" : "MEMBER", joinedAt: daysAgo(int(1, 10)) })) },
      },
    });
    const pool = gi === 1 ? (templates.find((t) => t.slug === "sql-50")!.problems as any[]) : (templates.find((t) => t.slug === "striver-a2z")!.problems as any[]).filter((p: any) => (gi === 0 ? p.topic === "Graphs" : gi === 3 ? p.topic === "Dynamic Programming" : true));
    for (const p of pool.slice(0, 6)) {
      const prob = await db.groupProblem.create({ data: { groupId: g.id, title: p.title, url: p.url, difficulty: p.difficulty, addedById: pick(members).id, createdAt: daysAgo(int(1, 9)) } });
      for (const m of members) if (R() < 0.55) await db.groupProblemSolve.create({ data: { problemId: prob.id, studentId: m.id, solvedAt: daysAgo(int(0, 7)) } });
    }
    const msgs = ["Solved today's one in O(V+E) 🎉", "Can someone explain the multi-source BFS part?", "Let's do a mock contest on Sunday 7 PM", "Pushed my notes to the group drive", "Stuck on the edge case with empty input 😅", "Who's up for a duel on this topic?"];
    for (let k = 0; k < 5; k++) await db.groupMessage.create({ data: { groupId: g.id, studentId: pick(members).id, body: msgs[k], createdAt: daysAgo(5 - k) } });
  }

  // ── forum
  const FORUM = [
    { title: "Why is Dijkstra wrong with negative edges?", subject: "DSA", tags: ["graphs", "shortest-path"], body: "I get that it fails, but can someone show a tiny counter-example?" },
    { title: "Difference between 3NF and BCNF in simple words?", subject: "DBMS", tags: ["normalization"], body: "Every explanation online uses the same example. Need a clearer intuition before the internal exam." },
    { title: "How do I prepare for an AI interview round?", subject: "APTITUDE", tags: ["placements", "interview"], body: "TechNova has an 'AI round' in their process. What should I expect?" },
    { title: "useEffect running twice in development — bug?", subject: "WEB", tags: ["react"], body: "My API is called twice on mount. Is my code wrong?" },
    { title: "Best way to revise OS for placements in 1 week?", subject: "OS", tags: ["revision"], body: "Which topics give the most return — scheduling, deadlocks, paging?" },
  ];
  const ANSWERS = [
    "Take A→B (1), A→C (4), C→B (−5). Dijkstra finalizes B at 1, but A→C→B is −1. Once a node is popped it's never revisited, so negative edges break the greedy choice.",
    "Think of it like this: 3NF allows a non-key attribute to determine part of a candidate key; BCNF does not — every determinant must be a superkey.",
    "Usually it's a recorded/automated interview: 2–3 technical questions + behavioural. Practise explaining your projects out loud in 2 minutes.",
    "That's React StrictMode in dev — it mounts, unmounts and mounts again to catch side-effect bugs. It won't happen in production.",
    "Day 1–2 process & scheduling, 3 deadlocks, 4–5 memory/paging, 6 file systems, 7 PYQs. Focus on numericals.",
  ];
  for (let i = 0; i < FORUM.length; i++) {
    const author = i === 2 ? demo : pick(students);
    const fq = await db.forumQuestion.create({ data: { ...FORUM[i], authorId: author.id, views: int(10, 120), createdAt: daysAgo(int(1, 20)) } });
    const answerer = pick(students.filter((s) => s !== author));
    const accepted = i !== 2 && R() < 0.7;
    const a = await db.forumAnswer.create({ data: { questionId: fq.id, authorId: answerer.id, body: ANSWERS[i], accepted, createdAt: daysAgo(int(0, 5)) } });
    if (accepted) await db.forumQuestion.update({ where: { id: fq.id }, data: { solved: true } });
    for (const v of shuffle(students).slice(0, int(1, 8))) if (v.id !== answerer.id) await db.forumVote.create({ data: { answerId: a.id, studentId: v.id } }).catch(() => {});
  }

  // ── challenges
  const bank = await db.quizQuestion.findMany();
  const qs = (subject: string, n = 5) => shuffle(bank.filter((b) => b.subject === subject)).slice(0, n).map((b) => ({ question: b.question, options: b.options, answerIndex: b.answerIndex, explanation: b.explanation }));
  for (let i = 0; i < 40; i++) {
    const [a, b] = shuffle(students).slice(0, 2);
    const subject = pick(["DSA", "DBMS", "OS", "CN", "OOP", "APTITUDE"]);
    const sa = int(1, 5), sb = int(1, 5);
    const ta = int(30000, 90000), tb = int(30000, 90000);
    await db.challenge.create({ data: { mode: "DUEL", subject, challengerId: a.id, opponentId: b.id, questions: qs(subject), status: "COMPLETED", challengerScore: sa, opponentScore: sb, challengerTime: ta, opponentTime: tb, winnerId: sa === sb ? (ta < tb ? a.id : b.id) : sa > sb ? a.id : b.id, createdAt: daysAgo(int(2, 30)), completedAt: daysAgo(int(0, 2)) } });
  }
  const rival = students[1];
  await db.challenge.create({ data: { mode: "DUEL", subject: "DSA", challengerId: rival.id, opponentId: demo.id, questions: qs("DSA"), message: "Graphs week — let's see who actually revised 😤", status: "ACTIVE", challengerScore: 4, challengerTime: 52000, createdAt: daysAgo(0.3) } });
  await db.challenge.create({ data: { mode: "DUEL", subject: "DBMS", challengerId: demo.id, opponentId: students[2].id, questions: qs("DBMS"), status: "COMPLETED", challengerScore: 5, opponentScore: 3, challengerTime: 41000, opponentTime: 63000, winnerId: demo.id, createdAt: daysAgo(4), completedAt: daysAgo(3) } });
  await db.challenge.create({ data: { mode: "CUSTOM", subject: "OS", challengerId: students[3].id, opponentId: demo.id, message: "Made these from today's OS lecture — try them!", questions: [
    { question: "Which page replacement algorithm suffers from Belady's anomaly?", options: ["LRU", "FIFO", "Optimal", "Clock"], answerIndex: 1 },
    { question: "A process in the 'ready' state is waiting for:", options: ["I/O", "CPU", "Memory", "A signal"], answerIndex: 1 },
    { question: "Context switch is performed by the:", options: ["Compiler", "Dispatcher", "Loader", "Linker"], answerIndex: 1 },
  ], status: "ACTIVE", createdAt: daysAgo(1) } });

  // ── companies, drives, rounds, applications
  console.log("Creating companies and drives…");
  const companyPw = "Company@123";
  const companyHash = await bcrypt.hash(companyPw, 10);
  const COMPANIES = [
    { name: "TechNova Solutions", industry: "Product / SaaS", website: "https://technova.example.com", contactName: "Priya Mehta", contactEmail: "hr@technova.io", logoColor: "#2555fb" },
    { name: "Quantiva Analytics", industry: "Data & AI", website: "https://quantiva.example.com", contactName: "Rahul Bansal", contactEmail: "campus@quantiva.ai", logoColor: "#6c5ce7" },
    { name: "CloudNest Systems", industry: "Cloud Infrastructure", website: "https://cloudnest.example.com", contactName: "Sana Qureshi", contactEmail: "talent@cloudnest.dev", logoColor: "#0ea5e9" },
    { name: "ByteForge Labs", industry: "IT Services", website: "https://byteforge.example.com", contactName: "Vikram Joshi", contactEmail: "careers@byteforge.in", logoColor: "#ff8503" },
    { name: "FinEdge Technologies", industry: "FinTech", website: "https://finedge.example.com", contactName: "Neha Kapoor", contactEmail: "hiring@finedge.tech", logoColor: "#00b370" },
    { name: "MediSync Health", industry: "HealthTech", website: "https://medisync.example.com", contactName: "Arjun Rao", contactEmail: "jobs@medisync.health", logoColor: "#ef4444" },
  ];
  const companies = [] as { id: string; userId: string; name: string }[];
  for (const c of COMPANIES) {
    const u = await db.user.create({ data: { email: c.contactEmail, name: c.contactName, role: "COMPANY", passwordHash: companyHash, createdAt: daysAgo(int(30, 60)) } });
    const co = await db.company.create({ data: { ...c, userId: u.id, status: "APPROVED", initialPassword: companyPw, approvedAt: daysAgo(int(25, 55)), description: `${c.name} hires engineers who love building things.`, createdAt: daysAgo(int(30, 60)) } });
    companies.push({ id: co.id, userId: u.id, name: c.name });
  }
  await db.company.create({ data: { name: "Orbitly AI", industry: "Generative AI", website: "https://orbitly.example.com", contactName: "Kabir Malhotra", contactEmail: "people@orbitly.ai", description: "Hiring ML interns and backend engineers.", logoColor: "#ff08a7", createdAt: daysAgo(1) } });
  await db.company.create({ data: { name: "Zentrix Software", industry: "Enterprise Software", website: "https://zentrix.example.com", contactName: "Ritu Saxena", contactEmail: "campus@zentrix.co", description: "Looking for QA engineers and Java developers.", logoColor: "#f59e0b", createdAt: daysAgo(2) } });

  type RoundDef = { name: string; type: string; maxScore?: number; passScore?: number };
  const DRIVES: { company: number; title: string; role: string; jobType: string; ctc: number; location: string; minCgpa: number; maxBacklogs: number; branches: string[]; minPoints: number; skills: string[]; openings: number; deadline: Date; phase: "open" | "process" | "done"; rounds: RoundDef[] }[] = [
    { company: 0, title: "SDE-1 (2027 batch)", role: "Software Development Engineer", jobType: "FULL_TIME", ctc: 12, location: "Bengaluru", minCgpa: 7, maxBacklogs: 0, branches: ["CSE", "IT", "AIML", "DS"], minPoints: 1800, skills: ["DSA", "Java/C++", "System design basics"], openings: 4, deadline: daysAgo(12), phase: "process",
      rounds: [{ name: "Online Assessment", type: "ASSESSMENT", passScore: 60 }, { name: "QA Testing Round", type: "QA_TEST", passScore: 50 }, { name: "AI Interview", type: "AI_ROUND", passScore: 60 }, { name: "Technical Interview", type: "TECHNICAL", passScore: 60 }, { name: "HR Interview", type: "HR", passScore: 50 }] },
    { company: 1, title: "Data Analyst Intern", role: "Data Analyst Intern", jobType: "INTERNSHIP", ctc: 30, location: "Remote", minCgpa: 6.5, maxBacklogs: 1, branches: [], minPoints: 1200, skills: ["SQL", "Python", "Excel"], openings: 6, deadline: daysAhead(9), phase: "open",
      rounds: [{ name: "SQL Assessment", type: "ASSESSMENT", passScore: 55 }, { name: "AI Interview", type: "AI_ROUND", passScore: 60 }, { name: "Case Study + HR", type: "HR", passScore: 50 }] },
    { company: 2, title: "Cloud Support Engineer", role: "Associate Cloud Engineer", jobType: "FULL_TIME", ctc: 7.5, location: "Hyderabad", minCgpa: 6.5, maxBacklogs: 0, branches: ["CSE", "IT", "ECE"], minPoints: 1300, skills: ["Linux", "Networking", "AWS"], openings: 5, deadline: daysAgo(40), phase: "done",
      rounds: [{ name: "Aptitude + Networking MCQ", type: "ASSESSMENT", passScore: 50 }, { name: "Technical Interview", type: "TECHNICAL", passScore: 60 }, { name: "HR Interview", type: "HR", passScore: 50 }] },
    { company: 3, title: "Graduate Engineer Trainee", role: "GET — Software", jobType: "FULL_TIME", ctc: 4.5, location: "Pune / Raipur", minCgpa: 6, maxBacklogs: 1, branches: [], minPoints: 0, skills: ["Programming fundamentals", "Communication"], openings: 15, deadline: daysAhead(4), phase: "open",
      rounds: [{ name: "Aptitude Test", type: "ASSESSMENT", passScore: 50 }, { name: "Group Discussion", type: "GROUP_DISCUSSION", passScore: 50 }, { name: "Technical + HR", type: "TECHNICAL", passScore: 50 }] },
    { company: 4, title: "Backend Engineer (Java)", role: "Backend Engineer", jobType: "FULL_TIME", ctc: 10, location: "Gurugram", minCgpa: 7.5, maxBacklogs: 0, branches: ["CSE", "IT"], minPoints: 2100, skills: ["Java", "Spring Boot", "SQL"], openings: 2, deadline: daysAgo(20), phase: "process",
      rounds: [{ name: "Coding Assessment", type: "ASSESSMENT", passScore: 65 }, { name: "QA / Debugging Round", type: "QA_TEST", passScore: 60 }, { name: "Technical Interview", type: "TECHNICAL", passScore: 65 }, { name: "HR Interview", type: "HR", passScore: 50 }] },
    { company: 5, title: "QA Automation Intern", role: "QA Automation Intern", jobType: "INTERNSHIP", ctc: 20, location: "Bhilai", minCgpa: 6, maxBacklogs: 2, branches: [], minPoints: 1000, skills: ["Testing", "Selenium", "Python"], openings: 4, deadline: daysAhead(15), phase: "open",
      rounds: [{ name: "QA Testing Round", type: "QA_TEST", passScore: 50 }, { name: "AI Interview", type: "AI_ROUND", passScore: 55 }, { name: "HR Interview", type: "HR", passScore: 50 }] },
    { company: 0, title: "Frontend Intern (6 months + PPO)", role: "Frontend Engineer Intern", jobType: "INTERNSHIP_PPO", ctc: 40, location: "Bengaluru (Hybrid)", minCgpa: 7, maxBacklogs: 0, branches: ["CSE", "IT", "AIML", "DS"], minPoints: 1700, skills: ["React", "TypeScript", "CSS"], openings: 3, deadline: daysAhead(20), phase: "open",
      rounds: [{ name: "Take-home Assignment", type: "ASSESSMENT", passScore: 60 }, { name: "AI Interview", type: "AI_ROUND", passScore: 60 }, { name: "Technical Interview", type: "TECHNICAL", passScore: 60 }] },
  ];

  const studentRows = await db.studentProfile.findMany();
  const pointsNow = new Map<string, number>();
  for (const s of studentRows) pointsNow.set(s.id, (await recomputePoints(s.id)).total);
  const placedIds = new Set<string>();
  for (const d of DRIVES) {
    const co = companies[d.company];
    const batches = [2027];
    const drive = await db.drive.create({
      data: {
        companyId: co.id, title: d.title, role: d.role, jobType: d.jobType, ctc: d.ctc, location: d.location, minCgpa: d.minCgpa, maxBacklogs: d.maxBacklogs, branches: d.branches, batches, minPoints: d.minPoints, skills: d.skills, openings: d.openings, deadline: d.deadline,
        status: d.phase === "done" ? "COMPLETED" : d.phase === "process" ? "CLOSED" : "OPEN",
        description: `${co.name} is hiring a ${d.role}. You'll work with a small team shipping real features from week one.\n\nWhat we look for: ${d.skills.join(", ")}.\n\nSelection process: ${d.rounds.map((r) => r.name).join(" → ")}.`,
        createdAt: new Date(d.deadline.getTime() - 25 * 86400000),
        rounds: { create: d.rounds.map((r, i) => ({ name: r.name, type: r.type, order: i + 1, maxScore: r.maxScore ?? 100, passScore: r.passScore, scheduledAt: new Date(d.deadline.getTime() + (i + 1) * 3 * 86400000), description: `${r.name} for ${d.title}` })) },
      },
      include: { rounds: { orderBy: { order: "asc" } } },
    });
    const eligible = studentRows.filter((s) => s.batch === 2027 && s.cgpa >= d.minCgpa && s.backlogs <= d.maxBacklogs && (!d.branches.length || d.branches.includes(s.branch)) && (pointsNow.get(s.id) ?? 0) >= d.minPoints);
    const applicants = eligible.filter((s) => s.id === demo.id ? d.company !== 2 || true : R() < 0.65);
    for (const s of applicants) {
      if (s.id === demo.id && d.company === 5) continue; // leave one open drive un-applied for the demo
      const app = await db.application.create({ data: { driveId: drive.id, studentId: s.id, status: "APPLIED", appliedAt: new Date(d.deadline.getTime() - int(2, 20) * 86400000) } });
      if (d.phase === "open") continue;
      // progress through rounds
      const strength = Math.max(0, ((pointsNow.get(s.id) ?? 0) - 1000) / 2000) + (s.cgpa - 6) / 8;
      const reach = d.phase === "done" ? drive.rounds.length : Math.max(1, Math.min(drive.rounds.length, d.company === 4 ? 2 : 3));
      let total = 0;
      let status = "IN_PROCESS";
      let current: string | null = drive.rounds[0].id;
      for (let ri = 0; ri < drive.rounds.length; ri++) {
        const r = drive.rounds[ri];
        if (ri >= reach) {
          current = r.id;
          break;
        }
        const forceClear = s.id === demo.id;
        const score = Math.round(Math.min(98, Math.max(15, forceClear ? 72 + between(0, 20) : 30 + strength * 45 + between(-15, 22))));
        const cleared = forceClear || score >= (r.passScore ?? 50);
        await db.roundResult.create({ data: { applicationId: app.id, roundId: r.id, score, status: cleared ? "CLEARED" : "FAILED", remarks: cleared ? pick(["Strong fundamentals", "Good problem solving", "Clear communication", "Solid approach"]) : pick(["Needs more practice on DSA", "Struggled with edge cases", "Below cut-off"]), evaluatedAt: daysAgo(int(1, 10)) } });
        total += score;
        if (!cleared) {
          status = "REJECTED";
          current = r.id;
          break;
        }
        if (ri === drive.rounds.length - 1) {
          status = "SELECTED";
          current = null;
        } else current = drive.rounds[ri + 1].id;
      }
      if (status === "IN_PROCESS" && reach >= drive.rounds.length) status = "SELECTED";
      // keep the selected count realistic
      if (status === "SELECTED" && [...placedIds].length > 14) status = "REJECTED";
      await db.application.update({ where: { id: app.id }, data: { status, currentRoundId: status === "SELECTED" ? null : current, totalScore: total, offerCtc: status === "SELECTED" ? d.ctc : null } });
      if (status === "SELECTED") placedIds.add(s.id);
    }
  }
  if (placedIds.size) await db.studentProfile.updateMany({ where: { id: { in: [...placedIds] } }, data: { placed: true } });

  // ── results
  console.log("Creating results…");
  const SUBJ = ["Compiler Design", "Computer Networks", "Software Engineering", "Machine Learning", "Cloud Computing"];
  const sem6 = await db.resultSet.create({ data: { title: "Semester VI — End Semester Examination (May 2026)", semester: 6, batch: 2027, examType: "SEMESTER", subjects: SUBJ, maxMarks: 100, published: true, publishedAt: daysAgo(150) } });
  const int1 = await db.resultSet.create({ data: { title: "Semester VII — Internal Assessment I", semester: 7, batch: 2027, examType: "INTERNAL", subjects: ["Software Testing", "Information Security", "Data Mining", "Internet & Web Technology"], maxMarks: 40, published: false } });
  for (const s of studentRows.filter((x) => x.batch === 2027)) {
    const marks: Record<string, number> = {};
    for (const sub of SUBJ) marks[sub] = Math.round(Math.min(98, Math.max(28, s.cgpa * 9.5 + between(-14, 10))));
    const fail = Object.values(marks).some((m) => m < 33);
    const avg = Object.values(marks).reduce((a, b) => a + b, 0) / SUBJ.length;
    await db.resultEntry.create({ data: { resultSetId: sem6.id, studentId: s.id, marks, sgpa: Math.round(Math.min(10, avg / 9.5) * 100) / 100, status: fail ? "FAIL" : "PASS" } });
    const m2: Record<string, number> = {};
    for (const sub of int1.subjects) m2[sub] = Math.round(Math.min(40, Math.max(10, s.cgpa * 3.8 + between(-6, 4))));
    await db.resultEntry.create({ data: { resultSetId: int1.id, studentId: s.id, marks: m2, status: "PASS" } });
  }

  // ── final points + 30-day history
  console.log("Computing points and history…");
  const finals = new Map<string, number>();
  for (const s of studentRows) finals.set(s.id, (await recomputePoints(s.id)).total);
  await db.studentProfile.updateMany({ data: { lastSyncedAt: daysAgo(0.2) } });
  const days = 30;
  const series = new Map<string, number[]>();
  for (const s of studentRows) {
    const f = finals.get(s.id)!;
    const start = f * between(0.55, 0.8);
    const arr: number[] = [];
    for (let d = 0; d < days; d++) arr.push(Math.round(start + ((f - start) * d) / (days - 1) + (d < days - 1 ? between(-8, 8) : 0)));
    series.set(s.id, arr);
  }
  for (let d = 0; d < days; d++) {
    const ranked = [...series.entries()].sort((a, b) => b[1][d] - a[1][d]);
    const date = daysAgo(days - 1 - d);
    await db.pointsSnapshot.createMany({ data: ranked.map(([id, arr], idx) => ({ studentId: id, points: arr[d], rank: idx + 1, date })) });
  }

  // ── notifications & announcements
  await db.announcement.createMany({
    data: [
      { title: "Placement season 2026–27 is live", body: "All 2027-batch students must complete their Campus OS profile (platforms + achievements) by 20 December.", createdAt: daysAgo(6) },
      { title: "Mock interview week", body: "Alumni mock interviews on 18–22 December. Top 50 on the leaderboard get priority slots.", createdAt: daysAgo(2) },
    ],
  });
  const studentUsers = students.map((s) => s.userId);
  await db.notification.createMany({ data: studentUsers.map((u) => ({ userId: u, type: "ANNOUNCEMENT", title: "Mock interview week", body: "Alumni mock interviews on 18–22 December. Top 50 get priority slots.", createdAt: daysAgo(2) })) });
  await db.notification.createMany({
    data: [
      { userId: demo.userId, type: "CHALLENGE", title: "Ananya challenged you to a DSA duel ⚔️", body: "Graphs week — let's see who actually revised 😤", link: "/student/challenges", createdAt: daysAgo(0.3) },
      { userId: demo.userId, type: "APPLICATION", title: "TechNova: you cleared the QA Testing Round", body: "You're through to the AI Interview for SDE-1 (2027 batch).", link: "/student/applications", createdAt: daysAgo(1) },
      { userId: demo.userId, type: "DRIVE", title: "New drive: QA Automation Intern @ MediSync Health", body: "You're eligible — apply before the deadline.", link: "/student/openings", createdAt: daysAgo(1.5) },
      { userId: demo.userId, type: "ACHIEVEMENT", title: "Achievement verified ✅", body: "“Smart India Hackathon” was verified by the placement cell.", link: "/student/achievements", read: true, createdAt: daysAgo(4) },
      { userId: demo.userId, type: "RESULT", title: "Semester VI results released", body: "Your end-semester results are now available.", link: "/student/results", read: true, createdAt: daysAgo(150) },
    ],
  });
  await db.notification.create({ data: { userId: admin.id, type: "SYSTEM", title: "2 new company requests", body: "Orbitly AI and Zentrix Software want to recruit from campus.", link: "/admin/companies?tab=PENDING" } });
  await db.notification.create({ data: { userId: companies[0].userId, type: "SYSTEM", title: "Welcome to Campus OS", body: "Create a drive and define your rounds to start hiring.", link: "/company/drives" } });

  console.log(`\n✓ Seeded ${students.length} students, ${companies.length + 2} companies, ${DRIVES.length} drives.`);
  console.log("  Student : aarav.sharma@rungta.com / Student@123");
  console.log("  Admin   : admin@rungta.com / Admin@123");
  console.log("  Company : hr@technova.io / Company@123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
