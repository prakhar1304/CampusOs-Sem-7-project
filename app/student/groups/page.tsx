import Link from "next/link";
import { Users, CalendarDays } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { SUBJECTS, SUBJECT_NAMES, formatDate } from "@/lib/utils";
import { createGroupAction, joinGroupAction } from "@/app/actions/social";
import { ActionForm, SubmitButton } from "@/components/common";
import { KAvatar, KEmpty, KHeader } from "@/components/student/ui";

export const metadata = { title: "Groups" };

const COLORS = ["bg-k-pink", "bg-k-sky", "bg-k-mint", "bg-k-yellow", "bg-k-purple", "bg-k-peach"];

export default async function GroupsPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { student } = await requireStudent();
  const sp = await searchParams;
  const include = { members: { include: { student: { include: { user: { select: { name: true } } } } } }, problems: { include: { solves: true } }, _count: { select: { messages: true } } };
  const [mine, discover] = await Promise.all([
    db.group.findMany({ where: { members: { some: { studentId: student.id } } }, include, orderBy: { createdAt: "desc" } }),
    db.group.findMany({ where: { members: { none: { studentId: student.id } } }, include, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const card = (g: (typeof mine)[number], i: number, joined: boolean) => {
    const total = g.problems.length * g.members.length;
    const solves = g.problems.reduce((s, p) => s + p.solves.length, 0);
    const pct = total ? Math.round((solves / total) * 100) : 0;
    return (
      <div key={g.id} className={`k-card flex flex-col p-5 ${COLORS[i % COLORS.length]}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="k-chip bg-white">{g.topic}</span>
            <p className="mt-2 font-display text-xl font-bold leading-tight">{g.name}</p>
          </div>
          <span className="flex items-center gap-1 text-sm font-bold"><Users size={15} /> {g.members.length}</span>
        </div>
        {g.description && <p className="mt-2 line-clamp-2 text-sm text-neutral-800">{g.description}</p>}
        <div className="mt-3 flex -space-x-2">
          {g.members.slice(0, 6).map((m) => (
            <KAvatar key={m.studentId} name={m.student.user.name} hue={m.student.avatarHue} size={30} />
          ))}
        </div>
        <div className="mt-3 rounded-xl border-[1.5px] border-ink bg-white p-2 text-xs font-bold">
          <div className="flex justify-between"><span>{g.problems.length} problems · group progress</span><span>{pct}%</span></div>
          <div className="k-progress mt-1 h-2.5"><div style={{ width: `${Math.max(3, pct)}%` }} /></div>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3 text-xs font-bold">
          {g.targetDate ? <span className="flex items-center gap-1"><CalendarDays size={13} /> Goal: {formatDate(g.targetDate, { day: "numeric", month: "short" })}</span> : <span />}
          {joined ? (
            <Link href={`/student/groups/${g.id}`} className="k-btn-dark k-btn-sm">Open →</Link>
          ) : (
            <ActionForm action={joinGroupAction} theme="k">
              <input type="hidden" name="code" value={g.joinCode} />
              <SubmitButton className="k-btn-dark k-btn-sm">Join</SubmitButton>
            </ActionForm>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <KHeader emoji="🤝" title="Study" highlight="groups" sub="Team up to solve problems together — share a list, track who solved what, chat and plan." />

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="k-card p-5">
          <h2 className="k-sub">Create a group</h2>
          <ActionForm action={createGroupAction} theme="k" className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="k-label">Name</label>
              <input name="name" required className="k-input" placeholder="Graph Grinders" />
            </div>
            <div>
              <label className="k-label">Focus</label>
              <select name="topic" className="k-input" defaultValue="DSA">
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{SUBJECT_NAMES[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="k-label">Goal date</label>
              <input name="targetDate" type="date" className="k-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="k-label">What are you solving?</label>
              <input name="description" className="k-input" placeholder="Finish graphs from Striver sheet before Dec 31" />
            </div>
            <div className="sm:col-span-2">
              <label className="k-label">Invite (emails or roll numbers)</label>
              <input name="invites" className="k-input" placeholder="ananya.verma@rungta.com, RCET23CSE002" />
            </div>
            <SubmitButton className="k-btn-dark sm:col-span-2" pendingText="Creating…">Create group</SubmitButton>
          </ActionForm>
        </div>
        <div className="k-card bg-k-lemon p-5">
          <h2 className="k-sub">Have a join code?</h2>
          <p className="mt-1 text-sm">Ask a friend for their group’s 6-character code.</p>
          <ActionForm action={joinGroupAction} theme="k" className="mt-3 flex gap-2">
            <input name="code" required defaultValue={sp.code} className="k-input font-mono uppercase tracking-widest" placeholder="ABC123" />
            <SubmitButton className="k-btn-dark">Join</SubmitButton>
          </ActionForm>
          <div className="mt-6 rounded-2xl border-[1.5px] border-ink bg-white p-4 text-sm">
            <p className="font-bold">How groups earn points</p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-neutral-700">
              <li>+5 points for every group problem you solve</li>
              <li>Use the chat to plan mock contests</li>
              <li>Challenge group-mates to duels on the same topic</li>
            </ul>
          </div>
        </div>
      </div>

      <section>
        <h2 className="k-sub mb-3">My groups</h2>
        {mine.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{mine.map((g, i) => card(g, i, true))}</div> : <KEmpty emoji="👥" title="You’re not in any group yet" text="Create one or join with a code." />}
      </section>
      {discover.length > 0 && (
        <section>
          <h2 className="k-sub mb-3">Discover groups</h2>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{discover.map((g, i) => card(g, i + 2, false))}</div>
        </section>
      )}
    </div>
  );
}
