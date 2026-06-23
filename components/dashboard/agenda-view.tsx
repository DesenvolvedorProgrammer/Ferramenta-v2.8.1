// filepath: components/dashboard/agenda-view.tsx
// ─── Agenda Comercial — Follow-ups e tarefas manuais ───────────────────────
// Tela adicionada na v2.8.0 Parte 5. O contato continua manual: a agenda apenas
// organiza tarefas, vencimentos e leads que precisam de atenção comercial.
"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Flame,
  Handshake,
  MessageCircle,
  Plus,
  Target,
  WalletCards,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { EnrichedLead, FollowUpTask, LeadTemperature, ProposalDraft } from "@/types/lead";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type AgendaTaskSource = "followup" | "lead_next";

export interface AgendaTaskCompletePayload {
  taskId: string;
  leadId: string;
  source: AgendaTaskSource;
}

export interface CreateFollowUpInput {
  leadId: string;
  title: string;
  dueDate: string;
}

interface AgendaTaskItem {
  id: string;
  leadId: string;
  companyName: string;
  taskType: string;
  title: string;
  dueDate: string;
  temperature: LeadTemperature;
  score: number;
  completed: boolean;
  source: AgendaTaskSource;
}

interface AgendaViewProps {
  leads: EnrichedLead[];
  followups: FollowUpTask[];
  proposals: ProposalDraft[];
  onCreateFollowUp: (input: CreateFollowUpInput) => void;
  onCompleteTask: (payload: AgendaTaskCompletePayload) => void;
  onOpenLead: (leadId: string) => void;
}

const temperatureLabel: Record<LeadTemperature, string> = {
  frio: "Frio",
  morno: "Morno",
  quente: "Quente",
};

const temperatureClass: Record<LeadTemperature, string> = {
  frio: "border-slate-500/20 bg-slate-500/10 text-slate-300",
  morno: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  quente: "border-rose-500/20 bg-rose-500/10 text-rose-300",
};

export function AgendaView({ leads, followups, proposals, onCreateFollowUp, onCompleteTask, onOpenLead }: AgendaViewProps) {
  const [draft, setDraft] = useState<CreateFollowUpInput>({ leadId: leads[0]?.id ?? "", title: "Follow-up comercial", dueDate: todayIsoDate() });

  useEffect(() => {
    const firstLeadId = leads[0]?.id;
    if (!draft.leadId && firstLeadId) {
      setDraft((current) => ({ ...current, leadId: firstLeadId }));
    }
  }, [draft.leadId, leads]);

  const agendaTasks = useMemo(() => buildAgendaTasks(leads, followups), [leads, followups]);
  const activeTasks = agendaTasks.filter((task) => !task.completed);
  const completedTasks = agendaTasks.filter((task) => task.completed).slice(0, 5);
  const hotLeads = leads
    .filter((lead) => getLeadTemperature(lead) === "quente")
    .sort((a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade)
    .slice(0, 6);

  const today = todayIsoDate();
  const overdueCount = activeTasks.filter((task) => compareIsoDate(task.dueDate, today) < 0).length;
  const todayCount = activeTasks.filter((task) => compareIsoDate(task.dueDate, today) === 0).length;
  const openProposalCount = getOpenProposalCount(leads, proposals);
  const negotiationValue = getNegotiationValue(leads, proposals);

  function submitFollowUp() {
    if (!draft.leadId || !draft.title.trim() || !draft.dueDate) return;
    onCreateFollowUp({ leadId: draft.leadId, title: draft.title.trim(), dueDate: draft.dueDate });
    setDraft({ leadId: draft.leadId, title: "Follow-up comercial", dueDate: todayIsoDate() });
  }

  return (
    <div className="space-y-5">
      <section className="glass-strong relative overflow-hidden rounded-[2rem] p-6 md:p-8">
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl"
          animate={{ opacity: [0.06, 0.16, 0.06], scale: [1, 1.1, 1] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.35em] text-amber-300/80">Agenda comercial</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white md:text-5xl">Follow-ups manuais e tarefas do pipeline.</h2>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-400">
              Controle quem precisa de contato, quais leads estão quentes e quais oportunidades estão em negociação sem criar disparo automático.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/8 px-4 py-3 text-sm text-emerald-200/90">
            Contato manual · Sem automação em massa
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <AgendaMetricCard icon={CalendarClock} label="Follow-ups de hoje" value={todayCount} helper="Vencem na data atual" tone="amber" index={0} />
        <AgendaMetricCard icon={AlertTriangle} label="Follow-ups vencidos" value={overdueCount} helper="Precisam de atenção" tone="rose" index={1} />
        <AgendaMetricCard icon={Flame} label="Leads quentes" value={hotLeads.length} helper="Score alto ou temperatura quente" tone="rose" index={2} />
        <AgendaMetricCard icon={Handshake} label="Propostas abertas" value={openProposalCount} helper="Em rascunho/envio ou pipeline" tone="violet" index={3} />
        <AgendaMetricCard icon={WalletCards} label="Valor em negociação" value={formatCurrency(negotiationValue)} helper="Estimativa do pipeline" tone="emerald" index={4} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <section className="glass-card rounded-[2rem] p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Criar follow-up</h3>
              <p className="text-xs text-slate-500">Adicione uma tarefa manual para um lead.</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <label className="space-y-2">
              <span className="text-xs uppercase tracking-[.25em] text-slate-500">Lead</span>
              <select
                className="flex h-10 w-full rounded-xl border border-indigo-500/15 bg-slate-900/60 px-3.5 py-2 text-sm text-slate-100 outline-none transition-all duration-200 focus:border-indigo-500/50 focus:bg-slate-900/80 focus:ring-2 focus:ring-indigo-500/12"
                value={draft.leadId}
                onChange={(event) => setDraft((current) => ({ ...current, leadId: event.target.value }))}
                disabled={!leads.length}
              >
                {!leads.length && <option value="">Nenhum lead disponível</option>}
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>{lead.name}</option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-xs uppercase tracking-[.25em] text-slate-500">Título da tarefa</span>
              <Input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder="Ex: chamar no WhatsApp" />
            </label>

            <label className="space-y-2">
              <span className="text-xs uppercase tracking-[.25em] text-slate-500">Data</span>
              <Input type="date" value={draft.dueDate} onChange={(event) => setDraft((current) => ({ ...current, dueDate: event.target.value }))} />
            </label>

            <Button onClick={submitFollowUp} className="w-full" disabled={!leads.length || !draft.leadId || !draft.title.trim()}>
              <Plus className="h-4 w-4" /> Criar tarefa
            </Button>
          </div>
        </section>

        <section className="glass-card rounded-[2rem] p-5">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <p className="text-xs uppercase tracking-[.3em] text-indigo-400">Fila manual</p>
              <h3 className="mt-2 text-2xl font-black text-white">Tarefas de follow-up</h3>
            </div>
            <p className="text-sm text-slate-500">{activeTasks.length} ativa(s) · {completedTasks.length} concluída(s) recente(s)</p>
          </div>

          <div className="mt-5 space-y-3">
            {activeTasks.map((task, index) => (
              <AgendaTaskRow key={task.id} task={task} index={index} onComplete={onCompleteTask} onOpenLead={onOpenLead} />
            ))}
            {!activeTasks.length && (
              <EmptyAgendaState
                title="Nenhum follow-up pendente"
                text="Crie uma tarefa manual ou defina o próximo contato de um lead para ele aparecer automaticamente na agenda."
              />
            )}
          </div>

          {!!completedTasks.length && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[.25em] text-slate-600">Concluídas recentemente</p>
              <div className="space-y-2">
                {completedTasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/10 bg-emerald-500/5 px-4 py-3 text-sm">
                    <span className="truncate text-slate-400">{task.companyName} · {task.title}</span>
                    <span className="shrink-0 text-xs text-emerald-300">concluída</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="glass-card rounded-[2rem] p-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="text-xs uppercase tracking-[.3em] text-rose-300/80">Prioridade comercial</p>
            <h3 className="mt-2 text-2xl font-black text-white">Leads quentes em destaque</h3>
          </div>
          <p className="max-w-xl text-sm leading-6 text-slate-500">Use esta área para abrir o lead e decidir manualmente o próximo contato.</p>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {hotLeads.map((lead, index) => (
            <motion.div
              key={lead.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04, type: "spring", stiffness: 160, damping: 20 }}
              whileHover={{ y: -3 }}
              className="rounded-3xl border border-rose-500/15 bg-rose-500/6 p-4 transition-colors hover:border-rose-500/30 hover:bg-rose-500/10"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-white">{lead.name}</p>
                  <p className="mt-1 text-xs text-slate-500">Score {lead.analysis.score_oportunidade}/100 · {lead.city ?? "Cidade não informada"}</p>
                </div>
                <TemperatureBadge temperature={getLeadTemperature(lead)} />
              </div>
              <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-400">{lead.analysis.oportunidade || lead.analysis.diagnostico}</p>
              <Button size="sm" variant="secondary" className="mt-4" onClick={() => onOpenLead(lead.id)}>
                Abrir lead
              </Button>
            </motion.div>
          ))}
          {!hotLeads.length && <EmptyAgendaState title="Nenhum lead quente ainda" text="Quando uma busca trouxer leads com score alto ou temperatura quente, eles aparecerão aqui." />}
        </div>
      </section>
    </div>
  );
}

function AgendaTaskRow({ task, index, onComplete, onOpenLead }: {
  task: AgendaTaskItem;
  index: number;
  onComplete: (payload: AgendaTaskCompletePayload) => void;
  onOpenLead: (leadId: string) => void;
}) {
  const due = getDueStatus(task.dueDate, task.completed);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.035, type: "spring", stiffness: 160, damping: 20 }}
      className="grid gap-3 rounded-3xl border border-indigo-500/12 bg-indigo-500/5 p-4 transition-colors hover:border-indigo-500/25 hover:bg-indigo-500/10 lg:grid-cols-[1.2fr_.9fr_.8fr_.8fr_auto] lg:items-center"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-white">{task.companyName}</p>
        <p className="mt-1 truncate text-xs text-slate-500">{task.title}</p>
      </div>
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <MessageCircle className="h-4 w-4 text-indigo-400" />
        {task.taskType}
      </div>
      <DueBadge label={due.label} tone={due.tone} date={task.dueDate} />
      <TemperatureBadge temperature={task.temperature} score={task.score} />
      <div className="flex flex-wrap gap-2 lg:justify-end">
        <Button size="sm" variant="secondary" onClick={() => onOpenLead(task.leadId)}>Abrir lead</Button>
        <Button size="sm" variant="success" onClick={() => onComplete({ taskId: task.id, leadId: task.leadId, source: task.source })}>
          <CheckCircle2 className="h-4 w-4" /> Concluir
        </Button>
      </div>
    </motion.div>
  );
}

function AgendaMetricCard({ icon: Icon, label, value, helper, tone, index }: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  helper: string;
  tone: "amber" | "rose" | "violet" | "emerald";
  index: number;
}) {
  const classes = {
    amber: "border-amber-500/20 bg-amber-500/10 text-amber-300",
    rose: "border-rose-500/20 bg-rose-500/10 text-rose-300",
    violet: "border-violet-500/20 bg-violet-500/10 text-violet-300",
    emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  }[tone];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.045, type: "spring", stiffness: 170, damping: 20 }}
      whileHover={{ y: -4 }}
      className="glass-card stat-card rounded-3xl p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-slate-600">{label}</p>
          <p className="mt-3 text-2xl font-black text-white tabular-nums">{value}</p>
          <p className="mt-1.5 text-[11px] leading-4 text-slate-500">{helper}</p>
        </div>
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border", classes)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </motion.div>
  );
}

function DueBadge({ label, tone, date }: { label: string; tone: "rose" | "amber" | "emerald" | "slate"; date: string }) {
  const classes = {
    rose: "border-rose-500/20 bg-rose-500/10 text-rose-300",
    amber: "border-amber-500/20 bg-amber-500/10 text-amber-300",
    emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    slate: "border-slate-500/20 bg-slate-500/10 text-slate-300",
  }[tone];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold", classes)}>
        <Clock3 className="h-3.5 w-3.5" /> {label}
      </span>
      <span className="text-xs text-slate-500">{formatDate(date)}</span>
    </div>
  );
}

function TemperatureBadge({ temperature, score }: { temperature: LeadTemperature; score?: number }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold", temperatureClass[temperature])}>
      {temperature === "quente" ? <Flame className="h-3.5 w-3.5" /> : <Target className="h-3.5 w-3.5" />}
      {temperatureLabel[temperature]}{typeof score === "number" ? ` · ${score}` : ""}
    </span>
  );
}

function EmptyAgendaState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state rounded-[2rem] p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
        <CalendarClock className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-xl font-bold text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{text}</p>
    </div>
  );
}

function buildAgendaTasks(leads: EnrichedLead[], followups: FollowUpTask[]): AgendaTaskItem[] {
  const leadsById = new Map(leads.map((lead) => [lead.id, lead]));
  const openFollowupLeadIds = new Set(followups.filter((task) => !task.completed).map((task) => task.leadId));

  const explicitTasks: AgendaTaskItem[] = followups.map((task) => {
    const lead = leadsById.get(task.leadId);
    return {
      id: task.id,
      leadId: task.leadId,
      companyName: lead?.name ?? "Lead não encontrado",
      taskType: "Follow-up manual",
      title: task.title,
      dueDate: normalizeIsoDate(task.dueDate),
      temperature: lead ? getLeadTemperature(lead) : "morno",
      score: lead?.analysis.score_oportunidade ?? 0,
      completed: task.completed,
      source: "followup",
    };
  });

  const leadNextTasks: AgendaTaskItem[] = leads
    .filter((lead) => lead.nextFollowUpAt && !openFollowupLeadIds.has(lead.id))
    .map((lead) => ({
      id: `lead_next_${lead.id}`,
      leadId: lead.id,
      companyName: lead.name,
      taskType: "Próximo contato",
      title: "Contato agendado no lead",
      dueDate: normalizeIsoDate(lead.nextFollowUpAt ?? ""),
      temperature: getLeadTemperature(lead),
      score: lead.analysis.score_oportunidade,
      completed: false,
      source: "lead_next" as const,
    }));

  return [...explicitTasks, ...leadNextTasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return compareIsoDate(a.dueDate, b.dueDate) || b.score - a.score;
  });
}

function getLeadTemperature(lead: EnrichedLead): LeadTemperature {
  if (lead.temperature) return lead.temperature;
  if (lead.analysis.score_oportunidade >= 80 || lead.commercialStatus === "respondeu" || lead.commercialStatus === "reuniao_marcada") return "quente";
  if (lead.analysis.score_oportunidade >= 50 || lead.nextAction === "fazer_followup" || lead.nextAction === "enviar_proposta") return "morno";
  return "frio";
}

function getOpenProposalCount(leads: EnrichedLead[], proposals: ProposalDraft[]) {
  const proposalLeadIds = new Set(proposals.filter((proposal) => ["rascunho", "enviada"].includes(proposal.status)).map((proposal) => proposal.leadId));
  for (const lead of leads) {
    if (lead.nextAction === "enviar_proposta" || lead.commercialStatus === "respondeu" || lead.commercialStatus === "reuniao_marcada") proposalLeadIds.add(lead.id);
  }
  return proposalLeadIds.size;
}

function getNegotiationValue(leads: EnrichedLead[], proposals: ProposalDraft[]) {
  const proposalTotal = proposals
    .filter((proposal) => ["rascunho", "enviada"].includes(proposal.status))
    .reduce((sum, proposal) => sum + Number(proposal.price || 0), 0);
  const leadTotal = leads.reduce((sum, lead) => sum + Number(lead.proposalValue || 0), 0);
  const fallbackPipeline = leads.filter((lead) => lead.nextAction === "enviar_proposta" || lead.commercialStatus === "respondeu" || lead.commercialStatus === "reuniao_marcada").length * 997;
  return proposalTotal + leadTotal || fallbackPipeline;
}

function getDueStatus(value: string, completed: boolean): { label: string; tone: "rose" | "amber" | "emerald" | "slate" } {
  if (completed) return { label: "Concluído", tone: "emerald" };
  const diff = compareIsoDate(value, todayIsoDate());
  if (diff < 0) return { label: "Atrasado", tone: "rose" };
  if (diff === 0) return { label: "Hoje", tone: "amber" };
  return { label: "Futuro", tone: "slate" };
}

function compareIsoDate(a: string, b: string) {
  return normalizeIsoDate(a).localeCompare(normalizeIsoDate(b));
}

function normalizeIsoDate(value: string) {
  if (!value) return todayIsoDate();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return todayIsoDate();
  return date.toISOString().slice(0, 10);
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value: string) {
  return new Date(`${normalizeIsoDate(value)}T12:00:00`).toLocaleDateString("pt-BR");
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

