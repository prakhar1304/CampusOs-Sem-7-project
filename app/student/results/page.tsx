import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { KEmpty, KHeader, KStat, KStatus } from "@/components/student/ui";
import { SimpleBar } from "@/components/charts";

export const metadata = { title: "Results" };

export default async function ResultsPage() {
  const { student } = await requireStudent();
  const entries = await db.resultEntry.findMany({ where: { studentId: student.id, resultSet: { published: true } }, include: { resultSet: true }, orderBy: { resultSet: { publishedAt: "desc" } } });

  return (
    <div>
      <KHeader emoji="🎓" title="Your" highlight="results" sub="Released by the college. Academics count towards your Campus OS points (CGPA × 25)." />
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <KStat label="CGPA" value={student.cgpa.toFixed(2)} color="bg-k-lemon" />
        <KStat label="Active backlogs" value={student.backlogs} color={student.backlogs ? "bg-red-100" : "bg-k-mint"} />
        <KStat label="Semester" value={student.semester} color="bg-k-sky" />
        <KStat label="Results released" value={entries.length} color="bg-k-lilac" />
      </div>
      {entries.length === 0 ? (
        <KEmpty emoji="📄" title="No results released yet" text="You’ll get a notification as soon as the college publishes them." />
      ) : (
        <div className="space-y-6">
          {entries.map((e) => {
            const marks = e.marks as Record<string, number>;
            const rows = e.resultSet.subjects.map((s) => ({ subject: s, marks: marks[s] ?? 0 }));
            const total = rows.reduce((a, r) => a + r.marks, 0);
            const max = e.resultSet.maxMarks * rows.length;
            return (
              <div key={e.id} className="k-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-ink bg-k-lilac px-5 py-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide">{e.resultSet.examType.toLowerCase()} · Semester {e.resultSet.semester}</p>
                    <p className="font-display text-xl font-bold">{e.resultSet.title}</p>
                    <p className="text-xs font-semibold text-neutral-700">Released {formatDate(e.resultSet.publishedAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {e.sgpa != null && <span className="k-chip bg-white px-3 py-1 font-display text-lg">SGPA {e.sgpa.toFixed(2)}</span>}
                    <KStatus status={e.status} />
                  </div>
                </div>
                <div className="grid gap-4 p-5 lg:grid-cols-2">
                  <table className="k-table">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th className="text-right">Marks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.subject}>
                          <td className="font-semibold">{r.subject}</td>
                          <td className={`text-right font-display font-bold ${r.marks < e.resultSet.maxMarks * 0.33 ? "text-red-600" : ""}`}>{r.marks}/{e.resultSet.maxMarks}</td>
                        </tr>
                      ))}
                      <tr>
                        <td className="font-bold">Total</td>
                        <td className="text-right font-display text-lg font-extrabold">{total}/{max} ({Math.round((total / max) * 100)}%)</td>
                      </tr>
                    </tbody>
                  </table>
                  <SimpleBar data={rows} x="subject" bars={[{ key: "marks", color: "#6c5ce7", name: "Marks" }]} height={230} />
                </div>
                {e.remarks && <p className="border-t border-dashed border-neutral-300 px-5 py-3 text-sm">Remarks: {e.remarks}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
