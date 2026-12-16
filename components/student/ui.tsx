import Link from "next/link";
import { cn } from "@/lib/utils";
import { tierFor } from "@/lib/points";

export function KHeader({ title, highlight, sub, actions, emoji }: { title: string; highlight?: string; sub?: React.ReactNode; actions?: React.ReactNode; emoji?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="k-title">
          {emoji && <span className="mr-2">{emoji}</span>}
          {title} {highlight && <span className="k-hl">{highlight}</span>}
        </h1>
        {sub && <p className="mt-1.5 text-neutral-600">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KAvatar({ name, hue = 260, size = 40, className }: { name: string; hue?: number; size?: number; className?: string }) {
  const init = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className={cn("grid shrink-0 place-items-center rounded-full border-[1.5px] border-ink font-display font-bold", className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue} 85% 85%)` }}
    >
      {init}
    </span>
  );
}

export function TierPill({ points, className }: { points: number; className?: string }) {
  const t = tierFor(points);
  return (
    <span className={cn("k-chip", className)} style={{ background: t.color + "33" }}>
      <span>{t.emoji}</span> {t.name}
    </span>
  );
}

export function XPBar({ points, className }: { points: number; className?: string }) {
  const t = tierFor(points);
  return (
    <div className={className}>
      <div className="mb-1 flex justify-between text-xs font-bold">
        <span>
          {t.emoji} {t.name} · Lv {t.level}
        </span>
        <span className="text-neutral-600">{t.next ? `${t.toNext} pts to ${t.next.name}` : "Max tier!"}</span>
      </div>
      <div className="k-progress">
        <div style={{ width: `${Math.max(4, t.progress * 100)}%` }} />
      </div>
    </div>
  );
}

export function KStat({ label, value, color = "bg-white", icon, sub }: { label: string; value: React.ReactNode; color?: string; icon?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className={cn("k-card p-4", color)}>
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-neutral-700">
        {label}
        {icon}
      </div>
      <p className="mt-1 font-display text-3xl font-bold">{value}</p>
      {sub && <p className="mt-0.5 text-xs font-semibold text-neutral-600">{sub}</p>}
    </div>
  );
}

export function KEmpty({ emoji = "🌱", title, text, action }: { emoji?: string; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="k-card-flat border-dashed bg-white/70 px-6 py-12 text-center">
      <div className="text-4xl">{emoji}</div>
      <p className="mt-2 font-display text-xl font-bold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-neutral-600">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const STATUS: Record<string, string> = {
  APPLIED: "bg-k-sky",
  IN_PROCESS: "bg-k-yellow",
  SELECTED: "bg-k-mint",
  REJECTED: "bg-red-200",
  WITHDRAWN: "bg-neutral-200",
  PENDING: "bg-k-lemon",
  VERIFIED: "bg-k-mint",
  OPEN: "bg-k-mint",
  CLOSED: "bg-neutral-200",
  COMPLETED: "bg-k-lilac",
  ACTIVE: "bg-k-yellow",
  DECLINED: "bg-neutral-200",
  CLEARED: "bg-k-mint",
  FAILED: "bg-red-200",
  TODO: "bg-white",
  SOLVED: "bg-k-mint",
  REVISIT: "bg-k-yellow",
  PASS: "bg-k-mint",
  FAIL: "bg-red-200",
};
export function KStatus({ status, label }: { status: string; label?: string }) {
  return <span className={cn("k-chip", STATUS[status] ?? "bg-white")}>{label ?? status.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span>;
}

export function KTabs({ tabs, active }: { tabs: { key: string; label: string; href: string; count?: number }[]; active: string }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} className={cn("k-chip px-3.5 py-1.5 text-sm", t.key === active ? "bg-ink text-white" : "bg-white hover:bg-k-lemon")}>
          {t.label}
          {t.count !== undefined && <span className={cn("ml-1 rounded-full px-1.5 text-[11px]", t.key === active ? "bg-white/20" : "bg-neutral-100")}>{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}

export function DifficultyTag({ d }: { d: string }) {
  const c = d === "EASY" ? "bg-emerald-100 text-emerald-800" : d === "HARD" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800";
  return <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-bold", c)}>{d[0] + d.slice(1).toLowerCase()}</span>;
}
