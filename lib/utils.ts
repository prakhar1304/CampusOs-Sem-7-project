import clsx, { type ClassValue } from "clsx";

export const cn = (...v: ClassValue[]) => clsx(v);

export const BRANCHES = ["CSE", "IT", "AIML", "DS", "ECE", "EE", "ME", "CE"] as const;
export const BRANCH_NAMES: Record<string, string> = {
  CSE: "Computer Science",
  IT: "Information Technology",
  AIML: "AI & Machine Learning",
  DS: "Data Science",
  ECE: "Electronics & Comm.",
  EE: "Electrical",
  ME: "Mechanical",
  CE: "Civil",
};

export const SUBJECTS = ["DSA", "DBMS", "OS", "CN", "OOP", "JAVA", "PYTHON", "WEB", "ML", "APTITUDE"] as const;
export const SUBJECT_NAMES: Record<string, string> = {
  DSA: "Data Structures & Algorithms",
  DBMS: "Database Systems",
  OS: "Operating Systems",
  CN: "Computer Networks",
  OOP: "Object Oriented Programming",
  JAVA: "Java",
  PYTHON: "Python",
  WEB: "Web Development",
  ML: "Machine Learning",
  APTITUDE: "Aptitude & Reasoning",
};

export const ROUND_TYPES: Record<string, string> = {
  ASSESSMENT: "Online Assessment",
  QA_TEST: "QA Testing",
  AI_ROUND: "AI Interview",
  TECHNICAL: "Technical Interview",
  GROUP_DISCUSSION: "Group Discussion",
  HR: "HR Interview",
  OTHER: "Other",
};

export const ACHIEVEMENT_CATEGORIES: Record<string, string> = {
  HACKATHON: "Hackathon",
  CERTIFICATION: "Certification",
  INTERNSHIP: "Internship",
  COMPETITION: "Competition",
  PUBLICATION: "Publication",
  OPEN_SOURCE: "Open Source",
  OTHER: "Other",
};

export function formatDate(d: Date | string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", opts);
}

export function formatDateTime(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function timeAgo(d: Date | string) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(d);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(b, (x) => chars[x % chars.length]).join("");
}

export function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}
export function num(fd: FormData, key: string, fallback = 0) {
  const v = Number(str(fd, key));
  return Number.isFinite(v) && str(fd, key) !== "" ? v : fallback;
}

export function ctcLabel(ctc: number, jobType: string) {
  return jobType === "INTERNSHIP" ? `₹${ctc}k/month` : `₹${ctc} LPA`;
}
