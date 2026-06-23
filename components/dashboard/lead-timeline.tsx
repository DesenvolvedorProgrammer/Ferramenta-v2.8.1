// filepath: components/dashboard/lead-timeline.tsx
"use client";

import { CalendarClock, CheckCircle2, FileText, MessageCircle, NotebookPen, Phone, Users } from "lucide-react";
import { motion } from "motion/react";
import type { EnrichedLead, FollowUpTask, LeadInteraction, ProposalDraft } from "@/types/lead";
import { formatDateTime } from "@/lib/utils";
import { PROPOSAL_STATUS_LABELS } from "@/lib/proposal";

interface TimelineItem {
  id: string;
  type: string;
  title: string;
  description: string;
  date: string;
  tone: "slate" | "emerald" | "indigo" | "amber" | "rose";
}

export function LeadTimeline({ lead, interactions, followups, proposals }: {
  lead: EnrichedLead;
  interactions: LeadInteraction[];
  followups: FollowUpTask[];
  proposals: ProposalDraft[];
}) {
  const items = buildTimelineItems(lead, interactions, followups, proposals);

  return (
    <section className="mt-7 rounded-[1.5rem] border border-indigo-500/12 bg-white/[.035] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-[.25em] text-slate-400">Timeline comercial</h3>
          <p className="mt-1 text-xs text-slate-600">Notas, mensagens copiadas, follow-ups e propostas deste lead.</p>
        </div>
        <span className="rounded-full border border-indigo-500/15 bg-indigo-500/8 px-3 py-1 text-xs text-indigo-200">{items.length} evento(s)</span>
      </div>

      <div className="mt-5 space-y-3">
        {items.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.03, type: "spring", stiffness: 160, damping: 20 }}
            className="grid gap-3 rounded-2xl border border-white/8 bg-black/15 p-4 sm:grid-cols-[34px_1fr]"
          >
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl border ${toneClasses(item.tone)}`}>
              {iconForType(item.type)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-white">{item.title}</p>
                <span className="text-xs text-slate-500">{formatDateTime(item.date)}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-400">{item.description}</p>
            </div>
          </motion.div>
        ))}

        {!items.length && (
          <div className="rounded-2xl border border-dashed border-indigo-500/20 bg-indigo-500/5 p-6 text-center">
            <NotebookPen className="mx-auto h-8 w-8 text-indigo-300" />
            <p className="mt-3 text-sm font-semibold text-white">Nenhuma interação registrada ainda</p>
            <p className="mt-1 text-xs text-slate-500">Crie uma nota, copie uma mensagem, agende um follow-up ou gere uma proposta para iniciar a timeline.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function buildTimelineItems(lead: EnrichedLead, interactions: LeadInteraction[], followups: FollowUpTask[], proposals: ProposalDraft[]): TimelineItem[] {
  const leadInteractions = interactions
    .filter((item) => item.leadId === lead.id)
    .map<TimelineItem>((item) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      description: item.note || "Interação registrada manualmente.",
      date: item.createdAt,
      tone: item.type === "whatsapp" ? "emerald" : item.type === "proposta" ? "indigo" : item.type === "followup" ? "amber" : "slate",
    }));

  const taskItems = followups
    .filter((task) => task.leadId === lead.id)
    .map<TimelineItem>((task) => ({
      id: `task-${task.id}`,
      type: "followup",
      title: task.completed ? "Follow-up concluído" : "Follow-up criado",
      description: `${task.title}\nVencimento: ${formatDateTime(task.dueDate)}${task.completed ? "\nStatus: concluído" : ""}`,
      date: task.createdAt,
      tone: task.completed ? "emerald" : "amber",
    }));

  const proposalItems = proposals
    .filter((proposal) => proposal.leadId === lead.id)
    .map<TimelineItem>((proposal) => ({
      id: `proposal-${proposal.id}`,
      type: "proposta",
      title: `Proposta ${PROPOSAL_STATUS_LABELS[proposal.status] ?? proposal.status}`,
      description: `${proposal.title}\nOferta: ${proposal.offer}\nValor: R$ ${proposal.price.toLocaleString("pt-BR")}`,
      date: proposal.updatedAt || proposal.createdAt,
      tone: proposal.status === "aprovada" || proposal.status === "aceita" ? "emerald" : proposal.status === "recusada" ? "rose" : "indigo",
    }));

  const createdItem: TimelineItem = {
    id: `created-${lead.id}`,
    type: "lead",
    title: "Lead criado/coletado",
    description: `${lead.name} entrou na base pela fonte ${lead.source}.`,
    date: lead.createdAt,
    tone: "slate",
  };

  return [...leadInteractions, ...taskItems, ...proposalItems, createdItem]
    .filter((item) => Boolean(item.date))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function iconForType(type: string) {
  if (type === "whatsapp") return <MessageCircle className="h-4 w-4" />;
  if (type === "ligacao") return <Phone className="h-4 w-4" />;
  if (type === "followup") return <CalendarClock className="h-4 w-4" />;
  if (type === "proposta") return <FileText className="h-4 w-4" />;
  if (type === "reuniao") return <Users className="h-4 w-4" />;
  if (type === "lead") return <CheckCircle2 className="h-4 w-4" />;
  return <NotebookPen className="h-4 w-4" />;
}

function toneClasses(tone: TimelineItem["tone"]) {
  if (tone === "emerald") return "border-emerald-500/20 bg-emerald-500/10 text-emerald-300";
  if (tone === "indigo") return "border-indigo-500/20 bg-indigo-500/10 text-indigo-300";
  if (tone === "amber") return "border-amber-500/20 bg-amber-500/10 text-amber-300";
  if (tone === "rose") return "border-rose-500/20 bg-rose-500/10 text-rose-300";
  return "border-slate-500/20 bg-slate-500/10 text-slate-300";
}
