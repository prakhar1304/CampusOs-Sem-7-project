import { companyApplyAction } from "@/app/actions/auth";
import { ActionForm, SubmitButton } from "@/components/common";
import { getSetting } from "@/lib/settings";
import { CheckCircle2 } from "lucide-react";

export const metadata = { title: "Recruit from campus" };

export default async function PartnersPage() {
  const college = await getSetting("collegeName");
  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-4 md:grid-cols-[1fr_1.1fr] md:pt-10">
      <section>
        <span className="k-chip bg-k-blue">For recruiters</span>
        <h1 className="mt-4 font-display text-4xl font-bold leading-tight tracking-tight md:text-5xl">
          Hire from <span className="k-hl">{college}</span> with real signal.
        </h1>
        <p className="mt-4 text-lg text-neutral-700">Every student profile on Campus OS is backed by live coding data, verified achievements and academic records.</p>
        <ul className="mt-6 space-y-3">
          {[
            "Browse ranked student profiles with GitHub, LeetCode & Codeforces stats",
            "Create drives with your own rounds — QA test, AI round, technical, HR",
            "Score candidates round by round in a table or pipeline view",
            "Shortlist & select directly — students are notified instantly",
          ].map((t) => (
            <li key={t} className="flex gap-2.5 text-neutral-800">
              <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={18} /> {t}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-neutral-600">After the placement cell approves your request, they’ll share your login email and password with you.</p>
      </section>
      <section className="k-card p-7">
        <h2 className="font-display text-2xl font-bold">Request campus access</h2>
        <ActionForm action={companyApplyAction} theme="k" resetOnSuccess className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="k-label">Company name</label>
            <input name="name" required className="k-input" placeholder="Acme Technologies" />
          </div>
          <div>
            <label className="k-label">Industry</label>
            <input name="industry" className="k-input" placeholder="SaaS, FinTech…" />
          </div>
          <div>
            <label className="k-label">Website</label>
            <input name="website" type="url" className="k-input" placeholder="https://" />
          </div>
          <div>
            <label className="k-label">Contact person</label>
            <input name="contactName" required className="k-input" placeholder="Priya Mehta" />
          </div>
          <div>
            <label className="k-label">Phone</label>
            <input name="phone" className="k-input" placeholder="+91" />
          </div>
          <div className="sm:col-span-2">
            <label className="k-label">Work email (becomes your login)</label>
            <input name="contactEmail" type="email" required className="k-input" placeholder="hr@acme.com" />
          </div>
          <div className="sm:col-span-2">
            <label className="k-label">What roles are you hiring for?</label>
            <textarea name="description" rows={3} className="k-input" placeholder="SDE interns, QA engineers…" />
          </div>
          <div className="sm:col-span-2">
            <SubmitButton className="k-btn-dark w-full py-3" pendingText="Sending…">Send request</SubmitButton>
          </div>
        </ActionForm>
      </section>
    </main>
  );
}
