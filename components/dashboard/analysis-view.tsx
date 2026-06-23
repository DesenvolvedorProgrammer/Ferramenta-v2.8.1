// filepath: components/dashboard/analysis-view.tsx
"use client";

import { motion } from "motion/react";
import type { ElementType, ReactNode } from "react";
import { Bot, CheckCircle2, Copy, Gauge, MessageCircle, Radar, Sparkles, Zap } from "lucide-react";
import type { EnrichedLead, EnrichmentScope, OperationLog } from "@/types/lead";
import { createWhatsAppPlainUrl, createWhatsAppUrl, isUsableWhatsApp, whatsAppQualityLabel } from "@/services/phone";
import { Button } from "@/components/ui/button";
import { ScoreBadge, ConfidenceBadge } from "@/components/dashboard/urgency-badge";
import { OperationConsole } from "@/components/dashboard/operation-console";
import { EnrichmentBatchPanel, type EnrichmentBatchMode, type EnrichmentBatchProgress } from "@/components/dashboard/enrichment-batch-panel";
import { EnrichmentBadge } from "@/components/dashboard/enrichment-badge";
import { getLeadEnrichmentState } from "@/lib/enrichment-status";

export function AnalysisView({
  leads,
  isAnalyzing,
  logs,
  enrichmentProgress,
  onAnalyzeAll,
  onEnrich,
  onBatchEnrich,
  onClearStuckEnrichment,
  onAnalyzeLead,
  onSelect,
}: {
  leads: EnrichedLead[];
  isAnalyzing: boolean;
  logs: OperationLog[];
  enrichmentProgress: EnrichmentBatchProgress;
  onAnalyzeAll: () => void;
  onEnrich: (scope?: EnrichmentScope) => void;
  onBatchEnrich: (mode: EnrichmentBatchMode) => void;
  onClearStuckEnrichment: () => void;
  onAnalyzeLead: (lead: EnrichedLead) => void;
  onSelect: (lead: EnrichedLead) => void;
}) {
  const sorted = [...leads].sort((a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade);
  const aiDone = leads.filter((lead) => hasAiAnalysis(lead)).length;
  const fallback = leads.filter((lead) => lead.tags.includes("Análise padrão") || lead.tags.includes("Análise padrão rápida")).length;
  const pending = Math.max(0, leads.length - aiDone - fallback);
  const enrichmentDone = leads.filter((lead) => getLeadEnrichmentState(lead) === "enriquecido").length;
  const enrichmentAttention = leads.filter((lead) => ["parcial", "nao_encontrado", "falhou"].includes(getLeadEnrichmentState(lead))).length;
  const topLead = sorted[0];

  if (!leads.length) {
    return (
      <section className="glass-strong relative overflow-hidden rounded-[2rem] p-8 text-center">
        <AnimatedGridGlow />
        <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white">
          <Bot className="h-7 w-7" />
        </div>
        <h2 className="relative mt-5 text-2xl font-black text-white">Nenhum lead para analisar ainda.</h2>
        <p className="relative mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-400">Vá em Busca de Leads, colete empresas por nicho e cidade, depois volte aqui para a IA explicar onde está a oportunidade comercial.</p>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className="glass-strong relative overflow-hidden rounded-[2rem] p-6 md:p-7">
        <AnimatedGridGlow />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Central de análise</p>
            <h2 className="mt-3 max-w-4xl text-3xl font-black tracking-tight text-white md:text-5xl">IA Local trabalhando como consultor comercial.</h2>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-400">Aqui a IA explica por que abordar cada empresa, qual problema digital foi encontrado, qual oferta faz sentido e qual mensagem usar no WhatsApp. A análise roda em lote controlado para não travar notebook com 8GB RAM.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => topLead && onSelect(topLead)} disabled={!topLead}>Ver melhor lead</Button>
            <Button variant="secondary" onClick={() => onEnrich("incompletos")} disabled={isAnalyzing || !leads.length}>Enriquecer dados</Button>
            <Button variant="secondary" onClick={() => onEnrich("top")} disabled={isAnalyzing || !leads.length}>Enriquecer top</Button>
            <Button variant="secondary" onClick={() => onEnrich("sem_instagram")} disabled={isAnalyzing || !leads.length}>Buscar Instagram</Button>
            <Button variant="secondary" onClick={() => onEnrich("sem_whatsapp")} disabled={isAnalyzing || !leads.length}>Buscar WhatsApp</Button>
            <Button onClick={onAnalyzeAll} disabled={isAnalyzing || !leads.length}>
              <Sparkles className="h-4 w-4" /> {isAnalyzing ? "Analisando..." : "Analisar melhores com IA"}
            </Button>
          </div>
        </div>
      </section>

      <OperationConsole logs={logs} />

      <EnrichmentBatchPanel
        leads={leads}
        progress={enrichmentProgress}
        disabled={isAnalyzing}
        onRun={onBatchEnrich}
        onClearStuck={onClearStuckEnrichment}
      />

      <div className="grid gap-4 md:grid-cols-4">
        <AnalysisMetric icon={Radar} label="Leads na fila" value={String(leads.length)} />
        <AnalysisMetric icon={CheckCircle2} label="IA Local aplicada" value={String(aiDone)} />
        <AnalysisMetric icon={Zap} label="Enriquecidos" value={String(enrichmentDone)} />
        <AnalysisMetric icon={Gauge} label="Atenção/reprocesso" value={String(enrichmentAttention + pending)} />
      </div>

      {topLead && <BestLeadCard lead={topLead} onSelect={onSelect} />}

      <section className="glass-card overflow-hidden rounded-[2rem]">
        <div className="border-b border-indigo-500/12 p-5">
          <h3 className="text-xl font-bold text-white">Fila de análise por prioridade</h3>
          <p className="mt-1 text-sm text-slate-500">Use análise individual nos leads mais importantes ou rode o lote dos melhores scores.</p>
        </div>
        <div className="divide-y divide-white/10">
          {sorted.map((lead, index) => (
            <motion.div
              key={lead.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.025, 0.35), type: "spring", stiffness: 160, damping: 20 }}
              className="grid gap-4 p-5 transition hover:bg-indigo-500/4 xl:grid-cols-[280px_130px_1fr_240px_260px]"
            >
              <div>
                <button onClick={() => onSelect(lead)} className="text-left text-base font-bold text-white hover:text-zinc-200">{lead.name}</button>
                <p className="mt-1 text-xs text-slate-500">{lead.category ?? "Categoria não identificada"}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <SmallPill>{lead.analysis.status_link}</SmallPill>
                  <SmallPill>{analysisStatusLabel(lead)}</SmallPill>
                  <EnrichmentBadge state={getLeadEnrichmentState(lead)} compact />
                </div>
              </div>

              <div className="space-y-2">
                <ScoreBadge score={lead.analysis.score_oportunidade} />
                <ConfidenceBadge value={lead.confidenceScore} />
              </div>

              <div>
                <p className="text-xs uppercase tracking-[.24em] text-slate-500">Por que ir nessa empresa</p>
                <p className="mt-2 text-sm leading-6 text-slate-300">{lead.analysis.motivo_score}</p>
                <p className="mt-2 text-xs leading-5 text-slate-500">{lead.analysis.diagnostico}</p>
              </div>

              <div className="space-y-2 text-sm">
                <InfoLine label="WhatsApp" value={whatsAppQualityLabel(lead.whatsappQuality)} />
                <InfoLine label="Telefone" value={lead.phone ?? "Não coletado"} />
                <InfoLine label="Instagram" value={lead.instagram.url || lead.instagramUrl || lead.websiteAudit.discoveredInstagramUrls?.[0] ? "Encontrado" : "Não confirmado"} />
                <InfoLine label="Site" value={lead.website ? "Encontrado" : "Não encontrado"} />
              </div>

              <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                <Button size="sm" variant="secondary" onClick={() => onSelect(lead)}>Detalhes</Button>
                <Button size="sm" variant="secondary" disabled={isAnalyzing} onClick={() => onAnalyzeLead(lead)}><Sparkles className="h-4 w-4" /> Analisar lead</Button>
                <WhatsAppActions lead={lead} />
              </div>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}

function BestLeadCard({ lead, onSelect }: { lead: EnrichedLead; onSelect: (lead: EnrichedLead) => void }) {
  const canWhatsApp = isUsableWhatsApp(lead.whatsappQuality, lead.normalizedPhone);
  return (
    <section className="glass-card rounded-[2rem] p-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.35em] text-white/60">Oportunidade recomendada</p>
          <h3 className="mt-3 text-2xl font-black text-white">{lead.name}</h3>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">{lead.analysis.oportunidade}</p>
          <div className="mt-4 rounded-2xl border border-indigo-500/12 bg-black/30 p-4 text-sm leading-6 text-zinc-200">{lead.analysis.script_abordagem}</div>
        </div>
        <div className="rounded-3xl border border-indigo-500/12 bg-indigo-500/4 p-5">
          <ScoreBadge score={lead.analysis.score_oportunidade} />
          <p className="mt-4 text-sm text-slate-400">{lead.analysis.motivo_score}</p>
          <div className="mt-5 flex flex-col gap-2">
            <Button variant="secondary" onClick={() => onSelect(lead)}>Abrir diagnóstico completo</Button>
            {canWhatsApp && <Button asChild><a href={createWhatsAppUrl(lead.normalizedPhone, lead.analysis.script_abordagem)} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> Chamar no WhatsApp</a></Button>}
          </div>
        </div>
      </div>
    </section>
  );
}

function AnalysisMetric({ icon: Icon, label, value }: { icon: ElementType; label: string; value: string }) {
  return (
    <motion.div whileHover={{ y: -4, scale: 1.01 }} transition={{ type: "spring", stiffness: 220, damping: 18 }} className="glass-card rounded-3xl p-5">
      <div className="flex items-center justify-between"><p className="text-sm text-slate-400">{label}</p><Icon className="h-5 w-5 text-indigo-300" /></div>
      <p className="mt-3 text-3xl font-black text-white">{value}</p>
    </motion.div>
  );
}

function WhatsAppActions({ lead }: { lead: EnrichedLead }) {
  const canWhatsApp = isUsableWhatsApp(lead.whatsappQuality, lead.normalizedPhone);
  const plain = createWhatsAppPlainUrl(lead.normalizedPhone);
  const withText = createWhatsAppUrl(lead.normalizedPhone, lead.analysis.script_abordagem);
  if (!canWhatsApp) return <Button size="sm" variant="secondary" disabled>Sem WhatsApp</Button>;
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => navigator.clipboard.writeText(plain)}><Copy className="h-4 w-4" /> Link</Button>
      <Button size="sm" asChild><a href={withText} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> Chamar</a></Button>
    </>
  );
}

function analysisStatusLabel(lead: EnrichedLead) {
  if (hasAiAnalysis(lead)) return "IA Local";
  if (lead.tags.includes("Análise padrão") || lead.tags.includes("Análise padrão rápida")) return "Análise padrão";
  return "Aguardando IA";
}

function hasAiAnalysis(lead: EnrichedLead) {
  return lead.tags.includes("IA Local") || lead.analysis.confianca === "alta";
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return <p className="flex justify-between gap-3 rounded-xl bg-black/20 px-3 py-2"><span className="text-slate-500">{label}</span><span className="text-right text-zinc-200">{value}</span></p>;
}

function SmallPill({ children }: { children: ReactNode }) {
  return <span className="rounded-full border border-indigo-500/12 bg-indigo-500/5 px-2 py-1 text-[11px] text-slate-400">{children}</span>;
}

function AnimatedGridGlow() {
  return (
    <>
      <motion.div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" animate={{ opacity: [0.08, 0.2, 0.08], scale: [1, 1.12, 1] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-zinc-400/10 blur-3xl" animate={{ opacity: [0.04, 0.16, 0.04], x: [0, 24, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} />
    </>
  );
}
