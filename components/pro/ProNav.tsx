"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; icon: React.ReactNode; badge?: number; exact?: boolean };

export function ProNav({ items, horizontal }: { items: NavItem[]; horizontal?: boolean }) {
  const path = usePathname();
  return (
    <nav className={cn(horizontal ? "flex gap-1 overflow-x-auto scrollbar-thin" : "flex flex-col gap-0.5")}>
      {items.map((it) => {
        const active = it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");
        return (
          <Link
            key={it.href}
            href={it.href}
            className={cn(
              "flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors",
              active ? "bg-white font-medium text-sb-ink shadow-sm ring-1 ring-sb-line" : "text-sb-text hover:bg-sb-hover hover:text-sb-ink",
            )}
          >
            <span className={cn("shrink-0", active ? "text-sb-heading" : "")}>{it.icon}</span>
            <span className="flex-1">{it.label}</span>
            {!!it.badge && <span className="rounded-full bg-sb-heading px-1.5 text-[10px] font-semibold text-white">{it.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
