import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("grid h-8 w-8 place-items-center rounded-lg border-[1.5px] border-ink bg-k-pink shadow-[2px_2px_0_#0e0e0e]", className)}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#0e0e0e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 19 L10 7 L14 13 L16.5 9.5 L21 19 Z" fill="#fff" />
        <path d="M16.5 4.5 v3 M15 6h3" />
      </svg>
    </span>
  );
}

export function Logo({ href = "/", sub, className }: { href?: string; sub?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)}>
      <LogoMark className="shrink-0" />
      <span className="whitespace-nowrap font-display text-xl font-bold tracking-tight">Campus OS</span>
      {sub && <span className="shrink-0 rounded-md bg-neutral-900 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">{sub}</span>}
    </Link>
  );
}
