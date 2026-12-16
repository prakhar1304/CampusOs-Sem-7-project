import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { ActionForm, SubmitButton } from "@/components/common";
import { getAllowedDomains } from "@/lib/settings";
import { GraduationCap, Building2, ShieldCheck } from "lucide-react";

export const metadata = { title: "Log in" };

const ERRORS: Record<string, string> = {
  inactive: "Your account is inactive. Please contact the placement cell.",
  company: "Your company account is not active.",
  profile: "We couldn't find your student profile.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const domains = await getAllowedDomains();
  return (
    <main className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 md:grid-cols-2 md:pt-12">
      <section className="hidden md:block">
        <span className="k-chip bg-k-lemon">One login · three portals</span>
        <h1 className="mt-4 font-display text-5xl font-bold leading-[1.05] tracking-tight">
          Welcome back to <span className="k-hl">Campus OS</span>.
        </h1>
        <p className="mt-4 max-w-md text-lg text-neutral-700">Sign in once — we take you to the right place based on who you are.</p>
        <div className="mt-8 grid max-w-md gap-3">
          {[
            { icon: <GraduationCap size={18} />, t: "Students", d: `Sign in with your college email (${domains.map((d) => "@" + d).join(", ")})`, c: "bg-k-blue" },
            { icon: <ShieldCheck size={18} />, t: "Placement cell", d: "College admins manage students, companies & results", c: "bg-k-purple" },
            { icon: <Building2 size={18} />, t: "Recruiters", d: "Use the credentials shared by the placement cell", c: "bg-k-yellow" },
          ].map((r) => (
            <div key={r.t} className="k-card flex items-center gap-3 p-3.5">
              <span className={`grid h-10 w-10 place-items-center rounded-xl border-[1.5px] border-ink ${r.c}`}>{r.icon}</span>
              <div>
                <p className="font-display font-bold">{r.t}</p>
                <p className="text-sm text-neutral-600">{r.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="k-card mx-auto w-full max-w-md p-7">
        <h2 className="font-display text-3xl font-bold">Log in</h2>
        <p className="mt-1 text-sm text-neutral-600">Students, placement cell and recruiters all sign in here.</p>
        {sp.error && ERRORS[sp.error] && <p className="mt-4 rounded-xl border-[1.5px] border-ink bg-red-100 px-3 py-2 text-sm font-semibold">{ERRORS[sp.error]}</p>}
        <ActionForm action={loginAction} theme="k" className="mt-6 space-y-4">
          <input type="hidden" name="next" value={sp.next ?? ""} />
          <div>
            <label className="k-label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" placeholder={`yourname@${domains[0] ?? "college.edu"}`} className="k-input" />
          </div>
          <div>
            <label className="k-label" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" placeholder="••••••••" className="k-input" />
          </div>
          <SubmitButton className="k-btn-dark w-full py-3" pendingText="Signing in…">Log in →</SubmitButton>
        </ActionForm>
        <p className="mt-5 text-center text-sm text-neutral-600">
          New student? <Link href="/signup" className="font-bold underline decoration-k-hot decoration-2 underline-offset-2">Create your account</Link>
        </p>
        <p className="mt-1 text-center text-sm text-neutral-600">
          Recruiter? <Link href="/partners" className="font-bold underline decoration-k-cta decoration-2 underline-offset-2">Request campus access</Link>
        </p>
      </section>
    </main>
  );
}
