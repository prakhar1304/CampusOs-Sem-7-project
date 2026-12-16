import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Copy } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, timeAgo } from "@/lib/utils";
import { addGroupProblemAction, leaveGroupAction, postGroupMessageAction, toggleGroupSolveAction } from "@/app/actions/social";
import { ActionForm, ConfirmButton, CopyButton, SubmitButton } from "@/components/common";
import { DifficultyTag, KAvatar } from "@/components/student/ui";
import { cn } from "@/lib/utils";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { student } = await requireStudent();
  const { id } = await params;
  const g = await db.group.findUnique({
    where: { id },
    include: {
      members: { include: { student: { include: { user: { select: { name: true } } } } }, orderBy: { joinedAt: "asc" } },
      problems: { include: { solves: true, addedBy: { include: { user: { select: { name: true } } } } }, orderBy: { createdAt: "asc" } },
      messages: { include: { student: { include: { user: { select: { name: true } } } } }, orderBy: { createdAt: "desc" }, take: 40 },
    },
  });
  if (!g) notFound();
  const me = g.members.find((m) => m.studentId === student.id);
  if (!me) notFound();

  const board = g.members
    .map((m) => ({ ...m, solved: g.problems.filter((p) => p.solves.some((s) => s.studentId === m.studentId)).length }))
    .sort((a, b) => b.solved - a.solved);

  return (
    <div className="space-y-6">
      <Link href="/student/groups" className="text-sm font-bold underline">← All groups</Link>
      <div className="k-card flex flex-wrap items-center gap-5 bg-k-mint p-6">
        <div className="flex-1">
          <span className="k-chip bg-white">{g.topic}</span>
          <h1 className="mt-2 font-display text-3xl font-bold">{g.name}</h1>
          {g.description && <p className="mt-1 text-sm text-neutral-800">{g.description}</p>}
          {g.targetDate && <p className="mt-1 text-xs font-bold">🎯 Goal date: {formatDate(g.targetDate)}</p>}
        </div>
        <div className="rounded-2xl border-[1.5px] border-ink bg-white p-3 text-center">
          <p className="text-xs font-bold uppercase">Join code</p>
          <p className="font-mono text-2xl font-bold tracking-widest">{g.joinCode}</p>
          <CopyButton text={g.joinCode} label="Copy code" className="mt-1 inline-flex items-center gap-1 text-xs font-bold underline" />
        </div>
        <form action={leaveGroupAction}>
          <input type="hidden" name="groupId" value={g.id} />
          <ConfirmButton message={me.role === "OWNER" ? "You own this group. Leaving will delete it for everyone. Continue?" : "Leave this group?"} className="k-btn-light k-btn-sm">
            {me.role === "OWNER" ? "Delete group" : "Leave"}
          </ConfirmButton>
        </form>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="k-card overflow-x-auto p-2">
            <table className="k-table">
              <thead>
                <tr>
                  <th>Problem</th>
                  <th>Level</th>
                  <th>Solved by</th>
                  <th className="text-right">You</th>
                </tr>
              </thead>
              <tbody>
                {g.problems.map((p) => {
                  const done = p.solves.some((s) => s.studentId === student.id);
                  return (
                    <tr key={p.id}>
                      <td>
                        {p.url ? (
                          <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold hover:underline">
                            {p.title} <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span className="font-bold">{p.title}</span>
                        )}
                        <p className="text-xs text-neutral-500">added by {p.addedBy.user.name.split(" ")[0]}</p>
                      </td>
                      <td><DifficultyTag d={p.difficulty} /></td>
                      <td>
                        <div className="flex -space-x-1.5">
                          {g.members.map((m) =>
                            p.solves.some((s) => s.studentId === m.studentId) ? <KAvatar key={m.studentId} name={m.student.user.name} hue={m.student.avatarHue} size={24} /> : null,
                          )}
                          {!p.solves.length && <span className="text-xs text-neutral-400">nobody yet</span>}
                        </div>
                      </td>
                      <td className="text-right">
                        <form action={toggleGroupSolveAction}>
                          <input type="hidden" name="problemId" value={p.id} />
                          <button className={cn("k-chip px-3 py-1", done ? "bg-emerald-400" : "bg-white hover:bg-k-lemon")}>{done ? "✓ Solved" : "Mark solved"}</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!g.problems.length && <p className="p-6 text-center text-sm text-neutral-600">No problems yet — add the first one below.</p>}
          </div>

          <div className="k-card p-5">
            <h2 className="k-sub">Add a problem for the group</h2>
            <ActionForm action={addGroupProblemAction} theme="k" resetOnSuccess className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_140px_auto]">
              <input type="hidden" name="groupId" value={g.id} />
              <input name="title" className="k-input" placeholder="Title (optional if link given)" />
              <input name="url" type="url" className="k-input" placeholder="https://leetcode.com/problems/…" />
              <select name="difficulty" className="k-input" defaultValue="MEDIUM">
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
              <SubmitButton className="k-btn-dark">Add</SubmitButton>
            </ActionForm>
          </div>

          <div className="k-card p-5">
            <h2 className="k-sub">Group chat</h2>
            <ActionForm action={postGroupMessageAction} theme="k" resetOnSuccess className="mt-3 flex gap-2">
              <input type="hidden" name="groupId" value={g.id} />
              <input name="body" required className="k-input" placeholder="Share an approach, plan a contest…" />
              <SubmitButton className="k-btn-dark">Send</SubmitButton>
            </ActionForm>
            <ul className="mt-4 space-y-3">
              {g.messages.map((m) => (
                <li key={m.id} className={cn("flex gap-3", m.studentId === student.id && "flex-row-reverse text-right")}>
                  <KAvatar name={m.student.user.name} hue={m.student.avatarHue} size={32} />
                  <div className={cn("max-w-[75%] rounded-2xl border-[1.5px] border-ink px-3 py-2", m.studentId === student.id ? "bg-k-yellow" : "bg-white")}>
                    <p className="text-xs font-bold">{m.studentId === student.id ? "You" : m.student.user.name} · <span className="font-semibold text-neutral-500">{timeAgo(m.createdAt)}</span></p>
                    <p className="text-sm">{m.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="k-card p-5">
            <h2 className="k-sub mb-3">Group leaderboard</h2>
            <ol className="space-y-2">
              {board.map((m, i) => (
                <li key={m.studentId} className={cn("flex items-center gap-3 rounded-xl border-[1.5px] px-3 py-2 text-sm", m.studentId === student.id ? "border-ink bg-k-yellow" : "border-transparent bg-neutral-50")}>
                  <span className="w-5 font-display font-bold">{i + 1}</span>
                  <KAvatar name={m.student.user.name} hue={m.student.avatarHue} size={28} />
                  <span className="flex-1 truncate font-bold">{m.student.user.name}{m.role === "OWNER" && " 👑"}</span>
                  <span className="font-display font-bold">{m.solved}/{g.problems.length}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="k-card bg-k-peach p-5">
            <h2 className="k-sub">Challenge a member</h2>
            <p className="mt-1 text-sm">Test each other on {g.topic} with a quick duel.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {g.members
                .filter((m) => m.studentId !== student.id)
                .map((m) => (
                  <Link key={m.studentId} href={`/student/challenges?to=${m.studentId}`} className="k-chip bg-white hover:bg-k-lemon">⚔️ {m.student.user.name.split(" ")[0]}</Link>
                ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
