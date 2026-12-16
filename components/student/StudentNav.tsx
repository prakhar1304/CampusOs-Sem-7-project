"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Plug, Trophy, Briefcase, ClipboardList, Users, Swords, MessagesSquare, ListChecks, Award, LineChart, GraduationCap, UserRound } from "lucide-react";

const ITEMS = [
  { href: "/student", label: "Home", icon: LayoutDashboard, color: "bg-k-yellow", exact: true },
  { href: "/student/analytics", label: "Analytics", icon: LineChart, color: "bg-k-sky" },
  { href: "/student/leaderboard", label: "Leaderboard", icon: Trophy, color: "bg-k-lemon" },
  { href: "/student/platforms", label: "Platforms", icon: Plug, color: "bg-k-blue" },
  { href: "/student/achievements", label: "Achievements", icon: Award, color: "bg-k-pink" },
  { href: "/student/openings", label: "Openings", icon: Briefcase, color: "bg-k-mint" },
  { href: "/student/applications", label: "My applications", icon: ClipboardList, color: "bg-k-peach" },
  { href: "/student/sheets", label: "Sheets", icon: ListChecks, color: "bg-k-purple" },
  { href: "/student/challenges", label: "P2P Challenges", icon: Swords, color: "bg-k-pink" },
  { href: "/student/qna", label: "Q&A", icon: MessagesSquare, color: "bg-k-sky" },
  { href: "/student/groups", label: "Groups", icon: Users, color: "bg-k-mint" },
  { href: "/student/results", label: "Results", icon: GraduationCap, color: "bg-k-lilac" },
  { href: "/student/profile", label: "Profile", icon: UserRound, color: "bg-k-yellow" },
];

export function StudentNav({ horizontal, counts = {} }: { horizontal?: boolean; counts?: Record<string, number> }) {
  const path = usePathname();
  return (
    <nav className={cn(horizontal ? "flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-thin" : "flex flex-col gap-1")}>
      {ITEMS.map(({ href, label, icon: Icon, color, exact }) => {
        const active = exact ? path === href : path === href || path.startsWith(href + "/");
        const count = counts[href];
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "group flex items-center gap-2.5 whitespace-nowrap rounded-2xl px-2.5 py-2 text-sm font-semibold transition-all",
              active ? "border-[1.5px] border-ink bg-white shadow-neo-sm" : "border-[1.5px] border-transparent hover:border-ink/20 hover:bg-white/70",
            )}
          >
            <span className={cn("grid h-7 w-7 place-items-center rounded-lg border-[1.5px] border-ink", active ? color : "bg-white")}>
              <Icon size={15} strokeWidth={2.4} />
            </span>
            <span className="flex-1">{label}</span>
            {!!count && <span className="rounded-full border-[1.5px] border-ink bg-k-hot px-1.5 text-[10px] font-bold text-white">{count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
