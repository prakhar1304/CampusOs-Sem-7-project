"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireStudent } from "@/lib/auth";
import { recomputePoints } from "@/lib/points";
import { notifyStudents } from "@/lib/notify";
import { randomCode, str, SUBJECTS, SUBJECT_NAMES } from "@/lib/utils";
import type { ActionState } from "@/components/common";

// ───────────── groups ─────────────

export async function createGroupAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const name = str(fd, "name");
  if (name.length < 3) return { error: "Group name should be at least 3 characters." };
  const target = str(fd, "targetDate");
  const g = await db.group.create({
    data: {
      name,
      description: str(fd, "description") || null,
      topic: str(fd, "topic") || "DSA",
      joinCode: randomCode(6),
      ownerId: student.id,
      targetDate: target ? new Date(target) : null,
      members: { create: { studentId: student.id, role: "OWNER" } },
    },
  });
  // invite by email / roll number
  const invites = str(fd, "invites")
    .split(/[\s,;]+/)
    .filter(Boolean);
  if (invites.length) {
    const found = await db.studentProfile.findMany({ where: { OR: [{ user: { email: { in: invites.map((i) => i.toLowerCase()) } } }, { rollNo: { in: invites.map((i) => i.toUpperCase()) } }], NOT: { id: student.id } } });
    await notifyStudents(found.map((f) => f.id), { title: `${student.user.name} invited you to “${name}”`, body: `Join code: ${g.joinCode}`, link: `/student/groups?code=${g.joinCode}`, type: "GROUP" });
  }
  redirect(`/student/groups/${g.id}`);
}

export async function joinGroupAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const code = str(fd, "code").toUpperCase();
  const g = await db.group.findUnique({ where: { joinCode: code }, include: { members: true } });
  if (!g) return { error: "No group with that code." };
  if (!g.members.some((m) => m.studentId === student.id)) {
    await db.groupMember.create({ data: { groupId: g.id, studentId: student.id } });
    await notifyStudents(
      g.members.map((m) => m.studentId),
      { title: `${student.user.name} joined ${g.name}`, body: "Say hi in the group chat 👋", link: `/student/groups/${g.id}`, type: "GROUP" },
    );
  }
  redirect(`/student/groups/${g.id}`);
}

async function membership(groupId: string) {
  const { student } = await requireStudent();
  const m = await db.groupMember.findUnique({ where: { groupId_studentId: { groupId, studentId: student.id } } });
  return m ? { student, m } : null;
}

export async function leaveGroupAction(fd: FormData) {
  const groupId = str(fd, "groupId");
  const r = await membership(groupId);
  if (!r) return;
  if (r.m.role === "OWNER") {
    await db.group.delete({ where: { id: groupId } });
  } else {
    await db.groupMember.delete({ where: { groupId_studentId: { groupId, studentId: r.student.id } } });
  }
  revalidatePath("/student/groups");
  redirect("/student/groups");
}

export async function addGroupProblemAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const groupId = str(fd, "groupId");
  const r = await membership(groupId);
  if (!r) return { error: "Join the group first." };
  const title = str(fd, "title");
  const url = str(fd, "url");
  if (!title && !url) return { error: "Add a title or a link." };
  const finalTitle = title || url.split("/").filter(Boolean).pop()!.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  await db.groupProblem.create({ data: { groupId, title: finalTitle, url: url || null, difficulty: str(fd, "difficulty") || "MEDIUM", addedById: r.student.id } });
  revalidatePath(`/student/groups/${groupId}`);
  return { ok: "Problem added for the group." };
}

export async function toggleGroupSolveAction(fd: FormData) {
  const problemId = str(fd, "problemId");
  const p = await db.groupProblem.findUnique({ where: { id: problemId } });
  if (!p) return;
  const r = await membership(p.groupId);
  if (!r) return;
  const key = { problemId_studentId: { problemId, studentId: r.student.id } };
  const existing = await db.groupProblemSolve.findUnique({ where: key });
  if (existing) await db.groupProblemSolve.delete({ where: key });
  else await db.groupProblemSolve.create({ data: { problemId, studentId: r.student.id } });
  await recomputePoints(r.student.id);
  revalidatePath(`/student/groups/${p.groupId}`);
}

export async function postGroupMessageAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const groupId = str(fd, "groupId");
  const r = await membership(groupId);
  if (!r) return { error: "Join the group first." };
  const body = str(fd, "body").slice(0, 1000);
  if (!body) return null;
  await db.groupMessage.create({ data: { groupId, studentId: r.student.id, body } });
  revalidatePath(`/student/groups/${groupId}`);
  return { ok: "Sent" };
}

// ───────────── P2P challenges ─────────────

type CQ = { question: string; options: string[]; answerIndex: number; explanation?: string | null };

export async function createChallengeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const mode = str(fd, "mode") === "CUSTOM" ? "CUSTOM" : "DUEL";
  const subject = str(fd, "subject");
  if (!SUBJECTS.includes(subject as any)) return { error: "Pick a subject." };
  const who = str(fd, "opponent").toLowerCase();
  const opponent = await db.studentProfile.findFirst({ where: { OR: [{ id: str(fd, "opponentId") || "-" }, { user: { email: who } }, { rollNo: who.toUpperCase() }] }, include: { user: true } });
  if (!opponent) return { error: "Couldn't find that classmate. Use their college email or roll number." };
  if (opponent.id === student.id) return { error: "You can't challenge yourself 😄" };

  let questions: CQ[] = [];
  if (mode === "DUEL") {
    const count = Math.max(3, Math.min(10, Number(str(fd, "count")) || 5));
    const bank = await db.quizQuestion.findMany({ where: { subject } });
    questions = bank
      .sort(() => Math.random() - 0.5)
      .slice(0, count)
      .map((q) => ({ question: q.question, options: q.options, answerIndex: q.answerIndex, explanation: q.explanation }));
    if (questions.length < 3) return { error: "Not enough questions in the bank for this subject yet — try a custom quiz!" };
  } else {
    try {
      questions = JSON.parse(str(fd, "questions"));
    } catch {
      return { error: "Couldn't read your questions." };
    }
    questions = questions.filter((q) => q.question?.trim() && q.options?.filter((o) => o.trim()).length >= 2);
    if (questions.length < 1) return { error: "Write at least one question with two or more options." };
    questions = questions.map((q) => ({ question: q.question.trim(), options: q.options.map((o) => o.trim()).filter(Boolean), answerIndex: Math.min(q.answerIndex, q.options.filter((o) => o.trim()).length - 1), explanation: q.explanation?.trim() || null }));
  }

  const c = await db.challenge.create({ data: { mode, subject, challengerId: student.id, opponentId: opponent.id, questions, message: str(fd, "message") || null, status: "ACTIVE" } });
  await notifyStudents([opponent.id], {
    title: mode === "DUEL" ? `${student.user.name} challenged you to a ${subject} duel ⚔️` : `${student.user.name} sent you a ${SUBJECT_NAMES[subject]} quiz 🧠`,
    body: str(fd, "message") || `${questions.length} questions. Can you beat them?`,
    link: `/student/challenges/${c.id}`,
    type: "CHALLENGE",
  });
  redirect(mode === "DUEL" ? `/student/challenges/${c.id}` : `/student/challenges?sent=1`);
}

/** Called from the quiz player. Answers are indices; time is the total elapsed ms. */
export async function submitChallengeAction(challengeId: string, answers: number[], timeMs: number) {
  const { student } = await requireStudent();
  const c = await db.challenge.findUnique({ where: { id: challengeId }, include: { challenger: { include: { user: true } }, opponent: { include: { user: true } } } });
  if (!c || c.status === "COMPLETED" || c.status === "DECLINED") return { error: "This challenge is closed." };
  const isChallenger = c.challengerId === student.id;
  const isOpponent = c.opponentId === student.id;
  if (!isChallenger && !isOpponent) return { error: "Not your challenge." };
  if (isChallenger && c.mode === "CUSTOM") return { error: "You wrote this quiz 🙂" };
  if ((isChallenger && c.challengerScore !== null) || (isOpponent && c.opponentScore !== null)) return { error: "You already played this one." };

  const qs = c.questions as unknown as CQ[];
  const score = qs.reduce((s, q, i) => s + (answers[i] === q.answerIndex ? 1 : 0), 0);
  const time = Math.max(1000, Math.min(30 * 60000, Math.round(timeMs)));
  const data: any = isChallenger ? { challengerScore: score, challengerTime: time, challengerAnswers: answers } : { opponentScore: score, opponentTime: time, opponentAnswers: answers };

  const cs = isChallenger ? score : c.challengerScore;
  const os = isOpponent ? score : c.opponentScore;
  const done = c.mode === "CUSTOM" ? os !== null : cs !== null && os !== null;
  if (done) {
    data.status = "COMPLETED";
    data.completedAt = new Date();
    if (c.mode === "DUEL") {
      const ct = isChallenger ? time : c.challengerTime ?? Infinity;
      const ot = isOpponent ? time : c.opponentTime ?? Infinity;
      data.winnerId = cs! > os! ? c.challengerId : os! > cs! ? c.opponentId : ct <= ot ? c.challengerId : c.opponentId;
    }
  }
  await db.challenge.update({ where: { id: c.id }, data });

  if (done) {
    await recomputePoints(c.challengerId);
    await recomputePoints(c.opponentId);
    const other = isChallenger ? c.opponent : c.challenger;
    if (c.mode === "DUEL") {
      const won = data.winnerId === student.id;
      await notifyStudents([other.id], {
        title: won ? `${student.user.name} won your ${c.subject} duel 😬` : `You won the ${c.subject} duel vs ${student.user.name} 🏆`,
        body: `Final: ${isChallenger ? `${score}–${os}` : `${cs}–${score}`}. Rematch?`,
        link: `/student/challenges/${c.id}`,
        type: "CHALLENGE",
      });
    } else {
      await notifyStudents([c.challengerId], { title: `${student.user.name} finished your quiz`, body: `They scored ${score}/${qs.length}.`, link: `/student/challenges/${c.id}`, type: "CHALLENGE" });
    }
  } else if (isChallenger) {
    await notifyStudents([c.opponentId], { title: `${student.user.name} scored ${score}/${qs.length} — your turn!`, body: `${c.subject} duel is waiting for you.`, link: `/student/challenges/${c.id}`, type: "CHALLENGE" });
  }
  revalidatePath("/student/challenges");
  revalidatePath(`/student/challenges/${c.id}`);
  return { ok: true, score, total: qs.length };
}

export async function declineChallengeAction(fd: FormData) {
  const { student } = await requireStudent();
  await db.challenge.updateMany({ where: { id: str(fd, "id"), opponentId: student.id, status: "ACTIVE", opponentScore: null }, data: { status: "DECLINED" } });
  revalidatePath("/student/challenges");
}

// ───────────── Q&A forum ─────────────

export async function askQuestionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const title = str(fd, "title");
  const body = str(fd, "body");
  if (title.length < 8) return { error: "Make the title a little more descriptive (8+ characters)." };
  if (body.length < 10) return { error: "Add some details so classmates can help." };
  const q = await db.forumQuestion.create({
    data: { authorId: student.id, title, body, subject: str(fd, "subject") || "DSA", tags: str(fd, "tags").split(/[\s,]+/).map((t) => t.replace(/^#/, "").toLowerCase()).filter(Boolean).slice(0, 5) },
  });
  redirect(`/student/qna/${q.id}`);
}

export async function answerQuestionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const { student } = await requireStudent();
  const q = await db.forumQuestion.findUnique({ where: { id: str(fd, "questionId") } });
  if (!q) return { error: "Question not found." };
  const body = str(fd, "body");
  if (body.length < 5) return { error: "Write a bit more." };
  await db.forumAnswer.create({ data: { questionId: q.id, authorId: student.id, body } });
  await recomputePoints(student.id);
  if (q.authorId !== student.id) await notifyStudents([q.authorId], { title: `${student.user.name} answered your question`, body: q.title, link: `/student/qna/${q.id}`, type: "INFO" });
  revalidatePath(`/student/qna/${q.id}`);
  return { ok: "Answer posted (+3 pts)." };
}

export async function voteAnswerAction(fd: FormData) {
  const { student } = await requireStudent();
  const a = await db.forumAnswer.findUnique({ where: { id: str(fd, "answerId") } });
  if (!a || a.authorId === student.id) return;
  const key = { answerId_studentId: { answerId: a.id, studentId: student.id } };
  if (await db.forumVote.findUnique({ where: key })) await db.forumVote.delete({ where: key });
  else await db.forumVote.create({ data: { answerId: a.id, studentId: student.id } });
  await recomputePoints(a.authorId);
  revalidatePath(`/student/qna/${a.questionId}`);
}

export async function acceptAnswerAction(fd: FormData) {
  const { student } = await requireStudent();
  const a = await db.forumAnswer.findUnique({ where: { id: str(fd, "answerId") }, include: { question: true } });
  if (!a || a.question.authorId !== student.id) return;
  const prev = await db.forumAnswer.findMany({ where: { questionId: a.questionId, accepted: true }, select: { authorId: true } });
  await db.forumAnswer.updateMany({ where: { questionId: a.questionId }, data: { accepted: false } });
  await db.forumAnswer.update({ where: { id: a.id }, data: { accepted: true } });
  await db.forumQuestion.update({ where: { id: a.questionId }, data: { solved: true } });
  for (const id of new Set([...prev.map((p) => p.authorId), a.authorId])) await recomputePoints(id);
  if (a.authorId !== student.id) await notifyStudents([a.authorId], { title: "Your answer was accepted ✅ (+15 pts)", body: a.question.title, link: `/student/qna/${a.questionId}`, type: "INFO" });
  revalidatePath(`/student/qna/${a.questionId}`);
}
