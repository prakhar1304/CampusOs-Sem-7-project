"use client";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

export type ActionState = { ok?: string; error?: string } | null;

export function SubmitButton({ children, className, pendingText, name, value, formAction, title }: { children: React.ReactNode; className?: string; pendingText?: string; name?: string; value?: string; formAction?: (fd: FormData) => void; title?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value} formAction={formAction} title={title}>
      {pending ? pendingText ?? "Working…" : children}
    </button>
  );
}

/** Form wrapper for server actions that return { ok } / { error }. Shows the message inline. */
export function ActionForm({
  action,
  children,
  className,
  theme = "p",
  resetOnSuccess = false,
  onSuccess,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  theme?: "k" | "p";
  resetOnSuccess?: boolean;
  onSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state?.error && (
        <p className={cn("mt-3 text-sm", theme === "k" ? "rounded-xl border-[1.5px] border-ink bg-red-100 px-3 py-2 font-semibold" : "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700")}>{state.error}</p>
      )}
      {state?.ok && (
        <p className={cn("mt-3 text-sm", theme === "k" ? "rounded-xl border-[1.5px] border-ink bg-k-mint px-3 py-2 font-semibold" : "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-700")}>{state.ok}</p>
      )}
    </form>
  );
}

export function ConfirmButton({ children, className, message, name, value }: { children: React.ReactNode; className?: string; message: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

export function CopyButton({ text, className, label = "Copy" }: { text: string; className?: string; label?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={(e) => {
        navigator.clipboard.writeText(text);
        const el = e.currentTarget;
        const old = el.textContent;
        el.textContent = "Copied!";
        setTimeout(() => (el.textContent = old), 1200);
      }}
    >
      {label}
    </button>
  );
}
