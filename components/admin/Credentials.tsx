import { CopyButton } from "@/components/common";

/** Shows a company's login credentials. Credentials are only ever shown here in the admin panel. */
export function Credentials({ email, password, compact }: { email: string; password: string | null; compact?: boolean }) {
  const text = `Campus OS recruiter login\nURL: /login\nEmail: ${email}\nPassword: ${password ?? "(changed by company)"}`;
  return (
    <div className={compact ? "rounded-lg border border-sb-line bg-neutral-50 px-3 py-2 text-xs" : "rounded-lg border border-blue-100 bg-blue-50/60 p-4 text-sm"}>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <span className="text-sb-text">Email</span>
        <span className="font-mono">{email}</span>
        <span className="text-sb-text">Password</span>
        <span className="font-mono">{password ?? <span className="font-sans italic text-sb-text">changed by company</span>}</span>
      </div>
      <CopyButton text={text} label="Copy credentials" className="mt-2 text-xs font-medium text-sb-blue hover:underline" />
    </div>
  );
}
