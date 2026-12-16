import { LayoutDashboard, Users, Building2, Briefcase, BadgeCheck, FileSpreadsheet, Megaphone, Settings } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSetting } from "@/lib/settings";
import { ProShell } from "@/components/pro/ProShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const [college, pendingCompanies, pendingAch] = await Promise.all([
    getSetting("collegeName"),
    db.company.count({ where: { status: "PENDING" } }),
    db.achievement.count({ where: { status: "PENDING" } }),
  ]);
  const nav = [
    { href: "/admin", label: "Overview", icon: <LayoutDashboard size={16} />, exact: true },
    { href: "/admin/students", label: "Students", icon: <Users size={16} /> },
    { href: "/admin/companies", label: "Companies", icon: <Building2 size={16} />, badge: pendingCompanies },
    { href: "/admin/drives", label: "Drives", icon: <Briefcase size={16} /> },
    { href: "/admin/verifications", label: "Verifications", icon: <BadgeCheck size={16} />, badge: pendingAch },
    { href: "/admin/results", label: "Results", icon: <FileSpreadsheet size={16} /> },
    { href: "/admin/announcements", label: "Announcements", icon: <Megaphone size={16} /> },
    { href: "/admin/settings", label: "Settings", icon: <Settings size={16} /> },
  ];
  return (
    <ProShell area="Admin" nav={nav} user={{ name: session.name, email: session.email }} subtitle={college}>
      {children}
    </ProShell>
  );
}
