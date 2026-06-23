// filepath: components/dashboard/enrichment-batch-panel.tsx
"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Database, Eraser, RefreshCw, RotateCcw, SearchX, Sparkles } from "lucide-react";
import type { EnrichedLead, EnrichmentState } from "@/types/lead";
import { countEnrichmentStates, ENRICHMENT_STATE_LABELS } from "@/lib/enrichment-status";
import { Button } from "@/components/ui/button";
import { EnrichmentBadge } from "@/components/dashboard/enrichment-badge";
import { cn } from "@/lib/utils";

export type EnrichmentBatchMode = "pendentes" | "falhas" | "parciais";

export interface EnrichmentBatchProgress {
  running: boolean;
  total: number;
  processed: number;
  enriched: number;
  partial: number;
  notFound: number;
  failed: number;
  currentLabel?: string;
  lastResult?: string;
  message?: string;
}

export const EMPTY_ENRICHMENT_PROGRESS: EnrichmentBatchProgress = {
  running: false,
  total: 0,
  processed: 0,
  enriched: 0,
  partial: 0,
  notFound: 0,
  failed: 0,
};

export function EnrichmentBatchPanel({
  leads,
  progress,
  disabled,
  onRun,
  onClearStuck,
}: {
  leads: EnrichedLead[];
  progress: EnrichmentBatchProgress;
  disabled?: boolean;
  onRun: (mode: EnrichmentBatchMode) => void;
  onClearStuck: () => void;
}) {
  const counts = countEnrichmentStates(leads);
  const total = Math.max(progress.total, 1);
  const percent = progress.running || progress.total > 0 ? Math.round((progress.processed / total) * 100) : 0;
  const hasStuck = counts.aguardando + counts.processando > 0;

  return (
    <section className="glass-card overflow-hidden rounded-[2rem]">
      <div className="flex flex-col gap-5 border-b border-indigo-500/12 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.28em] text-indigo-300">Fila de enriquecimento</p>
          <h3 className="mt-2 text-2xl font-black text-white">Processamento em lotes controlados</h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Enriquecimento manual e seguro: processa poucos leads por lote, mostra progresso e nunca deixa um lead preso para sempre como aguardando.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => onRun("pendentes")} disabled={disabled || progress.running || !leads.length}>
            <Database className="h-4 w-4" /> Enriquecer todos em lotes
          </Button>
          <Button variant="secondary" onClick={() => onRun("falhas")} disabled={disabled || progress.running || !counts.falhou}>
            <RotateCcw className="h-4 w-4" /> Reprocessar falhas
          </Button>
          <Button variant="secondary" onClick={() => onRun("parciais")} disabled={disabled || progress.running || !(counts.parcial + counts.nao_encontrado)}>
            <RefreshCw className="h-4 w-4" /> Reprocessar parciais
          </Button>
          <Button variant="danger" onClick={onClearStuck} disabled={disabled || progress.running || !hasStuck}>
            <Eraser className="h-4 w-4" /> Limpar status travados
          </Button>
        </div>
      </div>

      <div className="grid gap-4 p-5 xl:grid-cols-[1.1fr_.9fr]">
        <div className="rounded-3xl border border-indigo-500/12 bg-black/20 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-white">{progress.running ? progress.currentLabel ?? "Processando lote..." : "Pronto para processar"}</p>
              <p className="mt-1 text-xs text-slate-500">
                {progress.total > 0 ? `Processando ${Math.min(progress.processed, progress.total)} de ${progress.total}` : "Escolha uma ação para iniciar a fila."}
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              {progress.running ? <RefreshCw className="h-4 w-4 animate-spin text-indigo-300" /> : <CheckCircle2 className="h-4 w-4 text-emerald-300" />}
              {percent}%
            </div>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full border border-indigo-500/15 bg-slate-950/70">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400"
              initial={false}
              animate={{ width: `${percent}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-4">
            <ProgressMini label="Enriquecidos" value={progress.enriched} icon={<CheckCircle2 className="h-3.5 w-3.5" />} tone="emerald" />
            <ProgressMini label="Parciais" value={progress.partial} icon={<Sparkles className="h-3.5 w-3.5" />} tone="cyan" />
            <ProgressMini label="Não encontrados" value={progress.notFound} icon={<SearchX className="h-3.5 w-3.5" />} tone="slate" />
            <ProgressMini label="Falhas" value={progress.failed} icon={<AlertTriangle className="h-3.5 w-3.5" />} tone="rose" />
          </div>
          {(progress.lastResult || progress.message) && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-slate-400">
              {progress.lastResult && <p><span className="text-slate-200">Último resultado:</span> {progress.lastResult}</p>}
              {progress.message && <p className="text-slate-500">{progress.message}</p>}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-indigo-500/12 bg-indigo-500/4 p-5">
          <p className="text-sm font-semibold text-white">Status atuais dos leads</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {(Object.keys(counts) as EnrichmentState[]).map((state) => (
              <div key={state} className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-black/20 px-3 py-2">
                <EnrichmentBadge state={state} compact />
                <span className={cn("text-sm font-bold text-white", counts[state] === 0 && "text-slate-600")}>{counts[state]}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">
            {ENRICHMENT_STATE_LABELS.nao_encontrado} e {ENRICHMENT_STATE_LABELS.parcial.toLowerCase()} podem ser reprocessados manualmente, sem qualquer automação de contato.
          </p>
        </div>
      </div>
    </section>
  );
}

function ProgressMini({ label, value, icon, tone }: { label: string; value: number; icon: ReactNode; tone: "emerald" | "cyan" | "slate" | "rose" }) {
  const toneClass = {
    emerald: "border-emerald-500/20 bg-emerald-500/8 text-emerald-300",
    cyan: "border-cyan-500/20 bg-cyan-500/8 text-cyan-300",
    slate: "border-slate-500/20 bg-slate-500/8 text-slate-300",
    rose: "border-rose-500/20 bg-rose-500/8 text-rose-300",
  }[tone];

  return (
    <div className={cn("rounded-2xl border px-3 py-2", toneClass)}>
      <div className="flex items-center gap-1.5 text-[11px] font-medium">{icon}{label}</div>
      <p className="mt-1 text-2xl font-black text-white">{value}</p>
    </div>
  );
}
