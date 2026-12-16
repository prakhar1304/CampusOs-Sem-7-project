import Link from "next/link";
import { signupAction } from "@/app/actions/auth";
import { ActionForm, SubmitButton } from "@/components/common";
import { getAllowedDomains } from "@/lib/settings";
import { BRANCHES, BRANCH_NAMES } from "@/lib/utils";

export const metadata = { title: "Create your account" };

export default async function SignupPage() {
  const domains = await getAllowedDomains();
  const year = new Date().getFullYear();
  const batches = Array.from({ length: 5 }, (_, i) => year + i);
  return (
    <main className="mx-auto max-w-xl px-5 pb-16 pt-4">
      <div className="k-card p-7">
        <span className="k-chip bg-k-mint">Students only · college email required</span>
        <h1 className="mt-3 font-display text-3xl font-bold">Start your <span className="k-hl-yellow">climb</span> 🧗</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Only <b>{domains.map((d) => "@" + d).join(", ")}</b> email addresses can register. Recruiters get their login from the placement cell.
        </p>
        <ActionForm action={signupAction} theme="k" className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="k-label" htmlFor="name">Full name</label>
            <input id="name" name="name" required className="k-input" placeholder="Aarav Sharma" />
          </div>
          <div className="sm:col-span-2">
            <label className="k-label" htmlFor="email">College email</label>
            <input id="email" name="email" type="email" required className="k-input" placeholder={`aarav.sharma@${domains[0] ?? "college.edu"}`} title={`Use your ${domains.map((d) => "@" + d).join(" / ")} email`} />
          </div>
          <div>
            <label className="k-label" htmlFor="rollNo">Roll no. / Student ID</label>
            <input id="rollNo" name="rollNo" required className="k-input uppercase" placeholder="RCET22CSE001" />
          </div>
          <div>
            <label className="k-label" htmlFor="branch">Branch</label>
            <select id="branch" name="branch" required className="k-input" defaultValue="">
              <option value="" disabled>Choose…</option>
              {BRANCHES.map((b) => (
                <option key={b} value={b}>{b} — {BRANCH_NAMES[b]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="k-label" htmlFor="batch">Graduation batch</label>
            <select id="batch" name="batch" required className="k-input" defaultValue={String(year + 1)}>
              {batches.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="k-label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" minLength={8} required className="k-input" placeholder="8+ characters" />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton className="k-btn-dark w-full py-3" pendingText="Creating account…">Create account & start →</SubmitButton>
          </div>
        </ActionForm>
        <p className="mt-5 text-center text-sm text-neutral-600">
          Already on Campus OS? <Link href="/login" className="font-bold underline decoration-k-hot decoration-2 underline-offset-2">Log in</Link>
        </p>
      </div>
    </main>
  );
}
