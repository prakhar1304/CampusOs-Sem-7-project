import { LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import { NotificationBell } from "@/components/NotificationBell";
import { logoutAction } from "@/app/actions/auth";
import { initials } from "@/lib/utils";
import { ProNav, type NavItem } from "./ProNav";

/** Professional layout used by the college admin and company portals. */
export function ProShell({ area, nav, user, subtitle, children }: { area: "Admin" | "Company"; nav: NavItem[]; user: { name: string; email: string }; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-sb-bg font-sans text-sb-ink">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sb-line bg-sb-bg px-3 py-4 lg:flex">
        <div className="px-2 pb-5">
          <Logo href={area === "Admin" ? "/admin" : "/company"} sub={area} />
          {subtitle && <p className="mt-2 truncate px-0.5 text-xs text-sb-text">{subtitle}</p>}
        </div>
        <ProNav items={nav} />
        <div className="mt-auto rounded-xl border border-sb-line bg-white p-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-sb-heading text-xs font-semibold text-white">{initials(user.name)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-sb-text">{user.email}</p>
            </div>
            <form action={logoutAction}>
              <button className="rounded-md p-1.5 text-sb-text hover:bg-sb-hover hover:text-sb-ink" title="Sign out">
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-sb-line bg-white/85 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <Logo href={area === "Admin" ? "/admin" : "/company"} sub={area} />
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <NotificationBell theme="p" />
            <form action={logoutAction} className="lg:hidden">
              <button className="p-btn-outline p-btn-sm">Sign out</button>
            </form>
          </div>
        </header>
        <div className="border-b border-sb-line bg-white px-2 py-2 lg:hidden">
          <ProNav items={nav} horizontal />
        </div>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
