// filepath: components/dashboard/proposal-builder.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, FileText, RefreshCw, Save, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import type { EnrichedLead, LeadInteraction, ProposalDraft, ProposalDraftStatus } from "@/types/lead";
import { Button } from "@/components/ui/button";
import { buildLocalProposalDraft, buildProposalBlueprint, PROPOSAL_STATUS_LABELS } from "@/lib/proposal";

const STATUS_OPTIONS: ProposalDraftStatus[] = ["rascunho", "enviada", "aprovada", "recusada"];

export function ProposalBuilder({ lead, proposals, isImproving, onSaveProposal, onImproveProposal, onAddInteraction }: {
  lead: EnrichedLead;
  proposals: ProposalDraft[];
  isImproving: boolean;
  onSaveProposal: (proposal: ProposalDraft) => void;
  onImproveProposal: (proposal: ProposalDraft) => Promise<ProposalDraft | undefined>;
  onAddInteraction: (interaction: Omit<LeadInteraction, "id" | "createdAt">) => void;
}) {
  const latestProposal = useMemo(() => {
    return proposals
      .filter((proposal) => proposal.leadId === lead.id)
      .sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime())[0];
  }, [lead.id, proposals]);

  const [draft, setDraft] = useState<ProposalDraft>(() => buildLocalProposalDraft(lead, latestProposal));
  const [feedback, setFeedback] = useState<string>();
  const blueprint = useMemo(() => buildProposalBlueprint(lead), [lead]);

  useEffect(() => {
    setDraft(buildLocalProposalDraft(lead, latestProposal));
    setFeedback(undefined);
  }, [lead, latestProposal]);

  function updateDraft(patch: Partial<ProposalDraft>) {
    setDraft((current) => ({ ...current, ...patch, updatedAt: new Date().toISOString() }));
  }

  function saveDraft(nextDraft = draft, message = "Proposta salva como rascunho.") {
    const normalized = { ...nextDraft, updatedAt: new Date().toISOString() };
    onSaveProposal(normalized);
    setDraft(normalized);
    setFeedback(message);
  }

  async function copyText(text: string, title: string) {
    await navigator.clipboard.writeText(text).catch(() => undefined);
    onAddInteraction({
      leadId: lead.id,
      type: "proposta",
      title,
      note: text.slice(0, 600),
    });
    setFeedback(`${title} copiada. O envio continua manual.`);
  }

  async function improveWithAi() {
    saveDraft(draft, "Proposta salva antes da melhoria com IA.");
    const improved = await onImproveProposal(draft);
    if (improved) {
      setDraft(improved);
      setFeedback("Proposta melhorada com IA local. Revise antes de enviar manualmente.");
      return;
    }
    setFeedback("IA local indisponível. A proposta local foi mantida e continua pronta para copiar.");
  }

  return (
    <section className="mt-7 rounded-[1.5rem] border border-indigo-500/12 bg-white/[.035] p-5">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-[.25em] text-slate-400">Proposta comercial</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Gere um rascunho local, edite os campos e copie manualmente. Ollama é opcional e nunca bloqueia a proposta.</p>
        </div>
        <span className="w-fit rounded-full border border-indigo-500/20 bg-indigo-500/8 px-3 py-1 text-xs text-indigo-200">{PROPOSAL_STATUS_LABELS[draft.status] ?? draft.status}</span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <InsightCard title="Diagnóstico" text={blueprint.diagnostic} />
        <InsightCard title="Problema encontrado" text={blueprint.problem} />
        <InsightCard title="Solução sugerida" text={blueprint.solution} />
        <InsightCard title="Pacote recomendado" text={`${blueprint.packageName} · R$ ${blueprint.recommendedPrice.toLocaleString("pt-BR")} · ${blueprint.deadline}`} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <label className="space-y-2">
          <span className="text-xs text-slate-500">Título</span>
          <input value={draft.title} onChange={(event) => updateDraft({ title: event.target.value })} className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none focus:border-indigo-500/40" />
        </label>
        <label className="space-y-2">
          <span className="text-xs text-slate-500">Oferta / pacote</span>
          <input value={draft.offer} onChange={(event) => updateDraft({ offer: event.target.value })} className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none focus:border-indigo-500/40" />
        </label>
        <label className="space-y-2">
          <span className="text-xs text-slate-500">Preço sugerido</span>
          <input type="number" min={0} value={draft.price} onChange={(event) => updateDraft({ price: Number(event.target.value) })} className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none focus:border-indigo-500/40" />
        </label>
        <label className="space-y-2">
          <span className="text-xs text-slate-500">Prazo</span>
          <input value={draft.deadline} onChange={(event) => updateDraft({ deadline: event.target.value })} className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none focus:border-indigo-500/40" />
        </label>
        <label className="space-y-2 md:col-span-2">
          <span className="text-xs text-slate-500">Status da proposta</span>
          <select value={draft.status === "aceita" ? "aprovada" : draft.status} onChange={(event) => updateDraft({ status: event.target.value as ProposalDraftStatus })} className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none focus:border-indigo-500/40">
            {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{PROPOSAL_STATUS_LABELS[status]}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-5 grid gap-3">
        <label className="space-y-2">
          <span className="text-xs text-slate-500">Mensagem curta para WhatsApp</span>
          <textarea rows={4} value={draft.messageShort} onChange={(event) => updateDraft({ messageShort: event.target.value })} className="w-full rounded-2xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm leading-6 text-white outline-none focus:border-indigo-500/40" />
        </label>
        <label className="space-y-2">
          <span className="text-xs text-slate-500">Proposta completa</span>
          <textarea rows={10} value={draft.messageLong} onChange={(event) => updateDraft({ messageLong: event.target.value })} className="w-full rounded-2xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm leading-6 text-white outline-none focus:border-indigo-500/40" />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => saveDraft()}><Save className="h-4 w-4" /> Salvar proposta</Button>
        <Button size="sm" variant="secondary" onClick={() => copyText(draft.messageShort, "Proposta curta copiada")}><Copy className="h-4 w-4" /> Copiar curta</Button>
        <Button size="sm" variant="secondary" onClick={() => copyText(draft.messageLong, "Proposta completa copiada")}><FileText className="h-4 w-4" /> Copiar completa</Button>
        <Button size="sm" variant="secondary" disabled={isImproving} onClick={improveWithAi}>
          {isImproving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Melhorar proposta com IA
        </Button>
      </div>

      {feedback && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl border border-emerald-500/15 bg-emerald-500/8 px-4 py-3 text-sm text-emerald-200">
          {feedback}
        </motion.p>
      )}
    </section>
  );
}

function InsightCard({ title, text }: { title: string; text: string }) {
  return (
    <motion.div whileHover={{ y: -2 }} className="rounded-2xl border border-indigo-500/12 bg-indigo-500/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-[.2em] text-indigo-300/80">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
    </motion.div>
  );
}
