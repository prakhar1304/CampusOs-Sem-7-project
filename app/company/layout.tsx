import { LayoutDashboard, Briefcase, Users, Award, Settings } from "lucide-react";
import { requireCompany } from "@/lib/auth";
import { ProShell } from "@/components/pro/ProShell";
import { db } from "@/lib/db";

export default async function CompanyLayout({ children }: { children: React.ReactNode }) {
  const { session, company } = await requireCompany();
  const inProcess = await db.application.count({ where: { drive: { companyId: company.id }, status: "APPLIED" } });
  return (
    <ProShell
      area="Company"
      subtitle={company.name}
      user={{ name: session.name, email: session.email }}
      nav={[
        { href: "/company", label: "Dashboard", icon: <LayoutDashboard size={16} />, exact: true },
        { href: "/company/drives", label: "Drives & pipeline", icon: <Briefcase size={16} />, badge: inProcess || undefined },
        { href: "/company/talent", label: "Talent", icon: <Users size={16} /> },
        { href: "/company/selected", label: "Selected", icon: <Award size={16} /> },
        { href: "/company/account", label: "Account", icon: <Settings size={16} /> },
      ]}
    >
      {children}
    </ProShell>
  );
}
