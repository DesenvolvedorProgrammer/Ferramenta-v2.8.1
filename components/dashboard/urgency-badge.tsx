import { cn } from "@/lib/utils";

export function ScoreBadge({ score }: { score: number }) {
  if (score >= 80) {
    return (
      <span className="badge-high inline-flex min-w-16 items-center justify-center rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums">
        {score}<span className="text-indigo-400/60 font-normal ml-0.5">/100</span>
      </span>
    );
  }
  if (score >= 50) {
    return (
      <span className="badge-medium inline-flex min-w-16 items-center justify-center rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums">
        {score}<span className="text-amber-400/60 font-normal ml-0.5">/100</span>
      </span>
    );
  }
  return (
    <span className="badge-low inline-flex min-w-16 items-center justify-center rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums">
      {score}<span className="opacity-40 font-normal ml-0.5">/100</span>
    </span>
  );
}

export function ConfidenceBadge({ value }: { value: number }) {
  const label = value >= 75 ? "Alta" : value >= 50 ? "Média" : "Baixa";
  const cls = value >= 75 ? "badge-success" : value >= 50 ? "badge-medium" : "badge-low";
  return (
    <span className={cn("inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-medium", cls)}>
      {label}
    </span>
  );
}

export function StatusBadge({ label, variant = "default" }: { label: string; variant?: "default" | "success" | "warning" | "info" | "error" }) {
  const styles = {
    default: "badge-low",
    success: "badge-success",
    warning: "badge-medium",
    info: "badge-high",
    error: "bg-rose-500/10 border border-rose-500/20 text-rose-300",
  };
  return (
    <span className={cn("inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-medium", styles[variant])}>
      {label}
    </span>
  );
}
