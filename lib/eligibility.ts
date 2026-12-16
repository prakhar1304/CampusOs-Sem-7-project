type StudentLike = { cgpa: number; backlogs: number; branch: string; batch: number; points: number };
type DriveLike = { minCgpa: number; maxBacklogs: number; branches: string[]; batches: number[]; minPoints: number; deadline: Date; status: string };

export function checkEligibility(s: StudentLike, d: DriveLike) {
  const checks = [
    { label: `CGPA ≥ ${d.minCgpa}`, ok: s.cgpa >= d.minCgpa, yours: s.cgpa.toFixed(2) },
    { label: `Backlogs ≤ ${d.maxBacklogs}`, ok: s.backlogs <= d.maxBacklogs, yours: String(s.backlogs) },
    { label: d.branches.length ? `Branch: ${d.branches.join(", ")}` : "Any branch", ok: !d.branches.length || d.branches.includes(s.branch), yours: s.branch },
    { label: d.batches.length ? `Batch: ${d.batches.join(", ")}` : "Any batch", ok: !d.batches.length || d.batches.includes(s.batch), yours: String(s.batch) },
    { label: `Campus OS points ≥ ${d.minPoints}`, ok: s.points >= d.minPoints, yours: String(s.points) },
  ];
  const open = d.status === "OPEN" && new Date(d.deadline).getTime() >= Date.now();
  const eligible = checks.every((c) => c.ok);
  return { eligible, open, canApply: eligible && open, checks, failed: checks.filter((c) => !c.ok) };
}
