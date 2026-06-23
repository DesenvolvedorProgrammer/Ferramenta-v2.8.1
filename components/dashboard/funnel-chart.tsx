"use client";

import { motion } from "motion/react";
import { BarChart3, CheckCircle2, MessageCircle, Send, Sparkles, Target } from "lucide-react";
import type { CommercialStatus, EnrichedLead } from "@/types/lead";
import { cn } from "@/lib/utils";

type FunnelStage = {
  label: string;
  status: CommercialStatus;
  helper: string;
  icon: typeof BarChart3;
  bar: string;
  badge: string;
};

const stages: FunnelStage[] = [
  {
    label: "Novo",
    status: "novo",
    helper: "Entrada bruta",
    icon: BarChart3,
    bar: "from-slate-500/55 via-slate-400/45 to-slate-300/35",
    badge: "border-slate-500/20 bg-slate-500/10 text-slate-300",
  },
  {
    label: "Qualificado",
    status: "qualificado",
    helper: "Bom potencial",
    icon: Target,
    bar: "from-indigo-500/70 via-indigo-400/55 to-indigo-300/35",
    badge: "border-indigo-500/25 bg-indigo-500/10 text-indigo-300",
  },
  {
    label: "Mensagem enviada",
    status: "mensagem_enviada",
    helper: "Primeiro contato",
    icon: Send,
    bar: "from-violet-500/70 via-violet-400/55 to-violet-300/35",
    badge: "border-violet-500/25 bg-violet-500/10 text-violet-300",
  },
  {
    label: "Respondeu",
    status: "respondeu",
    helper: "Interesse aberto",
    icon: MessageCircle,
    bar: "from-amber-500/75 via-amber-400/55 to-amber-300/35",
    badge: "border-amber-500/25 bg-amber-500/10 text-amber-300",
  },
  {
    label: "Reunião",
    status: "reuniao_marcada",
    helper: "Próxima conversa",
    icon: Sparkles,
    bar: "from-emerald-500/75 via-emerald-400/55 to-emerald-300/35",
    badge: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  },
  {
    label: "Fechado",
    status: "cliente_fechado",
    helper: "Virou cliente",
    icon: CheckCircle2,
    bar: "from-white/80 via-indigo-200/60 to-emerald-300/40",
    badge: "border-white/15 bg-white/10 text-white",
  },
];

export function FunnelChart({ leads }: { leads: EnrichedLead[] }) {
  const counts = stages.map((stage) => leads.filter((lead) => lead.commercialStatus === stage.status).length);
  const max = Math.max(1, ...counts);
  const totalInFunnel = counts.reduce((sum, count) => sum + count, 0);
  const closed = counts[stages.length - 1] ?? 0;
  const conversion = totalInFunnel ? Math.round((closed / totalInFunnel) * 100) : 0;

  return (
    <section className="glass-card relative overflow-hidden rounded-[2rem] p-5 md:p-6">
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />
      <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.32em] text-indigo-400">Funil comercial</p>
          <h3 className="mt-2 text-2xl font-black text-white">Pipeline visual dos leads</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Visão rápida do avanço dos leads, sem biblioteca pesada e sem alterar a lógica do CRM.
          </p>
        </div>
        <div className="rounded-2xl border border-indigo-500/15 bg-indigo-500/8 px-4 py-3 text-right">
          <p className="text-[11px] uppercase tracking-[.22em] text-slate-500">Conversão</p>
          <p className="mt-1 text-2xl font-black text-white">{conversion}%</p>
        </div>
      </div>

      <div className="relative mt-6 space-y-3">
        {stages.map((stage, index) => {
          const count = counts[index] ?? 0;
          const width = `${Math.max(10, (count / max) * 100)}%`;
          const Icon = stage.icon;

          return (
            <motion.div
              key={stage.status}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.06, type: "spring", stiffness: 150, damping: 18 }}
              className="group rounded-2xl border border-indigo-500/10 bg-black/18 p-3 transition-all duration-200 hover:border-indigo-500/25 hover:bg-indigo-500/[.055]"
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border", stage.badge)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{stage.label}</p>
                    <p className="text-[11px] text-slate-600">{stage.helper}</p>
                  </div>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[.06] px-2.5 py-1 text-xs font-bold text-slate-300">
                  {count}
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full border border-white/5 bg-white/[.04]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width }}
                  transition={{ delay: 0.1 + index * 0.05, duration: 0.55, ease: "easeOut" }}
                  className={cn("h-full rounded-full bg-gradient-to-r shadow-[0_0_22px_rgba(99,102,241,.16)]", stage.bar)}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
