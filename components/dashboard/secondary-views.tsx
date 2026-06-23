// filepath: components/dashboard/secondary-views.tsx
// ─── Views Secundárias: CRM, Campanhas, Vendas, Templates, Configurações ─────
// Todas as views não-principais do painel são renderizadas aqui por condicional.
// Candidato a split em arquivos separados em v2.8.x.
"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  BarChart3,
  CheckCircle2,
  Circle,
  Clock3,
  Copy,
  Globe2,
  Plus,
  Send,
  ShieldAlert,
  Tags,
  Target,
  TrendingUp,
  Upload,
  WalletCards,
} from "lucide-react";
import type { Campaign, CommercialStatus, EnrichedLead, OfferSettings, SalesEntry, SearchHistoryItem } from "@/types/lead";
import { COMMERCIAL_STATUS_LABELS, DEFAULT_OFFERS, NEXT_ACTION_LABELS } from "@/lib/constants";
import { COMMERCIAL_TEMPLATES, TEMPLATE_CATEGORIES, TEMPLATE_NICHES, getTemplateNicheLabel, inferTemplateNiche, renderCommercialTemplate, type CommercialTemplateCategory, type CommercialTemplateNiche } from "@/lib/commercial-templates";
import { createId } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FunnelChart } from "@/components/dashboard/funnel-chart";

type DashboardMetric = {
  label: string;
  value: string | number;
  helper: string;
  icon: typeof BarChart3;
  tone: "indigo" | "violet" | "emerald" | "amber" | "rose" | "slate";
};

const metricTone = {
  indigo: "border-indigo-500/20 bg-indigo-500/10 text-indigo-300",
  violet: "border-violet-500/20 bg-violet-500/10 text-violet-300",
  emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  amber: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  rose: "border-rose-500/20 bg-rose-500/10 text-rose-300",
  slate: "border-slate-500/20 bg-slate-500/10 text-slate-300",
};

export function DashboardOverview({ leads, salesEntries }: { leads: EnrichedLead[]; salesEntries: SalesEntry[] }) {
  const totalLeads = leads.length;
  const hotLeads = leads.filter((lead) => lead.analysis.score_oportunidade >= 80).length;
  const followUpsToday = leads.filter((lead) => lead.nextAction === "fazer_followup" || lead.nextAction === "aguardar_resposta").length;
  const openProposals = leads.filter((lead) => lead.nextAction === "enviar_proposta" || ["respondeu", "reuniao_marcada"].includes(lead.commercialStatus)).length;
  const meetings = leads.filter((lead) => lead.commercialStatus === "reuniao_marcada").length;
  const closed = leads.filter((lead) => lead.commercialStatus === "cliente_fechado").length;
  const monthlyRevenue = getCurrentMonthRevenue(salesEntries);
  const websiteSales = salesEntries.reduce((sum, entry) => sum + entry.websiteSales, 0);
  const negotiationValue = openProposals * 997 + meetings * 497;
  const estimatedRevenue = Math.round(hotLeads * 79 + openProposals * 179 + meetings * 349 + closed * 997);

  const cards: DashboardMetric[] = [
    { label: "Leads totais", value: totalLeads, helper: "Base atual captada", icon: BarChart3, tone: "indigo" },
    { label: "Leads quentes", value: hotLeads, helper: "Score acima de 80", icon: Target, tone: "rose" },
    { label: "Follow-ups de hoje", value: followUpsToday, helper: "Próxima ação ativa", icon: Clock3, tone: "amber" },
    { label: "Propostas abertas", value: openProposals, helper: "Resposta, reunião ou proposta", icon: Send, tone: "violet" },
    { label: "Valor em negociação", value: formatCurrency(negotiationValue), helper: "Estimativa do pipeline", icon: WalletCards, tone: "emerald" },
    { label: "Sites vendidos", value: websiteSales, helper: "Lançamentos manuais", icon: Globe2, tone: "indigo" },
    { label: "Receita estimada", value: formatCurrency(estimatedRevenue), helper: "Potencial ponderado", icon: TrendingUp, tone: "emerald" },
  ];

  return (
    <div className="space-y-5">
      <HeroCopy />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        {cards.map((card, index) => (
          <DashboardMetricCard key={card.label} item={card} index={index} />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        <FunnelChart leads={leads} />

        <section className="glass-card relative overflow-hidden rounded-[2rem] p-6">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="relative">
            <p className="text-xs uppercase tracking-[.28em] text-emerald-300/70">Receita líquida</p>
            <p className="mt-3 text-4xl font-black text-white">{formatCurrency(monthlyRevenue)}</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Total lançado manualmente neste mês. Use a aba Vendas de sites para cadastrar por dia.
            </p>
            <MiniBars entries={salesEntries} />
          </div>
        </section>
      </div>

      <section className="glass-card rounded-[2rem] p-6">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.3em] text-indigo-400">Operação recomendada</p>
            <h3 className="mt-2 text-2xl font-black text-white">Rotina comercial premium</h3>
          </div>
          <p className="max-w-xl text-sm leading-6 text-slate-500">
            Sequência simples para transformar dados públicos em conversas qualificadas, mantendo controle humano no contato.
          </p>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {["Buscar leads", "Enriquecer dados", "Criar campanha", "Executar follow-up"].map((item, index) => (
            <motion.div
              key={item}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05, type: "spring", stiffness: 160, damping: 18 }}
              className="group rounded-2xl border border-indigo-500/12 bg-indigo-500/5 p-4 transition-all duration-200 hover:-translate-y-1 hover:border-indigo-500/25 hover:bg-indigo-500/10"
            >
              <p className="text-xs text-indigo-400">0{index + 1}</p>
              <p className="mt-2 font-semibold text-white">{item}</p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Etapa desenhada para avançar o funil sem travar a busca ou alterar a lógica principal.
              </p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}

function DashboardMetricCard({ item, index }: { item: DashboardMetric; index: number }) {
  const Icon = item.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.045, type: "spring", stiffness: 170, damping: 20 }}
      whileHover={{ y: -4 }}
      className="glass-card stat-card group relative overflow-hidden rounded-3xl p-4"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[.18em] text-slate-600">{item.label}</p>
          <p className="mt-3 truncate text-2xl font-black text-white tabular-nums">{item.value}</p>
          <p className="mt-1.5 text-[11px] leading-4 text-slate-500">{item.helper}</p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${metricTone[item.tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </motion.div>
  );
}

function HeroCopy() {
  const steps = ["Coleta segura", "Enriquecimento", "Score comercial", "WhatsApp pronto"];

  return (
    <section className="glass-strong relative overflow-hidden rounded-[2rem] p-6 md:p-8">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        animate={{ opacity: [0.08, 0.18, 0.08], scale: [1, 1.12, 1] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl"
        animate={{ opacity: [0.04, 0.13, 0.04], x: [0, 18, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="relative grid gap-8 xl:grid-cols-[1fr_420px] xl:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.35em] text-white/55">Produto SaaS local v2.8.0</p>
          <h2 className="mt-4 max-w-4xl text-4xl font-black tracking-tight text-gradient md:text-6xl">
            Oportunidades locais priorizadas por inteligência comercial.
          </h2>
          <p className="mt-5 max-w-3xl text-base leading-7 text-slate-400">
            Visual mais premium, funil comercial claro e métricas executivas sem mexer no motor de busca, enriquecimento, CRM ou Hub de Sites.
          </p>
        </div>
        <div className="surface-inset rounded-[2rem] p-4">
          {steps.map((step, index) => (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.12, type: "spring", stiffness: 160, damping: 18 }}
              className="mb-3 flex items-center justify-between rounded-2xl border border-indigo-500/12 bg-black/35 px-4 py-3 last:mb-0"
            >
              <span className="text-sm font-semibold text-white">{step}</span>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-black">0{index + 1}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SalesView({ salesEntries, onChange }: { salesEntries: SalesEntry[]; onChange: (entries: SalesEntry[]) => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [draft, setDraft] = useState<SalesEntry>({ id: createId("sale"), date: today, websiteSales: 0, netRevenue: 0, note: "" });
  const currentMonth = new Date().toISOString().slice(0, 7);
  const entriesThisMonth = salesEntries.filter((entry) => entry.date.startsWith(currentMonth));
  const monthlyRevenue = entriesThisMonth.reduce((sum, entry) => sum + entry.netRevenue, 0);
  const monthlySales = entriesThisMonth.reduce((sum, entry) => sum + entry.websiteSales, 0);

  function addEntry() {
    if (!draft.date) return;
    onChange([{ ...draft, id: createId("sale"), websiteSales: Number(draft.websiteSales || 0), netRevenue: Number(draft.netRevenue || 0) }, ...salesEntries]);
    setDraft({ id: createId("sale"), date: today, websiteSales: 0, netRevenue: 0, note: "" });
  }

  function removeEntry(id: string) {
    onChange(salesEntries.filter((entry) => entry.id !== id));
  }

  return (
    <div className="space-y-5">
      <section className="glass-strong rounded-[2rem] p-6">
        <p className="text-xs uppercase tracking-[.35em] text-indigo-400">Controle manual</p>
        <h2 className="mt-2 text-3xl font-black text-white">Vendas de sites e receita líquida</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
          Sem banco de dados por enquanto: os lançamentos ficam salvos no navegador via localStorage. Você registra cada dia manualmente e o painel calcula o mês.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Vendas de site no mês" value={String(monthlySales)} />
        <MetricCard label="Receita líquida do mês" value={formatCurrency(monthlyRevenue)} />
        <MetricCard label="Dias lançados" value={String(entriesThisMonth.length)} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <section className="glass-card rounded-[2rem] p-5">
          <h3 className="text-xl font-bold text-white">Lançar resultado do dia</h3>
          <div className="mt-5 space-y-4">
            <label className="space-y-2">
              <span className="text-xs uppercase tracking-[.25em] text-slate-500">Data</span>
              <Input type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} />
            </label>
            <label className="space-y-2">
              <span className="text-xs uppercase tracking-[.25em] text-slate-500">Vendas de site</span>
              <Input type="number" min={0} value={draft.websiteSales} onChange={(event) => setDraft({ ...draft, websiteSales: Number(event.target.value) })} />
            </label>
            <label className="space-y-2">
              <span className="text-xs uppercase tracking-[.25em] text-slate-500">Receita líquida</span>
              <Input type="number" min={0} step="0.01" value={draft.netRevenue} onChange={(event) => setDraft({ ...draft, netRevenue: Number(event.target.value) })} />
            </label>
            <label className="space-y-2">
              <span className="text-xs uppercase tracking-[.25em] text-slate-500">Observação</span>
              <Input value={draft.note ?? ""} onChange={(event) => setDraft({ ...draft, note: event.target.value })} placeholder="Ex: cliente de landing page" />
            </label>
            <Button onClick={addEntry} className="w-full">
              <Plus className="h-4 w-4" /> Salvar lançamento
            </Button>
          </div>
        </section>

        <section className="glass-card rounded-[2rem] p-5">
          <h3 className="text-xl font-bold text-white">Calendário financeiro do mês</h3>
          <MonthlyBars entries={salesEntries} />
          <div className="mt-6 divide-y divide-white/10">
            {salesEntries.map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid gap-3 py-3 text-sm md:grid-cols-[140px_1fr_1fr_1fr_auto]"
              >
                <span className="text-slate-300">{formatDate(entry.date)}</span>
                <span className="text-slate-400">{entry.websiteSales} venda(s)</span>
                <span className="font-semibold text-white">{formatCurrency(entry.netRevenue)}</span>
                <span className="text-slate-500">{entry.note}</span>
                <button onClick={() => removeEntry(entry.id)} className="text-xs text-red-300 transition-colors hover:text-red-200">
                  remover
                </button>
              </motion.div>
            ))}
            {!salesEntries.length && (
              <div className="py-2">
                <EmptyPanel title="Nenhuma receita lançada ainda" text="Cadastre o primeiro resultado para ativar os gráficos e os indicadores do dashboard." />
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function CrmKanban({ leads, onStatusChange }: { leads: EnrichedLead[]; onStatusChange: (id: string, status: CommercialStatus) => void }) {
  const statuses = Object.keys(COMMERCIAL_STATUS_LABELS) as CommercialStatus[];

  if (!leads.length) {
    return <EmptyPanel title="CRM aguardando leads" text="Faça uma busca ou carregue uma lista para começar a mover oportunidades no funil comercial." />;
  }

  return (
    <div className="table-scrollbar overflow-x-auto pb-3">
      <div className="grid min-w-[1300px] grid-cols-8 gap-4">
        {statuses.map((status, index) => {
          const column = leads.filter((lead) => lead.commercialStatus === status);
          return (
            <motion.section
              key={status}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.035, type: "spring", stiffness: 160, damping: 20 }}
              className="glass-card rounded-[1.5rem] p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-white">{COMMERCIAL_STATUS_LABELS[status]}</h3>
                <span className="rounded-full border border-white/10 bg-white/10 px-2 py-1 text-xs text-slate-400">{column.length}</span>
              </div>
              <div className="mt-4 space-y-3">
                {column.map((lead) => (
                  <motion.div
                    key={lead.id}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl border border-indigo-500/12 bg-indigo-500/5 p-3 transition-colors hover:border-indigo-500/25 hover:bg-indigo-500/10"
                  >
                    <p className="text-sm font-semibold text-white">{lead.name}</p>
                    <p className="mt-2 text-xs text-slate-500">Score {lead.analysis.score_oportunidade}/100</p>
                    <p className="mt-1 text-[11px] text-slate-600">{NEXT_ACTION_LABELS[lead.nextAction]}</p>
                    <select
                      className="mt-3 w-full rounded-xl border border-indigo-500/12 bg-zinc-950/60 px-2 py-2 text-xs text-zinc-200"
                      value={lead.commercialStatus}
                      onChange={(e) => onStatusChange(lead.id, e.target.value as CommercialStatus)}
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>{COMMERCIAL_STATUS_LABELS[s]}</option>
                      ))}
                    </select>
                  </motion.div>
                ))}
                {!column.length && <p className="rounded-2xl border border-dashed border-indigo-500/12 bg-white/[.025] p-4 text-center text-xs text-slate-600">Sem leads nesta etapa</p>}
              </div>
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}

export function CampaignsView({ campaigns, leads, onCreate }: { campaigns: Campaign[]; leads: EnrichedLead[]; onCreate: () => void }) {
  return (
    <div className="space-y-5">
      <div className="glass-card rounded-[2rem] p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.3em] text-indigo-400">Outreach</p>
            <h2 className="mt-2 text-2xl font-bold text-white">Campanhas</h2>
            <p className="mt-2 text-sm text-slate-400">Agrupe oportunidades por nicho, cidade ou oferta e acompanhe a abordagem.</p>
          </div>
          <Button onClick={onCreate} disabled={!leads.length}>
            <Plus className="h-4 w-4" /> Criar campanha com leads atuais
          </Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {campaigns.map((campaign, index) => (
          <motion.div
            key={campaign.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
            whileHover={{ y: -4 }}
            className="glass-card rounded-[1.7rem] p-5"
          >
            <p className="text-xs uppercase tracking-[.25em] text-indigo-400">{campaign.status.replace("_", " ")}</p>
            <h3 className="mt-3 text-xl font-bold text-white">{campaign.name}</h3>
            <p className="mt-2 text-sm text-slate-400">{campaign.objective}</p>
            <p className="mt-4 text-sm text-slate-300">Oferta: {campaign.offer}</p>
            <p className="mt-2 text-sm text-slate-500">
              {campaign.leadIds.length} leads • {leads.filter((lead) => campaign.leadIds.includes(lead.id) && lead.commercialStatus !== "novo").length} chamados
            </p>
          </motion.div>
        ))}
      </div>
      {!campaigns.length && <EmptyPanel title="Nenhuma campanha criada" text="Depois da busca, crie uma campanha para organizar as abordagens por nicho e cidade." />}
    </div>
  );
}

export function HistoryView({ history }: { history: SearchHistoryItem[] }) {
  return (
    <div className="glass-card rounded-[2rem] p-5">
      <h2 className="text-2xl font-bold text-white">Histórico de buscas</h2>
      <div className="mt-5 divide-y divide-white/10">
        {history.map((item) => (
          <div key={item.id} className="grid gap-3 py-4 md:grid-cols-6">
            <p className="font-semibold text-white">{item.niche}</p>
            <p className="text-slate-400">{item.city}</p>
            <p className="text-slate-400">{item.total} leads</p>
            <p className="text-slate-400">{item.withoutSite} sem site</p>
            <p className="text-slate-400">{item.validWhatsApp} WhatsApp</p>
            <p className="text-slate-500">{new Date(item.createdAt).toLocaleString("pt-BR")}</p>
          </div>
        ))}
      </div>
      {!history.length && <EmptyPanel title="Nenhuma busca salva ainda" text="Quando você buscar leads, as sessões recentes vão aparecer aqui para consulta rápida." />}
    </div>
  );
}

export function TemplatesView({ leads = [], selectedLead, onSelectLead }: { leads?: EnrichedLead[]; selectedLead?: EnrichedLead; onSelectLead?: (lead: EnrichedLead) => void }) {
  const [category, setCategory] = useState<CommercialTemplateCategory | "todos">("todos");
  const [niche, setNiche] = useState<CommercialTemplateNiche | "todos">("todos");
  const [leadId, setLeadId] = useState(selectedLead?.id ?? "");
  const [copyNotice, setCopyNotice] = useState<string | undefined>();

  const currentLeadId = leadId || selectedLead?.id || "";
  const activeLead = leads.find((lead) => lead.id === currentLeadId) ?? selectedLead;
  const suggestedNiche = inferTemplateNiche(activeLead);
  const filteredTemplates = COMMERCIAL_TEMPLATES.filter((template) => {
    const matchesCategory = category === "todos" || template.category === category;
    const matchesNiche = niche === "todos" || template.niche === niche || template.niche === "geral";
    return matchesCategory && matchesNiche;
  });

  async function copyTemplate(templateId: string, mode: "preview" | "lead") {
    const template = COMMERCIAL_TEMPLATES.find((item) => item.id === templateId);
    if (!template) return;
    const text = renderCommercialTemplate(template, mode === "lead" ? activeLead : undefined);
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopyNotice(mode === "lead" && activeLead ? `Template aplicado e copiado para ${activeLead.name}. Envio continua manual.` : "Template copiado. Cole manualmente no canal de atendimento.");
  }

  function handleLeadChange(nextLeadId: string) {
    setLeadId(nextLeadId);
    const lead = leads.find((item) => item.id === nextLeadId);
    if (lead) {
      onSelectLead?.(lead);
      setNiche(inferTemplateNiche(lead));
    }
  }

  return (
    <div className="space-y-5">
      <section className="glass-strong relative overflow-hidden rounded-[2rem] p-6">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
          <div>
            <p className="text-xs uppercase tracking-[.35em] text-indigo-400">Biblioteca comercial</p>
            <h2 className="mt-2 text-3xl font-black text-white">Templates avançados</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
              Modelos por categoria, nicho e objeção. Todos geram textos para copiar manualmente, sem disparo automático e sem remover os modelos antigos.
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-500/15 bg-indigo-500/8 px-4 py-3 text-xs text-slate-400">
            Variáveis: <span className="text-indigo-200">{"{empresa}"}</span>, <span className="text-indigo-200">{"{diagnostico}"}</span>, <span className="text-indigo-200">{"{preco}"}</span>, <span className="text-indigo-200">{"{prazo}"}</span>
          </div>
        </div>
      </section>

      <section className="glass-card rounded-[2rem] p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_220px_220px_260px]">
          <label className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">Lead para aplicar variáveis</span>
            <Select value={currentLeadId} onChange={(event) => handleLeadChange(event.target.value)}>
              <option value="">Sem lead selecionado</option>
              {leads.slice(0, 120).map((lead) => (
                <option key={lead.id} value={lead.id}>{lead.name}</option>
              ))}
            </Select>
          </label>
          <label className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">Categoria</span>
            <Select value={category} onChange={(event) => setCategory(event.target.value as CommercialTemplateCategory | "todos")}>
              <option value="todos">Todas</option>
              {TEMPLATE_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </label>
          <label className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">Nicho</span>
            <Select value={niche} onChange={(event) => setNiche(event.target.value as CommercialTemplateNiche | "todos")}>
              <option value="todos">Todos</option>
              {TEMPLATE_NICHES.map((item) => <option key={item} value={item}>{getTemplateNicheLabel(item)}</option>)}
            </Select>
          </label>
          <div className="flex items-end">
            <Button
              variant="secondary"
              className="w-full"
              disabled={!activeLead}
              onClick={() => setNiche(suggestedNiche)}
            >
              <Tags className="h-4 w-4" /> Usar nicho do lead
            </Button>
          </div>
        </div>
        {copyNotice && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/8 px-4 py-3 text-sm text-emerald-200/80">
            {copyNotice}
          </motion.div>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {filteredTemplates.map((template, index) => {
          const preview = renderCommercialTemplate(template, activeLead);
          return (
            <motion.div
              key={template.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.025 }}
              whileHover={{ y: -4 }}
              className="glass-card flex min-h-[330px] flex-col rounded-[1.75rem] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full border border-indigo-500/20 bg-indigo-500/8 px-2.5 py-1 text-[11px] font-semibold text-indigo-200">{template.category}</span>
                    <span className="rounded-full border border-violet-500/20 bg-violet-500/8 px-2.5 py-1 text-[11px] font-semibold text-violet-200">{getTemplateNicheLabel(template.niche)}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-white">{template.title}</h3>
                </div>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-500">{template.description}</p>
              <div className="mt-4 flex-1 rounded-2xl border border-white/8 bg-black/25 p-4">
                <p className="line-clamp-[8] whitespace-pre-line text-sm leading-6 text-slate-300">{preview}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => copyTemplate(template.id, "preview")}>
                  <Copy className="h-4 w-4" /> Copiar
                </Button>
                <Button size="sm" disabled={!activeLead} onClick={() => copyTemplate(template.id, "lead")}>
                  <Send className="h-4 w-4" /> Aplicar em lead
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {!filteredTemplates.length && (
        <EmptyPanel title="Nenhum template encontrado" text="Ajuste os filtros de categoria ou nicho para visualizar mais modelos comerciais." />
      )}
    </div>
  );
}

export function SettingsView({ settings, onUpdate }: { settings: OfferSettings; onUpdate: (settings: OfferSettings) => void }) {
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <section className="glass-card rounded-[2rem] p-6">
        <h2 className="text-2xl font-bold text-white">Configuração da oferta</h2>
        <p className="mt-2 text-sm text-slate-400">A IA usa essas informações como referência para gerar mensagens mais alinhadas com sua agência.</p>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {DEFAULT_OFFERS.map((service) => (
            <label key={service} className="flex items-center gap-3 rounded-2xl border border-indigo-500/12 bg-indigo-500/5 p-4 text-sm text-zinc-200 transition-colors hover:border-indigo-500/25 hover:bg-indigo-500/10">
              <input
                type="checkbox"
                checked={settings.services.includes(service)}
                onChange={(event) => onUpdate({ ...settings, services: event.target.checked ? [...settings.services, service] : settings.services.filter((item) => item !== service) })}
              />
              {service}
            </label>
          ))}
        </div>
      </section>
      <section className="glass-card rounded-[2rem] p-6">
        <h3 className="text-lg font-bold text-white">Compliance e operação</h3>
        <div className="mt-5 space-y-3 text-sm text-slate-400">
          <p className="flex gap-2"><ShieldAlert className="h-4 w-4 text-indigo-400" /> Use apenas dados comerciais públicos.</p>
          <p className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-indigo-400" /> Envio pelo WhatsApp sempre manual.</p>
          <p className="flex gap-2"><Tags className="h-4 w-4 text-indigo-400" /> Marque leads como ignorados quando não quiser contatar.</p>
          <p className="flex gap-2"><Upload className="h-4 w-4 text-indigo-400" /> Importação CSV/Excel preparada para próxima versão.</p>
        </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <motion.div whileHover={{ y: -3 }} className="glass-card rounded-3xl p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-black text-white">{value}</p>
    </motion.div>
  );
}

function MiniBars({ entries }: { entries: SalesEntry[] }) {
  const last = entries.slice(0, 7).reverse();
  const max = Math.max(1, ...last.map((entry) => entry.netRevenue));

  return (
    <div className="mt-5 flex h-20 items-end gap-2">
      {last.length ? last.map((entry) => (
        <div key={entry.id} className="flex flex-1 flex-col items-center gap-2">
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${Math.max(8, (entry.netRevenue / max) * 70)}px` }}
            className="w-full rounded-t-lg bg-gradient-to-t from-emerald-500/35 to-emerald-300/80"
          />
          <span className="text-[10px] text-slate-500">{entry.date.slice(8)}</span>
        </div>
      )) : <p className="text-sm text-slate-500">Sem lançamentos no mês.</p>}
    </div>
  );
}

function MonthlyBars({ entries }: { entries: SalesEntry[] }) {
  const days = Array.from({ length: 31 }, (_, index) => String(index + 1).padStart(2, "0"));
  const currentMonth = new Date().toISOString().slice(0, 7);
  const byDay = new Map<string, number>();
  for (const entry of entries.filter((entry) => entry.date.startsWith(currentMonth))) {
    byDay.set(entry.date.slice(8), (byDay.get(entry.date.slice(8)) ?? 0) + entry.netRevenue);
  }
  const max = Math.max(1, ...Array.from(byDay.values()));

  return (
    <div className="mt-5 rounded-2xl border border-indigo-500/12 bg-black/15 p-4">
      <div className="table-scrollbar flex h-44 items-end gap-1 overflow-x-auto pb-2">
        {days.map((day) => (
          <div key={day} className="flex min-w-7 flex-col items-center gap-2">
            <div
              title={`${day}: ${formatCurrency(byDay.get(day) ?? 0)}`}
              className="w-4 rounded-t-md bg-gradient-to-t from-emerald-500/35 to-indigo-300/80"
              style={{ height: `${Math.max(4, ((byDay.get(day) ?? 0) / max) * 140)}px` }}
            />
            <span className="text-[10px] text-slate-500">{day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyPanel({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state rounded-[2rem] p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
        <Circle className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-xl font-bold text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{text}</p>
    </div>
  );
}

function getCurrentMonthRevenue(entries: SalesEntry[]) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  return entries.filter((entry) => entry.date.startsWith(currentMonth)).reduce((sum, entry) => sum + entry.netRevenue, 0);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR");
}
