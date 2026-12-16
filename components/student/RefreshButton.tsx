"use client";
import { RefreshCw } from "lucide-react";
import { useFormStatus } from "react-dom";
import { ActionForm } from "@/components/common";
import { refreshPlatformsAction } from "@/app/actions/student";
import { cn } from "@/lib/utils";

function Btn({ label, className }: { label: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn("k-btn-blue", className)}>
      <RefreshCw size={15} className={pending ? "animate-spin" : ""} />
      {pending ? "Fetching live data…" : label}
    </button>
  );
}

export function RefreshButton({ label = "Refresh my data", className }: { label?: string; className?: string }) {
  return (
    <ActionForm action={refreshPlatformsAction} theme="k" className="flex flex-col items-start">
      <Btn label={label} className={className} />
    </ActionForm>
  );
}
