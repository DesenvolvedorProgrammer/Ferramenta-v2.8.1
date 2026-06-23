// filepath: components/dashboard/enrichment-badge.tsx
"use client";

import { AlertTriangle, CheckCircle2, Clock, Loader2, SearchX, Sparkles } from "lucide-react";
import type { EnrichmentState } from "@/types/lead";
import { ENRICHMENT_STATE_LABELS } from "@/lib/enrichment-status";
import { cn } from "@/lib/utils";

const stateClass: Record<EnrichmentState, string> = {
  nao_iniciado: "border-slate-700/70 bg-slate-800/50 text-slate-400",
  aguardando: "border-amber-500/25 bg-amber-500/10 text-amber-300",
  processando: "border-indigo-500/30 bg-indigo-500/12 text-indigo-200",
  enriquecido: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  parcial: "border-cyan-500/25 bg-cyan-500/10 text-cyan-300",
  nao_encontrado: "border-slate-500/25 bg-slate-500/10 text-slate-300",
  falhou: "border-rose-500/25 bg-rose-500/10 text-rose-300",
};

function StateIcon({ state }: { state: EnrichmentState }) {
  if (state === "processando") return <Loader2 className="h-3 w-3 animate-spin" />;
  if (state === "enriquecido") return <CheckCircle2 className="h-3 w-3" />;
  if (state === "parcial") return <Sparkles className="h-3 w-3" />;
  if (state === "nao_encontrado") return <SearchX className="h-3 w-3" />;
  if (state === "falhou") return <AlertTriangle className="h-3 w-3" />;
  return <Clock className="h-3 w-3" />;
}

export function EnrichmentBadge({ state, compact = false, className }: { state: EnrichmentState; compact?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium",
        stateClass[state],
        compact && "gap-1 px-1.5 py-0.5 text-[10px]",
        className
      )}
      title={ENRICHMENT_STATE_LABELS[state]}
    >
      <StateIcon state={state} />
      {compact ? ENRICHMENT_STATE_LABELS[state].replace(" enriquecimento", "") : ENRICHMENT_STATE_LABELS[state]}
    </span>
  );
}
