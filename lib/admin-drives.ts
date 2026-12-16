// Helpers for summarising a drive's hiring pipeline in the admin portal.
type RoundLite = { id: string; name: string; order: number };
type AppLite = { status: string; currentRoundId: string | null; roundResults?: { roundId: string; status: string }[] };

export function pipelineSummary(rounds: RoundLite[], apps: AppLite[], driveStatus: string) {
  const sorted = [...rounds].sort((a, b) => a.order - b.order);
  const perRound = sorted.map((r) => {
    const active = apps.filter((a) => a.status === "IN_PROCESS" && a.currentRoundId === r.id).length;
    const cleared = apps.filter((a) => a.roundResults?.some((x) => x.roundId === r.id && x.status === "CLEARED")).length;
    const failed = apps.filter((a) => a.roundResults?.some((x) => x.roundId === r.id && x.status === "FAILED")).length;
    return { ...r, active, cleared, failed, reached: active + cleared + failed };
  });
  const applied = apps.filter((a) => a.status === "APPLIED").length;
  const selected = apps.filter((a) => a.status === "SELECTED").length;
  const rejected = apps.filter((a) => a.status === "REJECTED").length;
  const inProcess = apps.filter((a) => a.status === "IN_PROCESS").length;
  let stage: string;
  if (driveStatus === "COMPLETED") stage = "Completed";
  else if (inProcess > 0) {
    const top = perRound.reduce((best, r) => (r.active > best.active ? r : best), perRound[0]);
    stage = `Round ${top.order}: ${top.name}`;
  } else if (selected > 0 && applied === 0) stage = "Offers released";
  else if (driveStatus === "OPEN") stage = "Accepting applications";
  else stage = apps.length ? "Shortlisting" : "No applicants";
  return { perRound, applied, selected, rejected, inProcess, total: apps.length, stage };
}
