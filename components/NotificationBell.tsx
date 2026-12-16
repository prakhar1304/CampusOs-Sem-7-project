"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type N = { id: string; title: string; body: string; link: string | null; read: boolean; createdAt: string; type: string };

function ago(d: string) {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

export function NotificationBell({ theme = "p", allHref }: { theme?: "k" | "p"; allHref?: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<N[]>([]);
  const [unread, setUnread] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/notifications", { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      setItems(j.items);
      setUnread(j.unread);
    } catch {}
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const markAll = async () => {
    await fetch("/api/notifications", { method: "POST", body: JSON.stringify({ all: true }) });
    load();
  };
  const markOne = (id: string) => fetch("/api/notifications", { method: "POST", body: JSON.stringify({ id }) }).then(load);

  const k = theme === "k";
  return (
    <div className="relative" ref={box}>
      <button
        aria-label="Notifications"
        onClick={() => setOpen((o) => !o)}
        className={cn("relative grid h-10 w-10 place-items-center rounded-full", k ? "border-[1.5px] border-ink bg-white shadow-neo-sm" : "border border-sb-line bg-white hover:bg-sb-hover")}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className={cn("absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold text-white", k ? "border-[1.5px] border-ink bg-k-hot" : "bg-red-500")}>{unread > 99 ? "99+" : unread}</span>
        )}
      </button>
      {open && (
        <div className={cn("absolute right-0 z-50 mt-2 w-[22rem] overflow-hidden animate-pop", k ? "rounded-2xl border-[1.5px] border-ink bg-white shadow-neo" : "rounded-xl border border-sb-line bg-white shadow-xl")}>
          <div className={cn("flex items-center justify-between px-4 py-3", k ? "border-b-[1.5px] border-ink bg-k-lemon" : "border-b border-sb-line")}>
            <span className={cn("font-semibold", k && "font-display")}>Notifications</span>
            {unread > 0 && (
              <button onClick={markAll} className="flex items-center gap-1 text-xs font-medium text-sb-blue hover:underline">
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto scrollbar-thin">
            {items.length === 0 && <p className="px-4 py-8 text-center text-sm text-neutral-500">You’re all caught up ✨</p>}
            {items.map((n) => {
              const inner = (
                <div className={cn("flex gap-3 px-4 py-3 text-left", !n.read && (k ? "bg-k-sky/60" : "bg-blue-50/60"))}>
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : k ? "bg-k-hot" : "bg-sb-blue")} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug">{n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-neutral-600">{n.body}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-neutral-400">{ago(n.createdAt)}</span>
                </div>
              );
              return n.link ? (
                <Link key={n.id} href={n.link} onClick={() => { markOne(n.id); setOpen(false); }} className="block border-b border-neutral-100 hover:bg-neutral-50">
                  {inner}
                </Link>
              ) : (
                <button key={n.id} onClick={() => markOne(n.id)} className="block w-full border-b border-neutral-100 hover:bg-neutral-50">
                  {inner}
                </button>
              );
            })}
          </div>
          {allHref && (
            <Link href={allHref} onClick={() => setOpen(false)} className="block border-t border-neutral-100 py-2.5 text-center text-xs font-semibold hover:bg-neutral-50">
              View all
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
