import { BRANCHES, BRANCH_NAMES } from "@/lib/utils";
import { RoundBuilder, type RoundDraft } from "./RoundBuilder";

export type DriveDefaults = {
  title?: string;
  role?: string;
  description?: string;
  jobType?: string;
  ctc?: number;
  location?: string;
  openings?: number;
  deadline?: Date;
  skills?: string[];
  minCgpa?: number;
  maxBacklogs?: number;
  minPoints?: number;
  branches?: string[];
  batches?: number[];
  status?: string;
};

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="p-card-pad">
      <h2 className="p-h2">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-sb-text">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function DriveFields({ d = {}, rounds, lockedRoundIds, showStatus }: { d?: DriveDefaults; rounds?: RoundDraft[]; lockedRoundIds?: string[]; showStatus?: boolean }) {
  const year = new Date().getFullYear();
  const batchOptions = [year, year + 1, year + 2, year + 3];
  const deadline = d.deadline ? new Date(d.deadline.getTime() - d.deadline.getTimezoneOffset() * 60000).toISOString().slice(0, 10) : "";
  return (
    <div className="space-y-5">
      <Section title="Role details">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="p-label">Drive title</label>
            <input name="title" required defaultValue={d.title} className="p-input" placeholder="SDE-1 (2027 batch)" />
          </div>
          <div>
            <label className="p-label">Role / designation</label>
            <input name="role" required defaultValue={d.role} className="p-input" placeholder="Software Development Engineer" />
          </div>
          <div>
            <label className="p-label">Job type</label>
            <select name="jobType" defaultValue={d.jobType ?? "FULL_TIME"} className="p-input">
              <option value="FULL_TIME">Full-time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="INTERNSHIP_PPO">Internship + PPO</option>
            </select>
          </div>
          <div>
            <label className="p-label">CTC in LPA (for internships: stipend in ₹ thousand / month)</label>
            <input name="ctc" type="number" step="0.1" min={0} required defaultValue={d.ctc} className="p-input" placeholder="12" />
          </div>
          <div>
            <label className="p-label">Location</label>
            <input name="location" required defaultValue={d.location} className="p-input" placeholder="Bengaluru / Remote" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="p-label">Openings</label>
              <input name="openings" type="number" min={1} defaultValue={d.openings ?? 1} className="p-input" />
            </div>
            <div>
              <label className="p-label">Apply by</label>
              <input name="deadline" type="date" required defaultValue={deadline} className="p-input" />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="p-label">Skills (comma separated)</label>
            <input name="skills" defaultValue={d.skills?.join(", ")} className="p-input" placeholder="DSA, Java, SQL" />
          </div>
          <div className="md:col-span-2">
            <label className="p-label">Job description</label>
            <textarea name="description" required rows={5} defaultValue={d.description} className="p-input" placeholder="What the role involves, team, perks…" />
          </div>
          {showStatus && (
            <div>
              <label className="p-label">Drive status</label>
              <select name="status" defaultValue={d.status ?? "OPEN"} className="p-input">
                <option value="OPEN">Open — accepting applications</option>
                <option value="CLOSED">Closed — evaluating candidates</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          )}
        </div>
      </Section>

      <Section title="Eligibility" hint="Only students meeting every rule can apply. Leave branches / batches empty to allow all.">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="p-label">Minimum CGPA</label>
            <input name="minCgpa" type="number" step="0.1" min={0} max={10} defaultValue={d.minCgpa ?? 6} className="p-input" />
          </div>
          <div>
            <label className="p-label">Max active backlogs</label>
            <input name="maxBacklogs" type="number" min={0} defaultValue={d.maxBacklogs ?? 0} className="p-input" />
          </div>
          <div>
            <label className="p-label">Minimum Campus OS points</label>
            <input name="minPoints" type="number" min={0} defaultValue={d.minPoints ?? 0} className="p-input" />
          </div>
        </div>
        <div className="mt-4">
          <p className="p-label">Branches</p>
          <div className="flex flex-wrap gap-2">
            {BRANCHES.map((b) => (
              <label key={b} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-sb-line px-2.5 py-1.5 text-sm has-[:checked]:border-sb-blue has-[:checked]:bg-blue-50">
                <input type="checkbox" name="branches" value={b} defaultChecked={d.branches?.includes(b)} />
                <span title={BRANCH_NAMES[b]}>{b}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <p className="p-label">Graduation batches</p>
          <div className="flex flex-wrap gap-2">
            {[...new Set([...batchOptions, ...(d.batches ?? [])])].sort().map((b) => (
              <label key={b} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-sb-line px-2.5 py-1.5 text-sm has-[:checked]:border-sb-blue has-[:checked]:bg-blue-50">
                <input type="checkbox" name="batches" value={b} defaultChecked={d.batches ? d.batches.includes(b) : b === year + 1} />
                {b}
              </label>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Selection rounds" hint="Define your hiring phases in order — e.g. Online Assessment → QA Testing → AI Interview → Technical → HR.">
        <RoundBuilder key={(rounds ?? []).map((r) => `${r.id}:${r.name}`).join("|")} initial={rounds} lockedIds={lockedRoundIds} />
      </Section>
    </div>
  );
}
