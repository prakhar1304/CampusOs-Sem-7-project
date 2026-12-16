import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions, back }: { title: string; description?: React.ReactNode; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-2 inline-block text-xs font-medium text-sb-text hover:text-sb-ink">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="p-title">{title}</h1>
          {description && <p className="mt-1 p-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon, tone = "blue" }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ReactNode; tone?: "blue" | "green" | "amber" | "purple" | "rose" | "slate" }) {
  const tones = {
    blue: "bg-blue-50 text-sb-heading",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-violet-50 text-violet-600",
    rose: "bg-rose-50 text-rose-600",
    slate: "bg-neutral-100 text-neutral-600",
  };
  return (
    <div className="p-card-pad">
      <div className="flex items-start justify-between">
        <p className="text-sm text-sb-text">{label}</p>
        {icon && <span className={cn("grid h-8 w-8 place-items-center rounded-lg", tones[tone])}>{icon}</span>}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-sb-text">{hint}</p>}
    </div>
  );
}

const STATUS_TONES: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  VERIFIED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
  OPEN: "bg-blue-50 text-blue-700 ring-blue-200",
  CLOSED: "bg-neutral-100 text-neutral-600 ring-neutral-200",
  COMPLETED: "bg-violet-50 text-violet-700 ring-violet-200",
  APPLIED: "bg-sky-50 text-sky-700 ring-sky-200",
  IN_PROCESS: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  SELECTED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  WITHDRAWN: "bg-neutral-100 text-neutral-500 ring-neutral-200",
  CLEARED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  FAILED: "bg-red-50 text-red-700 ring-red-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  DRAFT: "bg-neutral-100 text-neutral-600 ring-neutral-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  INACTIVE: "bg-neutral-100 text-neutral-500 ring-neutral-200",
  PASS: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  FAIL: "bg-red-50 text-red-700 ring-red-200",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className={cn("p-badge", STATUS_TONES[status] ?? "bg-neutral-100 text-neutral-600 ring-neutral-200")}>{label ?? status.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span>;
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-sb-line bg-white px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-sb-text">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Tabs({ tabs, active }: { tabs: { href: string; label: string; count?: number; key: string }[]; active: string }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto border-b border-sb-line">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm", t.key === active ? "border-sb-heading font-medium text-sb-ink" : "border-transparent text-sb-text hover:text-sb-ink")}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 rounded-full bg-neutral-100 px-1.5 text-xs text-neutral-600">{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}

export function Avatar({ name, hue = 220, size = 32 }: { name: string; hue?: number; size?: number }) {
  const init = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span className="grid shrink-0 place-items-center rounded-full font-semibold" style={{ width: size, height: size, fontSize: size * 0.36, background: `hsl(${hue} 80% 92%)`, color: `hsl(${hue} 60% 32%)` }}>
      {init}
    </span>
  );
}
