import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="k-bg min-h-screen font-round">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Link href="/partners" className="hidden rounded-full px-3 py-2 hover:bg-white/70 sm:block">For recruiters</Link>
          <Link href="/login" className="k-btn-light k-btn-sm">Log in</Link>
          <Link href="/signup" className="k-btn-dark k-btn-sm">Join free</Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
