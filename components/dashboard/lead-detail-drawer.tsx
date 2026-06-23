// filepath: components/dashboard/lead-detail-drawer.tsx
"use client";

import { useState, type ReactNode } from "react";
import {
  CalendarPlus,
  Copy,
  ExternalLink,
  FileText,
  MessageCircle,
  NotebookPen,
  Sparkles,
  X,
} from "lucide-react";
import type {
  CommercialStatus,
  EnrichedLead,
  FollowUpTask,
  LeadInteraction,
  LeadTemperature,
  MessageTone,
  NextAction,
  ProposalDraft,
} from "@/types/lead";
import {
  COMMERCIAL_STATUS_LABELS,
  MESSAGE_TONES,
  NEXT_ACTION_LABELS,
} from "@/lib/constants";
import {
  createWhatsAppPlainUrl,
  createWhatsAppUrl,
  isUsableWhatsApp,
  whatsAppQualityLabel,
} from "@/services/phone";
import { Button } from "@/components/ui/button";
import {
  ScoreBadge,
  ConfidenceBadge,
} from "@/components/dashboard/urgency-badge";
import { EnrichmentBadge } from "@/components/dashboard/enrichment-badge";
import { LeadTimeline } from "@/components/dashboard/lead-timeline";
import { ProposalBuilder } from "@/components/dashboard/proposal-builder";
import { getLeadEnrichmentState } from "@/lib/enrichment-status";
import { formatDateTime } from "@/lib/utils";

export function LeadDetailDrawer({
  lead,
  interactions,
  followups,
  proposals,
  isGenerating,
  onClose,
  onAnalyze,
  onUpdate,
  onGenerateMessage,
  onAddInteraction,
  onCreateFollowUp,
  onSaveProposal,
  onImproveProposal,
}: {
  lead?: EnrichedLead;
  interactions: LeadInteraction[];
  followups: FollowUpTask[];
  proposals: ProposalDraft[];
  isGenerating: boolean;
  onClose: () => void;
  onAnalyze: (lead: EnrichedLead) => void;
  onUpdate: (lead: EnrichedLead) => void;
  onGenerateMessage: (lead: EnrichedLead, tone: MessageTone) => void;
  onAddInteraction: (
    interaction: Omit<LeadInteraction, "id" | "createdAt">,
  ) => void;
  onCreateFollowUp: (input: {
    leadId: string;
    title: string;
    dueDate: string;
  }) => void;
  onSaveProposal: (proposal: ProposalDraft) => void;
  onImproveProposal: (
    proposal: ProposalDraft,
  ) => Promise<ProposalDraft | undefined>;
}) {
  const [noteText, setNoteText] = useState("");
  const [followUpTitle, setFollowUpTitle] = useState(
    "Retornar contato comercial",
  );
  const [followUpDate, setFollowUpDate] = useState("");
  const [localNotice, setLocalNotice] = useState<string>();

  if (!lead) return null;
  const activeLead = lead;

  const canWhatsApp = isUsableWhatsApp(
    activeLead.whatsappQuality,
    activeLead.normalizedPhone,
  );
  const whatsAppUrl = createWhatsAppUrl(
    activeLead.normalizedPhone,
    activeLead.analysis.script_abordagem,
  );
  const plainWhatsAppUrl = createWhatsAppPlainUrl(activeLead.normalizedPhone);
  const temperature = getLeadTemperature(activeLead);
  const latestProposal = proposals
    .filter((proposal) => proposal.leadId === activeLead.id)
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime(),
    )[0];

  async function copyAndRegister(
    text: string,
    title: string,
    type: LeadInteraction["type"] = "whatsapp",
  ) {
    await navigator.clipboard.writeText(text).catch(() => undefined);
    onAddInteraction({
      leadId: activeLead.id,
      type,
      title,
      note: text.slice(0, 600),
    });
    setLocalNotice(`${title} copiada. O contato continua manual.`);
  }

  function createNote() {
    const clean = noteText.trim();
    if (!clean) {
      setLocalNotice("Escreva uma nota antes de salvar.");
      return;
    }

    onAddInteraction({
      leadId: activeLead.id,
      type: "nota",
      title: "Nota comercial",
      note: clean,
    });
    setNoteText("");
    setLocalNotice("Nota registrada na timeline.");
  }

  function createFollowUp() {
    if (!followUpTitle.trim() || !followUpDate) {
      setLocalNotice("Informe título e data para criar o follow-up.");
      return;
    }

    onCreateFollowUp({
      leadId: activeLead.id,
      title: followUpTitle.trim(),
      dueDate: followUpDate,
    });
    onAddInteraction({
      leadId: activeLead.id,
      type: "followup",
      title: "Follow-up criado",
      note: `${followUpTitle.trim()} · ${formatDateTime(followUpDate)}`,
    });
    setLocalNotice("Follow-up criado. O contato deve ser feito manualmente.");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        className="glass-strong h-full w-full max-w-5xl overflow-y-auto p-5 md:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.3em] text-indigo-400">
              Detalhe do lead
            </p>
            <h2 className="mt-2 text-2xl font-black text-white">
              {activeLead.name}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {activeLead.category ?? "Categoria não identificada"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <MetricCard label="Score">
            <ScoreBadge score={activeLead.analysis.score_oportunidade} />
          </MetricCard>
          <MetricCard label="Confiança">
            <ConfidenceBadge value={activeLead.confidenceScore} />
          </MetricCard>
          <MetricCard label="Temperatura">
            <TemperatureBadge temperature={temperature} />
          </MetricCard>
          <MetricCard label="WhatsApp">
            <p className="text-sm font-semibold text-white">
              {whatsAppQualityLabel(activeLead.whatsappQuality)}
            </p>
          </MetricCard>
          <MetricCard label="Proposta">
            <p className="text-sm font-semibold text-white">
              R${" "}
              {(
                activeLead.proposalValue ??
                latestProposal?.price ??
                0
              ).toLocaleString("pt-BR")}
            </p>
          </MetricCard>
          <MetricCard label="Enriquecimento">
            <EnrichmentBadge state={getLeadEnrichmentState(lead)} compact />
          </MetricCard>
        </div>

        <Section title="Controle comercial rápido">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-2">
              <span className="text-xs text-slate-500">Temperatura</span>
              <select
                value={activeLead.temperature ?? temperature}
                onChange={(event) =>
                  onUpdate({
                    ...lead,
                    temperature: event.target.value as LeadTemperature,
                  })
                }
                className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none"
              >
                <option value="frio">Frio</option>
                <option value="morno">Morno</option>
                <option value="quente">Quente</option>
              </select>
            </label>
            <label className="space-y-2">
              <span className="text-xs text-slate-500">
                Valor provável da proposta
              </span>
              <input
                type="number"
                min={0}
                value={activeLead.proposalValue ?? latestProposal?.price ?? ""}
                onChange={(event) =>
                  onUpdate({
                    ...lead,
                    proposalValue: Number(event.target.value),
                  })
                }
                className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none"
              />
            </label>
            <InfoMini
              label="Último contato"
              value={
                activeLead.lastContactAt
                  ? formatDateTime(activeLead.lastContactAt)
                  : "Ainda não registrado"
              }
            />
            <InfoMini
              label="Próximo follow-up"
              value={
                activeLead.nextFollowUpAt
                  ? formatDateTime(activeLead.nextFollowUpAt)
                  : "Sem tarefa pendente"
              }
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                copyAndRegister(
                  activeLead.analysis.script_abordagem,
                  "Mensagem de WhatsApp",
                )
              }
            >
              <Copy className="h-4 w-4" /> Copiar WhatsApp
            </Button>
            {canWhatsApp && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => copyAndRegister(whatsAppUrl, "Link do WhatsApp")}
              >
                <MessageCircle className="h-4 w-4" /> Copiar link
              </Button>
            )}
            {canWhatsApp && (
              <Button size="sm" asChild>
                <a href={whatsAppUrl} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4" /> Abrir WhatsApp
                </a>
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                document.getElementById(`note-${activeLead.id}`)?.focus()
              }
            >
              <NotebookPen className="h-4 w-4" /> Criar nota
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                document.getElementById(`followup-${activeLead.id}`)?.focus()
              }
            >
              <CalendarPlus className="h-4 w-4" /> Criar follow-up
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                document
                  .getElementById(`proposal-${activeLead.id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              <FileText className="h-4 w-4" /> Criar proposta
            </Button>
          </div>
          {localNotice && (
            <p className="mt-4 rounded-2xl border border-emerald-500/15 bg-emerald-500/8 px-4 py-3 text-sm text-emerald-200">
              {localNotice}
            </p>
          )}
        </Section>

        <Section title="Dados do negócio">
          <Info label="Telefone" value={activeLead.phone ?? "Não coletado"} />
          <Info
            label="WhatsApp normalizado"
            value={activeLead.normalizedPhone ?? "Não confirmado"}
          />
          <Info
            label="Link WhatsApp"
            value={plainWhatsAppUrl || "Não gerado"}
            link={plainWhatsAppUrl || undefined}
          />
          <Info label="Endereço" value={activeLead.address ?? "Não coletado"} />
          <Info
            label="Avaliações"
            value={
              activeLead.rating
                ? `${activeLead.rating} • ${activeLead.reviewsCount ?? 0} avaliações`
                : "Não coletado"
            }
          />
          <Info
            label="Site"
            value={activeLead.website ?? "Não encontrado"}
            link={activeLead.website}
          />
          <Info
            label="Instagram"
            value={
              activeLead.instagram.url ??
              activeLead.instagramUrl ??
              missingEnrichmentFieldLabel(lead)
            }
            link={activeLead.instagram.url ?? activeLead.instagramUrl}
          />
          <Info
            label="Instagram via site"
            value={
              activeLead.websiteAudit.discoveredInstagramUrls?.[0] ??
              missingEnrichmentFieldLabel(lead)
            }
            link={activeLead.websiteAudit.discoveredInstagramUrls?.[0]}
          />
          <Info
            label="WhatsApp via site"
            value={
              activeLead.websiteAudit.discoveredWhatsAppUrls?.[0] ??
              missingEnrichmentFieldLabel(lead)
            }
            link={activeLead.websiteAudit.discoveredWhatsAppUrls?.[0]}
          />
          <Info
            label="E-mail público"
            value={
              activeLead.websiteAudit.discoveredEmails?.[0] ??
              missingEnrichmentFieldLabel(lead)
            }
          />
          <Info
            label="Google Maps"
            value="Abrir perfil"
            link={activeLead.mapsUrl}
          />
        </Section>

        <Section title="Notas e follow-up manual">
          <div className="grid gap-3 xl:grid-cols-2">
            <div className="rounded-2xl border border-indigo-500/12 bg-black/15 p-4">
              <label className="space-y-2">
                <span className="text-xs text-slate-500">Nova nota</span>
                <textarea
                  id={`note-${activeLead.id}`}
                  rows={5}
                  value={noteText}
                  onChange={(event) => setNoteText(event.target.value)}
                  placeholder="Ex: cliente pediu retorno na sexta, tem interesse em site institucional..."
                  className="w-full rounded-2xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm leading-6 text-white outline-none"
                />
              </label>
              <Button size="sm" className="mt-3" onClick={createNote}>
                <NotebookPen className="h-4 w-4" /> Salvar nota
              </Button>
            </div>
            <div className="rounded-2xl border border-indigo-500/12 bg-black/15 p-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                <label className="space-y-2">
                  <span className="text-xs text-slate-500">
                    Título do follow-up
                  </span>
                  <input
                    id={`followup-${activeLead.id}`}
                    value={followUpTitle}
                    onChange={(event) => setFollowUpTitle(event.target.value)}
                    className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none"
                  />
                </label>
                <label className="space-y-2">
                  <span className="text-xs text-slate-500">Data</span>
                  <input
                    type="datetime-local"
                    value={followUpDate}
                    onChange={(event) => setFollowUpDate(event.target.value)}
                    className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none"
                  />
                </label>
              </div>
              <Button size="sm" className="mt-3" onClick={createFollowUp}>
                <CalendarPlus className="h-4 w-4" /> Criar follow-up
              </Button>
            </div>
          </div>
        </Section>

        <Section title="Auditoria digital automática">
          <Signal label="Site encontrado" value={Boolean(activeLead.website)} />
          <Signal
            label="Site funciona"
            value={
              activeLead.websiteAudit.checked &&
              !activeLead.websiteAudit.appearsBroken
            }
          />
          <Signal label="SSL/HTTPS" value={activeLead.websiteAudit.hasSsl} />
          <Signal
            label="Botão WhatsApp no site"
            value={activeLead.websiteAudit.hasWhatsAppButton}
          />
          <Signal
            label="Instagram encontrado"
            value={
              activeLead.instagram.status === "public_read" ||
              Boolean(activeLead.instagram.url)
            }
          />
          <Signal
            label="Usa Linktree/agregador"
            value={
              activeLead.websiteAudit.usesLinktree ||
              activeLead.websiteAudit.isLikelyAggregator
            }
            invert
          />
          {activeLead.websiteAudit.notes.map((note) => (
            <p
              key={note}
              className="rounded-xl border border-indigo-500/12 bg-indigo-500/5 px-3 py-2 text-xs text-slate-400"
            >
              {note}
            </p>
          ))}
        </Section>

        <Section title="IA Local e abordagem">
          <p className="text-sm leading-6 text-slate-300">
            <strong className="text-white">Diagnóstico:</strong>{" "}
            {activeLead.analysis.diagnostico}
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            <strong className="text-white">Oportunidade:</strong>{" "}
            {activeLead.analysis.oportunidade}
          </p>
          <div className="mt-4 rounded-2xl border border-techGreen/20 bg-techGreen/10 p-4 text-sm leading-6 text-zinc-100">
            {activeLead.analysis.script_abordagem}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                copyAndRegister(
                  activeLead.analysis.script_abordagem,
                  "Mensagem de abordagem",
                )
              }
            >
              <Copy className="h-4 w-4" /> Copiar mensagem
            </Button>
            {canWhatsApp && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => copyAndRegister(whatsAppUrl, "Link do WhatsApp")}
              >
                <Copy className="h-4 w-4" /> Copiar link WhatsApp
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={isGenerating}
              onClick={() => onAnalyze(lead)}
            >
              <Sparkles className="h-4 w-4" /> Reanalisar lead
            </Button>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {MESSAGE_TONES.slice(0, 8).map((tone) => (
              <Button
                key={tone.value}
                size="sm"
                variant="secondary"
                disabled={isGenerating}
                onClick={() => onGenerateMessage(lead, tone.value)}
              >
                {tone.label}
              </Button>
            ))}
          </div>
        </Section>

        <Section title="Ações comerciais">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-xs text-slate-500">Status</span>
              <select
                value={activeLead.commercialStatus}
                onChange={(event) =>
                  onUpdate({
                    ...lead,
                    commercialStatus: event.target.value as CommercialStatus,
                  })
                }
                className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none"
              >
                {Object.entries(COMMERCIAL_STATUS_LABELS).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label className="space-y-2">
              <span className="text-xs text-slate-500">Próxima ação</span>
              <select
                value={activeLead.nextAction}
                onChange={(event) =>
                  onUpdate({
                    ...lead,
                    nextAction: event.target.value as NextAction,
                  })
                }
                className="w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-3 py-3 text-sm text-white outline-none"
              >
                {Object.entries(NEXT_ACTION_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {activeLead.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-indigo-500/12 bg-indigo-500/5 px-3 py-1 text-xs text-slate-300"
              >
                {tag}
              </span>
            ))}
          </div>
        </Section>

        <div id={`proposal-${activeLead.id}`}>
          <ProposalBuilder
            lead={activeLead}
            proposals={proposals}
            isImproving={isGenerating}
            onSaveProposal={onSaveProposal}
            onImproveProposal={onImproveProposal}
            onAddInteraction={onAddInteraction}
          />
        </div>

        <LeadTimeline
          lead={activeLead}
          interactions={interactions}
          followups={followups}
          proposals={proposals}
        />

        <Section title="Evidências">
          {activeLead.evidence.length ? (
            activeLead.evidence.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-2xl border border-indigo-500/12 bg-indigo-500/5 p-3 text-sm text-slate-300 hover:bg-white/10"
              >
                <span>
                  {item.label}
                  <small className="ml-2 text-slate-500">{item.note}</small>
                </span>
                <ExternalLink className="h-4 w-4" />
              </a>
            ))
          ) : (
            <p className="text-sm text-slate-500">
              Nenhuma evidência registrada.
            </p>
          )}
        </Section>
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7 rounded-[1.5rem] border border-indigo-500/12 bg-white/[.035] p-5">
      <h3 className="mb-4 text-sm font-bold uppercase tracking-[.25em] text-slate-400">
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function MetricCard({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-indigo-500/12 bg-indigo-500/5 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function InfoMini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-indigo-500/12 bg-black/15 p-3">
      <span className="text-xs text-slate-500">{label}</span>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function Info({
  label,
  value,
  link,
}: {
  label: string;
  value: string;
  link?: string;
}) {
  const content = <p className="break-words text-sm text-zinc-200">{value}</p>;
  return (
    <div className="grid gap-1 rounded-xl bg-black/15 p-3 sm:grid-cols-[150px_1fr]">
      <span className="text-xs text-slate-500">{label}</span>
      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="break-words text-sm text-indigo-400 hover:underline"
        >
          {value}
        </a>
      ) : (
        content
      )}
    </div>
  );
}

function Signal({
  label,
  value,
  invert = false,
}: {
  label: string;
  value: boolean;
  invert?: boolean;
}) {
  const good = invert ? !value : value;
  return (
    <div className="flex items-center justify-between rounded-xl bg-black/15 p-3 text-sm">
      <span className="text-slate-300">{label}</span>
      <span className={good ? "text-indigo-400" : "text-red-300"}>
        {value ? "Sim" : "Não"}
      </span>
    </div>
  );
}

function TemperatureBadge({ temperature }: { temperature: LeadTemperature }) {
  const classes =
    temperature === "quente"
      ? "border-rose-500/25 bg-rose-500/10 text-rose-200"
      : temperature === "morno"
        ? "border-amber-500/25 bg-amber-500/10 text-amber-200"
        : "border-sky-500/25 bg-sky-500/10 text-sky-200";
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${classes}`}
    >
      {temperature}
    </span>
  );
}

function getLeadTemperature(lead: EnrichedLead): LeadTemperature {
  if (lead.temperature) return lead.temperature;
  if (lead.analysis.score_oportunidade >= 80) return "quente";
  if (lead.analysis.score_oportunidade >= 55) return "morno";
  return "frio";
}

function missingEnrichmentFieldLabel(lead: EnrichedLead) {
  const state = getLeadEnrichmentState(lead);
  if (state === "processando") return "Processando";
  if (state === "aguardando") return "Aguardando enriquecimento";
  if (state === "falhou") return "Não encontrado / falhou";
  return "Não encontrado";
}
