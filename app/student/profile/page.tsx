import { requireStudent } from "@/lib/auth";
import { db } from "@/lib/db";
import { studentOverview } from "@/lib/student-data";
import { BRANCH_NAMES } from "@/lib/utils";
import { changePasswordAction, updateProfileAction } from "@/app/actions/student";
import { ActionForm, SubmitButton } from "@/components/common";
import { ProfileView } from "@/components/student/ProfileView";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { student } = await requireStudent();
  const o = await studentOverview(student.id);
  const achievements = await db.achievement.findMany({ where: { studentId: student.id, status: "VERIFIED" }, orderBy: { date: "desc" } });

  return (
    <div className="space-y-6">
      <ProfileView o={o} achievements={achievements} />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="k-card p-6">
          <h2 className="k-sub">Edit profile</h2>
          <p className="mt-1 text-sm text-neutral-600">Recruiters see this. Academic details (roll no., branch, CGPA) are managed by the placement cell.</p>
          <ActionForm action={updateProfileAction} theme="k" className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="k-label">Full name</label>
              <input name="name" defaultValue={student.user.name} className="k-input" />
            </div>
            <div>
              <label className="k-label">Phone</label>
              <input name="phone" defaultValue={student.phone ?? ""} className="k-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="k-label">Headline</label>
              <input name="headline" defaultValue={student.headline ?? ""} className="k-input" placeholder="Aspiring SDE · DSA enthusiast" />
            </div>
            <div className="sm:col-span-2">
              <label className="k-label">Bio</label>
              <textarea name="bio" rows={3} defaultValue={student.bio ?? ""} className="k-input" />
            </div>
            <div>
              <label className="k-label">LinkedIn URL</label>
              <input name="linkedinUrl" type="url" defaultValue={student.linkedinUrl ?? ""} className="k-input" />
            </div>
            <div>
              <label className="k-label">Resume link</label>
              <input name="resumeUrl" type="url" defaultValue={student.resumeUrl ?? ""} className="k-input" placeholder="Google Drive / PDF link" />
            </div>
            <div className="sm:col-span-2">
              <label className="k-label">Avatar colour</label>
              <div className="flex flex-wrap gap-2">
                {[0, 30, 60, 120, 170, 200, 230, 260, 290, 320].map((h) => (
                  <label key={h} className="cursor-pointer">
                    <input type="radio" name="avatarHue" value={h} defaultChecked={Math.abs(student.avatarHue - h) < 15} className="peer sr-only" />
                    <span className="block h-8 w-8 rounded-full border-[1.5px] border-ink peer-checked:ring-2 peer-checked:ring-ink peer-checked:ring-offset-2" style={{ background: `hsl(${h} 85% 85%)` }} />
                  </label>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <SubmitButton className="k-btn-dark" pendingText="Saving…">Save profile</SubmitButton>
            </div>
          </ActionForm>
        </div>
        <div className="space-y-6">
          <div className="k-card bg-k-sky p-6">
            <h2 className="k-sub">College record</h2>
            <dl className="mt-3 grid grid-cols-2 gap-y-2 text-sm">
              <dt className="font-bold text-neutral-600">Email</dt>
              <dd className="truncate font-semibold">{student.user.email}</dd>
              <dt className="font-bold text-neutral-600">Roll no.</dt>
              <dd className="font-semibold">{student.rollNo}</dd>
              <dt className="font-bold text-neutral-600">Enrollment</dt>
              <dd className="font-semibold">{student.enrollmentNo ?? "—"}</dd>
              <dt className="font-bold text-neutral-600">Branch</dt>
              <dd className="font-semibold">{BRANCH_NAMES[student.branch] ?? student.branch}</dd>
              <dt className="font-bold text-neutral-600">Semester</dt>
              <dd className="font-semibold">{student.semester}{student.section ? ` · Sec ${student.section}` : ""}</dd>
              <dt className="font-bold text-neutral-600">Backlogs</dt>
              <dd className="font-semibold">{student.backlogs}</dd>
            </dl>
          </div>
          <div className="k-card p-6">
            <h2 className="k-sub">Change password</h2>
            <ActionForm action={changePasswordAction} theme="k" resetOnSuccess className="mt-3 space-y-3">
              <input name="current" type="password" required placeholder="Current password" className="k-input" />
              <input name="next" type="password" required minLength={8} placeholder="New password (8+ chars)" className="k-input" />
              <SubmitButton className="k-btn-dark w-full">Update password</SubmitButton>
            </ActionForm>
          </div>
        </div>
      </div>
    </div>
  );
}
