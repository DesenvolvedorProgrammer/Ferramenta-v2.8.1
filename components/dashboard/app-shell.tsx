// filepath: components/dashboard/app-shell.tsx
// ─── Shell Principal — H.A Studio Lead Machine ──────────────────────────────
// Gerencia estado global: leads, busca, CRM, campanhas, vendas, templates.
// Candidato a divisão futura (estado → context/zustand) em v2.8.x+.
"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Activity, Menu, Sparkles, X } from "lucide-react";
import type {
  Campaign,
  CommercialStatus,
  EnrichedLead,
  EnrichmentResponse,
  EnrichmentScope,
  EnrichmentState,
  FollowUpTask,
  LeadInteraction,
  MessageTone,
  OfferSettings,
  OperationLog,
  ProposalDraft,
  SalesEntry,
  SavedSearch,
  SearchHistoryItem,
  SearchResponse,
  SiteProject,
  WorkspaceNote,
} from "@/types/lead";
import { APP_VERSION, DEFAULT_OFFERS } from "@/lib/constants";
import { createId, sleep } from "@/lib/utils";
import {
  LEGACY_STORAGE_KEYS,
  V28_STORAGE_KEYS,
  importBackup,
  migrateStorage,
  writeStorage,
  type ImportBackupResult,
  type StorageSnapshot,
} from "@/lib/storage";
import {
  classifyEnrichmentAttempt,
  getLeadEnrichmentState,
  withEnrichmentState,
} from "@/lib/enrichment-status";
import { createCsv } from "@/services/reporting";
import { Button } from "@/components/ui/button";
import {
  SearchPanel,
  type SearchFormState,
} from "@/components/dashboard/search-panel";
import { Sidebar, type ViewKey } from "@/components/dashboard/sidebar";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { ReportCard } from "@/components/dashboard/report-card";
import { FilterBar, type LeadFilters } from "@/components/dashboard/filter-bar";
import { LeadTable } from "@/components/dashboard/lead-table";
import { LeadDetailDrawer } from "@/components/dashboard/lead-detail-drawer";
import { LoadingSteps } from "@/components/dashboard/loading-steps";
import { OperationConsole } from "@/components/dashboard/operation-console";
import {
  CampaignsView,
  CrmKanban,
  DashboardOverview,
  HistoryView,
  SalesView,
  SettingsView,
  TemplatesView,
} from "@/components/dashboard/secondary-views";
import { AnalysisView } from "@/components/dashboard/analysis-view";
import { SitesView } from "@/components/dashboard/sites-view";
import {
  AgendaView,
  type AgendaTaskCompletePayload,
  type CreateFollowUpInput,
} from "@/components/dashboard/agenda-view";
import { SavedSearchesView } from "@/components/dashboard/saved-searches-view";
import { ImportExportPanel } from "@/components/dashboard/import-export-panel";
import { NotesView } from "@/components/dashboard/notes-view";
import {
  EMPTY_ENRICHMENT_PROGRESS,
  type EnrichmentBatchMode,
  type EnrichmentBatchProgress,
} from "@/components/dashboard/enrichment-batch-panel";

const defaultSettings: OfferSettings = {
  services: DEFAULT_OFFERS,
  basePrices: { website: 997, landingPage: 497, monthly: 197 },
  defaultTone: "consultiva",
};

const ENRICHMENT_BATCH_SIZE = 4;

function selectLeadsForEnrichmentScope(
  leads: EnrichedLead[],
  scope: EnrichmentScope,
) {
  if (scope === "top")
    return [...leads].sort(
      (a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade,
    );
  if (scope === "todos") return leads;
  if (scope === "sem_instagram") {
    return leads
      .filter(
        (lead) =>
          !lead.instagramUrl &&
          !lead.instagram.url &&
          !lead.websiteAudit.discoveredInstagramUrls?.length,
      )
      .sort(
        (a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade,
      );
  }
  if (scope === "sem_whatsapp") {
    return leads
      .filter(
        (lead) =>
          !lead.normalizedPhone ||
          ["ausente", "invalido", "fixo"].includes(lead.whatsappQuality),
      )
      .sort(
        (a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade,
      );
  }
  return leads
    .filter(
      (lead) =>
        !lead.instagramUrl ||
        !lead.websiteAudit.checked ||
        !lead.normalizedPhone ||
        lead.websiteAudit.notes.some((note) => /adiada|não/i.test(note)),
    )
    .sort(
      (a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade,
    );
}

function selectLeadsForBatchMode(
  leads: EnrichedLead[],
  mode: EnrichmentBatchMode,
) {
  return leads
    .filter((lead) => {
      const state = getLeadEnrichmentState(lead);
      if (mode === "falhas") return state === "falhou";
      if (mode === "parciais")
        return state === "parcial" || state === "nao_encontrado";
      return (
        state === "nao_iniciado" ||
        state === "aguardando" ||
        state === "processando"
      );
    })
    .sort(
      (a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade,
    );
}

function mergeLeadsById(current: EnrichedLead[], updates: EnrichedLead[]) {
  const byId = new Map(updates.map((lead) => [lead.id, lead]));
  return current.map((lead) => byId.get(lead.id) ?? lead);
}

function applyStateToIds(
  leads: EnrichedLead[],
  ids: Set<string>,
  state: EnrichmentState,
) {
  return leads.map((lead) =>
    ids.has(lead.id) ? withEnrichmentState(lead, state) : lead,
  );
}

function countBatchStates(leads: EnrichedLead[]) {
  return leads.reduce(
    (acc, lead) => {
      const state = getLeadEnrichmentState(lead);
      if (state === "enriquecido") acc.enriched += 1;
      else if (state === "parcial") acc.partial += 1;
      else if (state === "nao_encontrado") acc.notFound += 1;
      else if (state === "falhou") acc.failed += 1;
      return acc;
    },
    { enriched: 0, partial: 0, notFound: 0, failed: 0 },
  );
}

export function AppShell() {
  const [activeView, setActiveView] = useState<ViewKey>("dashboard");
  const [mobileNav, setMobileNav] = useState(false);
  const [form, setForm] = useState<SearchFormState>({
    niche: "Clínica de estética",
    state: "MG",
    city: "Pouso Alegre",
    limit: 5,
    depth: "rapido",
  });
  const [leads, setLeads] = useState<EnrichedLead[]>([]);
  const [selectedLead, setSelectedLead] = useState<EnrichedLead | undefined>();
  const [summary, setSummary] = useState<SearchResponse["summary"]>();
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [settings, setSettings] = useState<OfferSettings>(defaultSettings);
  const [salesEntries, setSalesEntries] = useState<SalesEntry[]>([]);
  const [siteProjects, setSiteProjects] = useState<SiteProject[]>([]);
  const [followUpTasks, setFollowUpTasks] = useState<FollowUpTask[]>([]);
  const [leadInteractions, setLeadInteractions] = useState<LeadInteraction[]>(
    [],
  );
  const [proposalDrafts, setProposalDrafts] = useState<ProposalDraft[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [workspaceNotes, setWorkspaceNotes] = useState<WorkspaceNote[]>([]);
  const [filters, setFilters] = useState<LeadFilters>({
    search: "",
    score: "all",
    linkStatus: "all",
    commercialStatus: "all",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState(
    "Processando operação comercial...",
  );
  const [notice, setNotice] = useState<string | undefined>();
  const [opLogs, setOpLogs] = useState<OperationLog[]>([]);
  const [storageHydrated, setStorageHydrated] = useState(false);
  const [enrichmentProgress, setEnrichmentProgress] =
    useState<EnrichmentBatchProgress>(EMPTY_ENRICHMENT_PROGRESS);

  useEffect(() => {
    const stored = migrateStorage();

    setLeads(stored.leads);
    setHistory(stored.history);
    setCampaigns(stored.campaigns);
    setSettings(stored.settings ?? defaultSettings);
    setSalesEntries(stored.sales);
    setSiteProjects(stored.sites);
    setFollowUpTasks(stored.followups);
    setLeadInteractions(stored.interactions);
    setProposalDrafts(stored.proposals);
    setSavedSearches(stored.savedSearches);
    setWorkspaceNotes(stored.notes);
    setStorageHydrated(true);
  }, []);

  useEffect(() => {
    if (storageHydrated) writeStorage(LEGACY_STORAGE_KEYS.leads, leads);
  }, [leads, storageHydrated]);
  useEffect(() => {
    if (storageHydrated) writeStorage(LEGACY_STORAGE_KEYS.history, history);
  }, [history, storageHydrated]);
  useEffect(() => {
    if (storageHydrated) writeStorage(LEGACY_STORAGE_KEYS.campaigns, campaigns);
  }, [campaigns, storageHydrated]);
  useEffect(() => {
    if (storageHydrated) writeStorage(LEGACY_STORAGE_KEYS.settings, settings);
  }, [settings, storageHydrated]);
  useEffect(() => {
    if (storageHydrated) writeStorage(LEGACY_STORAGE_KEYS.sales, salesEntries);
  }, [salesEntries, storageHydrated]);
  useEffect(() => {
    if (storageHydrated) writeStorage(LEGACY_STORAGE_KEYS.sites, siteProjects);
  }, [siteProjects, storageHydrated]);
  useEffect(() => {
    if (storageHydrated)
      writeStorage(V28_STORAGE_KEYS.followups, followUpTasks);
  }, [followUpTasks, storageHydrated]);
  useEffect(() => {
    if (storageHydrated)
      writeStorage(V28_STORAGE_KEYS.interactions, leadInteractions);
  }, [leadInteractions, storageHydrated]);
  useEffect(() => {
    if (storageHydrated)
      writeStorage(V28_STORAGE_KEYS.proposals, proposalDrafts);
  }, [proposalDrafts, storageHydrated]);
  useEffect(() => {
    if (storageHydrated)
      writeStorage(V28_STORAGE_KEYS.savedSearches, savedSearches);
  }, [savedSearches, storageHydrated]);
  useEffect(() => {
    if (storageHydrated) writeStorage(V28_STORAGE_KEYS.notes, workspaceNotes);
  }, [workspaceNotes, storageHydrated]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const query = filters.search.trim().toLowerCase();
      const matchesQuery =
        !query ||
        [
          lead.name,
          lead.category,
          lead.address,
          lead.analysis.diagnostico,
          lead.tags.join(" "),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      const score = lead.analysis.score_oportunidade;
      const matchesScore =
        filters.score === "all" ||
        (filters.score === "high" && score >= 80) ||
        (filters.score === "medium" && score >= 50 && score < 80) ||
        (filters.score === "low" && score < 50);
      const matchesStatus =
        filters.linkStatus === "all" ||
        lead.analysis.status_link === filters.linkStatus;
      const matchesCommercial =
        filters.commercialStatus === "all" ||
        lead.commercialStatus === filters.commercialStatus;
      return matchesQuery && matchesScore && matchesStatus && matchesCommercial;
    });
  }, [leads, filters]);

  async function searchLeads(overrideForm?: SearchFormState) {
    const activeForm = overrideForm ?? form;
    if (overrideForm) setForm(overrideForm);
    const cleanNiche = activeForm.niche.trim();
    const cleanCity = activeForm.city.trim();
    setIsLoading(true);
    setNotice(undefined);
    setSelectedLead(undefined);
    setSummary(undefined);
    setLeads([]);
    setFilters({
      search: "",
      score: "all",
      linkStatus: "all",
      commercialStatus: "all",
    });
    setLoadingLabel(
      `Buscando ${cleanNiche} em ${cleanCity}/${activeForm.state}...`,
    );
    try {
      const response = await fetch("/api/leads/search", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          niche: cleanNiche,
          city: `${cleanCity} ${activeForm.state}`,
          state: activeForm.state,
          limit: activeForm.limit,
          depth: activeForm.depth,
          analyzeWithAi: false,
          requestId: createId("search"),
        }),
      });
      const data = (await response.json()) as SearchResponse;
      if (!data.success) throw new Error(data.message ?? "Busca falhou.");
      setLeads(data.leads);
      setSummary(data.summary);
      setOpLogs(data.logs ?? []);
      setActiveView("analysis");
      const currentSummary = data.summary;
      if (currentSummary) {
        setHistory((current) =>
          [
            {
              id: createId("history"),
              niche: cleanNiche,
              city: `${cleanCity}/${activeForm.state}`,
              total: currentSummary.total,
              withoutSite: currentSummary.withoutSite,
              validWhatsApp: currentSummary.withValidWhatsApp,
              highOpportunity: currentSummary.highOpportunity,
              createdAt: new Date().toISOString(),
            },
            ...current,
          ].slice(0, 30),
        );
      }
      const modeLabel = data.mode === "demo" ? "DADOS DEMO" : "COLETA LIVE";
      setNotice(
        `${modeLabel}: ${data.message ?? `Busca concluída com ${data.total} leads.`} ${data.total > 0 ? "Veja a aba Análise para priorizar com IA." : ""}`,
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Erro inesperado ao buscar leads.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function analyzeAllLeads() {
    if (!leads.length) return;
    setActiveView("analysis");
    setIsGenerating(true);
    setNotice("IA Local iniciada: analisando em lote controlado.");
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 180000);
      const response = await fetch("/api/leads/analyze", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads, niche: form.niche, city: form.city }),
      });
      window.clearTimeout(timeout);
      const data = (await response.json()) as {
        success: boolean;
        leads?: EnrichedLead[];
        summary?: SearchResponse["summary"];
        message?: string;
        logs?: OperationLog[];
      };
      if (!data.success || !data.leads)
        throw new Error(data.message ?? "Análise falhou.");
      setLeads(data.leads);
      setSummary(data.summary);
      setOpLogs(data.logs ?? []);
      setNotice(
        data.message ?? "Análise com IA concluída. Oportunidades priorizadas.",
      );
    } catch (error) {
      setNotice(
        error instanceof Error && error.name === "AbortError"
          ? "Análise demorou demais. Tente com 3–5 leads ou use llama3.2:1b."
          : error instanceof Error
            ? error.message
            : "Erro ao analisar com IA.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function analyzeOneLead(lead: EnrichedLead) {
    setIsGenerating(true);
    try {
      const response = await fetch("/api/leads/analyze-one", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead }),
      });
      const data = (await response.json()) as {
        success: boolean;
        lead?: EnrichedLead;
        message?: string;
      };
      if (!data.success || !data.lead)
        throw new Error(data.message ?? "Análise individual falhou.");
      updateLead(data.lead);
      setSelectedLead(data.lead);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Não foi possível reanalisar o lead.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function generateMessage(lead: EnrichedLead, tone: MessageTone) {
    setIsGenerating(true);
    try {
      const response = await fetch("/api/messages/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead, tone }),
      });
      const data = (await response.json()) as {
        success: boolean;
        message?: string;
      };
      const message = data.message ?? lead.analysis.script_abordagem;
      const updated = {
        ...lead,
        analysis: { ...lead.analysis, script_abordagem: message },
      };
      updateLead(updated);
      setSelectedLead(updated);
      await navigator.clipboard.writeText(message).catch(() => undefined);
      setNotice("Mensagem gerada e copiada para a área de transferência.");
    } catch {
      setNotice("Não foi possível gerar a variação da mensagem agora.");
    } finally {
      setIsGenerating(false);
    }
  }

  function updateLead(nextLead: EnrichedLead) {
    setLeads((current) =>
      current.map((lead) => (lead.id === nextLead.id ? nextLead : lead)),
    );
  }

  function updateLeadStatus(leadId: string, status: CommercialStatus) {
    setLeads((current) =>
      current.map((lead) =>
        lead.id === leadId ? { ...lead, commercialStatus: status } : lead,
      ),
    );
  }

  function exportCsv() {
    const csv = createCsv(filteredLeads);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ha-studio-leads-${form.niche}-${form.city}.csv`
      .replace(/\s+/g, "-")
      .toLowerCase();
    link.click();
    URL.revokeObjectURL(url);
  }

  async function enrichLeadData(scope: EnrichmentScope = "incompletos") {
    if (!leads.length) return;
    const selected = selectLeadsForEnrichmentScope(leads, scope);
    const selectedIds = new Set(selected.map((lead) => lead.id));
    if (!selected.length) {
      setNotice("Nenhum lead encontrado para este escopo de enriquecimento.");
      return;
    }

    setActiveView("analysis");
    setIsGenerating(true);
    setNotice(
      "Enriquecimento iniciado: buscando Instagram, auditando site e atualizando dados.",
    );
    setLeads((current) => applyStateToIds(current, selectedIds, "processando"));

    try {
      const response = await fetch("/api/leads/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads, scope, depth: form.depth }),
      });
      const data = (await response.json()) as EnrichmentResponse;
      if (!data.success)
        throw new Error(data.message ?? "Enriquecimento falhou.");

      const beforeById = new Map<string, EnrichedLead>(
        leads.map((lead) => [lead.id, lead]),
      );
      const normalized: EnrichedLead[] = data.leads.map((lead) => {
        if (!selectedIds.has(lead.id)) return lead;
        const before = beforeById.get(lead.id) ?? lead;
        return withEnrichmentState(
          lead,
          classifyEnrichmentAttempt(before, lead, true),
        );
      });

      setLeads(normalized);
      setOpLogs(data.logs ?? []);
      setNotice(
        data.message ??
          `Enriquecimento executado em ${data.processed} lead(s).`,
      );
    } catch (error) {
      setLeads((current) => applyStateToIds(current, selectedIds, "falhou"));
      setNotice(
        error instanceof Error
          ? error.message
          : "Não foi possível enriquecer os leads agora.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function runBatchEnrichment(mode: EnrichmentBatchMode) {
    if (!leads.length) return;

    const candidates = selectLeadsForBatchMode(leads, mode);
    if (!candidates.length) {
      setNotice(
        mode === "falhas"
          ? "Nenhuma falha para reprocessar."
          : mode === "parciais"
            ? "Nenhum enriquecimento parcial para reprocessar."
            : "Nenhum lead pendente para enriquecer.",
      );
      return;
    }

    setActiveView("analysis");
    setIsGenerating(true);
    setNotice("Fila de enriquecimento em lotes iniciada.");

    let workingLeads = [...leads];
    const started: EnrichmentBatchProgress = {
      ...EMPTY_ENRICHMENT_PROGRESS,
      running: true,
      total: candidates.length,
      message:
        mode === "falhas"
          ? "Reprocessando falhas em lotes seguros."
          : mode === "parciais"
            ? "Reprocessando resultados parciais e não encontrados."
            : "Processando leads pendentes em lotes seguros.",
    };
    setEnrichmentProgress(started);

    for (
      let index = 0;
      index < candidates.length;
      index += ENRICHMENT_BATCH_SIZE
    ) {
      const batch = candidates.slice(index, index + ENRICHMENT_BATCH_SIZE);
      const batchIds = new Set(batch.map((lead) => lead.id));
      const currentLabel = `Processando ${Math.min(index + batch.length, candidates.length)} de ${candidates.length}`;

      workingLeads = applyStateToIds(workingLeads, batchIds, "processando");
      setLeads(workingLeads);
      setEnrichmentProgress((current) => ({
        ...current,
        running: true,
        currentLabel,
        processed: index,
      }));
      await sleep(80);

      try {
        const response = await fetch("/api/leads/enrich", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leads: batch,
            scope: "todos",
            depth: form.depth,
          }),
        });
        const data = (await response.json()) as EnrichmentResponse;
        if (!data.success)
          throw new Error(data.message ?? "Enriquecimento falhou neste lote.");

        const returnedById = new Map<string, EnrichedLead>(
          data.leads.map((lead) => [lead.id, lead]),
        );
        const normalizedBatch: EnrichedLead[] = batch.map((before) => {
          const returned = returnedById.get(before.id);
          if (!returned) return withEnrichmentState(before, "falhou");
          return withEnrichmentState(
            returned,
            classifyEnrichmentAttempt(before, returned, true),
          );
        });
        const stats = countBatchStates(normalizedBatch);

        workingLeads = mergeLeadsById(workingLeads, normalizedBatch);
        setLeads(workingLeads);
        setOpLogs(data.logs ?? []);
        setEnrichmentProgress((current) => ({
          ...current,
          running: true,
          processed: Math.min(index + batch.length, candidates.length),
          enriched: current.enriched + stats.enriched,
          partial: current.partial + stats.partial,
          notFound: current.notFound + stats.notFound,
          failed: current.failed + stats.failed,
          currentLabel,
          lastResult:
            data.message ?? `Lote com ${batch.length} lead(s) finalizado.`,
        }));
      } catch (error) {
        const failedBatch = batch.map((lead) =>
          withEnrichmentState(lead, "falhou"),
        );
        workingLeads = mergeLeadsById(workingLeads, failedBatch);
        setLeads(workingLeads);
        setEnrichmentProgress((current) => ({
          ...current,
          running: true,
          processed: Math.min(index + batch.length, candidates.length),
          failed: current.failed + batch.length,
          currentLabel,
          lastResult:
            error instanceof Error
              ? error.message
              : "Falha ao enriquecer este lote.",
        }));
      }

      await sleep(160);
    }

    setEnrichmentProgress((current) => ({
      ...current,
      running: false,
      currentLabel: undefined,
      message:
        "Fila finalizada. Falhas e parciais podem ser reprocessadas manualmente.",
    }));
    setNotice(
      "Fila de enriquecimento finalizada. Nenhum lead processado ficou travado como aguardando/processando.",
    );
    setIsGenerating(false);
  }

  function clearStuckEnrichmentStatuses() {
    const stuckIds = new Set<string>(
      leads
        .filter((lead) =>
          ["aguardando", "processando"].includes(getLeadEnrichmentState(lead)),
        )
        .map((lead) => lead.id),
    );
    if (!stuckIds.size) {
      setNotice("Nenhum status travado encontrado.");
      return;
    }

    setLeads((current) => applyStateToIds(current, stuckIds, "falhou"));
    setEnrichmentProgress((current) => ({
      ...current,
      running: false,
      lastResult: `${stuckIds.size} lead(s) travado(s) foram liberados para reprocessamento.`,
      message:
        "Status aguardando/processando foram convertidos em falha reprocessável. Nenhuma tag antiga foi apagada.",
    }));
    setNotice(
      `${stuckIds.size} status travado(s) limpos. Use Reprocessar falhas quando quiser tentar novamente.`,
    );
  }

  function createFollowUpTask(input: CreateFollowUpInput) {
    const lead = leads.find((item) => item.id === input.leadId);
    if (!lead || !input.title.trim() || !input.dueDate) {
      setNotice(
        "Selecione um lead, informe um título e uma data para criar o follow-up.",
      );
      return;
    }

    const task: FollowUpTask = {
      id: createId("followup"),
      leadId: input.leadId,
      title: input.title.trim(),
      dueDate: input.dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    setFollowUpTasks((current) => [task, ...current]);
    setLeads((current) =>
      current.map((item) =>
        item.id === input.leadId
          ? { ...item, nextFollowUpAt: input.dueDate }
          : item,
      ),
    );
    setNotice(`Follow-up criado para ${lead.name}. O contato continua manual.`);
  }

  function completeAgendaTask(payload: AgendaTaskCompletePayload) {
    const completedAt = new Date().toISOString();
    const nextPendingFollowUp = followUpTasks
      .filter(
        (task) =>
          task.leadId === payload.leadId &&
          task.id !== payload.taskId &&
          !task.completed,
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

    if (payload.source === "followup") {
      setFollowUpTasks((current) =>
        current.map((task) =>
          task.id === payload.taskId ? { ...task, completed: true } : task,
        ),
      );
    }

    setLeads((current) =>
      current.map((lead) => {
        if (lead.id !== payload.leadId) return lead;
        return {
          ...lead,
          lastContactAt: completedAt,
          nextFollowUpAt: nextPendingFollowUp?.dueDate,
        };
      }),
    );
    setNotice("Tarefa concluída. Lead atualizado com último contato manual.");
  }

  function openLeadFromAgenda(leadId: string) {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead) {
      setNotice("Lead não encontrado na base atual.");
      return;
    }

    setSelectedLead(lead);
  }

  function addLeadInteraction(
    input: Omit<LeadInteraction, "id" | "createdAt">,
  ) {
    const interaction: LeadInteraction = {
      ...input,
      id: createId("interaction"),
      createdAt: new Date().toISOString(),
    };

    setLeadInteractions((current) => [interaction, ...current]);

    if (
      input.type === "whatsapp" ||
      input.type === "ligacao" ||
      input.type === "reuniao"
    ) {
      const contactedAt = interaction.createdAt;
      setLeads((current) =>
        current.map((lead) =>
          lead.id === input.leadId
            ? { ...lead, lastContactAt: contactedAt }
            : lead,
        ),
      );
      setSelectedLead((current) =>
        current && current.id === input.leadId
          ? { ...current, lastContactAt: contactedAt }
          : current,
      );
    }
  }

  function saveProposalDraft(proposal: ProposalDraft) {
    const normalized: ProposalDraft = {
      ...proposal,
      updatedAt: new Date().toISOString(),
      status: proposal.status === "aceita" ? "aprovada" : proposal.status,
    };

    setProposalDrafts((current) => {
      const exists = current.some((item) => item.id === normalized.id);
      return exists
        ? current.map((item) => (item.id === normalized.id ? normalized : item))
        : [normalized, ...current];
    });

    setLeads((current) =>
      current.map((lead) =>
        lead.id === normalized.leadId
          ? {
              ...lead,
              proposalValue: normalized.price,
              nextAction:
                normalized.status === "enviada"
                  ? "aguardar_resposta"
                  : lead.nextAction,
              commercialStatus:
                normalized.status === "enviada"
                  ? "mensagem_enviada"
                  : lead.commercialStatus,
            }
          : lead,
      ),
    );
    setSelectedLead((current) =>
      current && current.id === normalized.leadId
        ? {
            ...current,
            proposalValue: normalized.price,
            nextAction:
              normalized.status === "enviada"
                ? "aguardar_resposta"
                : current.nextAction,
            commercialStatus:
              normalized.status === "enviada"
                ? "mensagem_enviada"
                : current.commercialStatus,
          }
        : current,
    );
    setNotice("Proposta salva no storage local. O envio continua manual.");
  }

  async function improveProposalDraft(proposal: ProposalDraft) {
    const lead =
      leads.find((item) => item.id === proposal.leadId) ?? selectedLead;
    if (!lead) {
      setNotice("Lead não encontrado para melhorar a proposta.");
      return undefined;
    }

    setIsGenerating(true);
    try {
      const response = await fetch("/api/proposals/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead, proposal }),
      });
      const data = (await response.json()) as {
        success: boolean;
        proposal?: ProposalDraft;
        usedFallback?: boolean;
        message?: string;
      };
      if (!data.success || !data.proposal || data.usedFallback) {
        setNotice(
          data.message ?? "IA local indisponível. Proposta local mantida.",
        );
        return undefined;
      }

      saveProposalDraft(data.proposal);
      setNotice(data.message ?? "Proposta melhorada com IA local.");
      return data.proposal;
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Não foi possível melhorar a proposta com IA.",
      );
      return undefined;
    } finally {
      setIsGenerating(false);
    }
  }

  function createSavedSearch(search: SavedSearch) {
    setSavedSearches((current) => [search, ...current].slice(0, 80));
    setNotice(`Busca salva: ${search.name}.`);
  }

  function duplicateSavedSearch(search: SavedSearch) {
    const duplicate: SavedSearch = {
      ...search,
      id: createId("saved-search"),
      name: `${search.name} (cópia)`,
      createdAt: new Date().toISOString(),
    };
    setSavedSearches((current) => [duplicate, ...current].slice(0, 80));
    setNotice(`Busca duplicada: ${duplicate.name}.`);
  }

  function removeSavedSearch(id: string) {
    setSavedSearches((current) => current.filter((item) => item.id !== id));
    setNotice("Busca salva removida. Nenhuma busca principal foi alterada.");
  }

  function renameSavedSearch(id: string, name: string) {
    setSavedSearches((current) =>
      current.map((item) => (item.id === id ? { ...item, name } : item)),
    );
    setNotice("Nome da busca salva atualizado.");
  }

  function runSavedSearch(search: SavedSearch) {
    void searchLeads({
      niche: search.niche,
      state: search.state,
      city: search.city,
      limit: search.limit,
      depth: search.depth,
    });
  }

  function buildCurrentBackupSnapshot(): StorageSnapshot {
    return {
      version: "2.8.1",
      exportedAt: new Date().toISOString(),
      leads,
      history,
      campaigns,
      settings,
      sales: salesEntries,
      sites: siteProjects,
      interactions: leadInteractions,
      followups: followUpTasks,
      savedSearches,
      proposals: proposalDrafts,
      notes: workspaceNotes,
    };
  }

  function exportBackupJson() {
    return JSON.stringify(buildCurrentBackupSnapshot(), null, 2);
  }

  function exportLeadsCsvText() {
    return createCsv(leads);
  }

  function hydrateStateFromSnapshot(snapshot: StorageSnapshot) {
    setLeads(snapshot.leads);
    setHistory(snapshot.history);
    setCampaigns(snapshot.campaigns);
    setSettings(snapshot.settings ?? defaultSettings);
    setSalesEntries(snapshot.sales);
    setSiteProjects(snapshot.sites);
    setFollowUpTasks(snapshot.followups);
    setLeadInteractions(snapshot.interactions);
    setProposalDrafts(snapshot.proposals);
    setSavedSearches(snapshot.savedSearches);
    setWorkspaceNotes(snapshot.notes ?? []);
  }

  function importBackupIntoApp(json: string): ImportBackupResult {
    const result = importBackup(json);
    if (result.importedKeys.length > 0) {
      hydrateStateFromSnapshot(migrateStorage());
      setSelectedLead(undefined);
      setSummary(undefined);
    }
    setNotice(result.message);
    return result;
  }

  function clearLeadsOnly() {
    setLeads([]);
    setSelectedLead(undefined);
    setSummary(undefined);
    setFilters({
      search: "",
      score: "all",
      linkStatus: "all",
      commercialStatus: "all",
    });
    setNotice(
      "Leads limpos manualmente. Histórico, CRM, sites, vendas e configurações foram preservados.",
    );
  }

  function clearCrmOnly() {
    setCampaigns([]);
    setFollowUpTasks([]);
    setLeadInteractions([]);
    setProposalDrafts([]);
    setSelectedLead(undefined);
    setNotice(
      "CRM, campanhas, follow-ups, interações e propostas foram limpos manualmente. Leads e Hub de Sites foram preservados.",
    );
  }

  function clearEverything() {
    setLeads([]);
    setHistory([]);
    setCampaigns([]);
    setSettings(defaultSettings);
    setSalesEntries([]);
    setSiteProjects([]);
    setFollowUpTasks([]);
    setLeadInteractions([]);
    setProposalDrafts([]);
    setSavedSearches([]);
    setWorkspaceNotes([]);
    setSelectedLead(undefined);
    setSummary(undefined);
    setFilters({
      search: "",
      score: "all",
      linkStatus: "all",
      commercialStatus: "all",
    });
    setNotice(
      "Todos os dados locais do app foram limpos manualmente após confirmação dupla.",
    );
  }

  function createCampaignFromCurrentLeads() {
    if (!leads.length) return;
    const campaign: Campaign = {
      id: createId("campaign"),
      name: `${form.niche} - ${form.city}`,
      objective: "Oferecer presença digital profissional com CTA para WhatsApp",
      offer: summary?.recommendedOffer ?? "Site institucional + WhatsApp",
      leadIds: leads.map((lead) => lead.id),
      status: "em_andamento",
      createdAt: new Date().toISOString(),
    };
    setCampaigns((current) => [campaign, ...current]);
    setActiveView("campaigns");
  }

  function renderView() {
    if (isLoading) return <LoadingSteps label={loadingLabel} />;
    if (activeView === "dashboard")
      return <DashboardOverview leads={leads} salesEntries={salesEntries} />;
    if (activeView === "search")
      return (
        <SearchPanel
          form={form}
          isLoading={isLoading}
          hasLeads={leads.length > 0}
          onChange={setForm}
          onSearch={() => searchLeads()}
          onAnalyze={() => setActiveView("analysis")}
        />
      );
    if (activeView === "analysis")
      return (
        <AnalysisView
          leads={leads}
          isAnalyzing={isGenerating}
          logs={opLogs}
          enrichmentProgress={enrichmentProgress}
          onAnalyzeAll={analyzeAllLeads}
          onEnrich={enrichLeadData}
          onBatchEnrich={runBatchEnrichment}
          onClearStuckEnrichment={clearStuckEnrichmentStatuses}
          onAnalyzeLead={analyzeOneLead}
          onSelect={setSelectedLead}
        />
      );
    if (activeView === "campaigns")
      return (
        <CampaignsView
          campaigns={campaigns}
          leads={leads}
          onCreate={createCampaignFromCurrentLeads}
        />
      );
    if (activeView === "crm")
      return <CrmKanban leads={leads} onStatusChange={updateLeadStatus} />;
    if (activeView === "agenda")
      return (
        <AgendaView
          leads={leads}
          followups={followUpTasks}
          proposals={proposalDrafts}
          onCreateFollowUp={createFollowUpTask}
          onCompleteTask={completeAgendaTask}
          onOpenLead={openLeadFromAgenda}
        />
      );
    if (activeView === "sales")
      return (
        <SalesView salesEntries={salesEntries} onChange={setSalesEntries} />
      );
    if (activeView === "sites")
      return <SitesView projects={siteProjects} onChange={setSiteProjects} />;
    if (activeView === "history") return <HistoryView history={history} />;
    if (activeView === "saved-searches")
      return (
        <SavedSearchesView
          savedSearches={savedSearches}
          currentForm={form}
          onCreate={createSavedSearch}
          onRun={runSavedSearch}
          onDuplicate={duplicateSavedSearch}
          onRemove={removeSavedSearch}
          onRename={renameSavedSearch}
        />
      );
    if (activeView === "templates")
      return <TemplatesView leads={leads} selectedLead={selectedLead} />;
    if (activeView === "notes")
      return <NotesView notes={workspaceNotes} onChange={setWorkspaceNotes} />;
    if (activeView === "backup")
      return (
        <ImportExportPanel
          counts={{
            leads: leads.length,
            history: history.length,
            campaigns: campaigns.length,
            sales: salesEntries.length,
            sites: siteProjects.length,
            followups: followUpTasks.length,
            interactions: leadInteractions.length,
            proposals: proposalDrafts.length,
            savedSearches: savedSearches.length,
            notes: workspaceNotes.length,
          }}
          onExportBackup={exportBackupJson}
          onImportBackup={importBackupIntoApp}
          onExportLeadsCsv={exportLeadsCsvText}
          onClearLeads={clearLeadsOnly}
          onClearCrm={clearCrmOnly}
          onClearAll={clearEverything}
        />
      );
    if (activeView === "settings")
      return <SettingsView settings={settings} onUpdate={setSettings} />;

    return (
      <div className="space-y-4">
        <SearchPanel
          form={form}
          isLoading={isLoading}
          hasLeads={leads.length > 0}
          onChange={setForm}
          onSearch={() => searchLeads()}
          onAnalyze={() => setActiveView("analysis")}
        />
        <OperationConsole logs={opLogs} />
        <StatsCards leads={leads} />
        <ReportCard summary={summary} />
        <FilterBar
          filters={filters}
          onChange={setFilters}
          onExport={exportCsv}
        />
        <LeadTable
          leads={filteredLeads}
          onSelect={setSelectedLead}
          onStatusChange={updateLeadStatus}
        />
      </div>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden p-3 md:p-4">
      <div className="aurora-background" aria-hidden="true">
        <span className="aurora-orb aurora-orb-one" />
        <span className="aurora-orb aurora-orb-two" />
        <span className="aurora-orb aurora-orb-three" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-[1800px] gap-4">
        <Sidebar active={activeView} onChange={setActiveView} />

        <section className="min-w-0 flex-1 space-y-4">
          {/* Top bar */}
          <header className="glass-card sticky top-3 z-30 flex items-center justify-between rounded-2xl px-4 py-3 shadow-card">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileNav(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="flex min-w-0 items-center gap-3">
                <motion.div
                  whileHover={{ rotate: -6, scale: 1.04 }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-glow-sm lg:hidden"
                >
                  <Sparkles className="h-4 w-4 text-white" />
                </motion.div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-400">
                    H.A Studio
                  </p>
                  <h1 className="truncate text-sm font-bold leading-tight text-white">
                    Lead Machine v{APP_VERSION}
                  </h1>
                </div>
              </div>
            </div>
            <div className="hidden items-center gap-3 md:flex">
              <div className="flex items-center gap-1.5 rounded-xl border border-indigo-500/15 bg-indigo-500/6 px-3 py-1.5 text-xs text-slate-500">
                <Activity className="h-3.5 w-3.5 text-indigo-400" />
                Busca inteligente · Enriquecimento · CRM
              </div>
              <div className="flex items-center gap-1.5 rounded-xl border border-emerald-500/15 bg-emerald-500/6 px-3 py-1.5">
                <div className="status-dot" />
                <span className="text-xs text-slate-400">Sistema ativo</span>
              </div>
            </div>
          </header>

          {/* Notice */}
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-indigo-500/20 bg-indigo-500/8 px-4 py-3 text-sm text-slate-300 shadow-card"
            >
              <span className="mr-2 text-indigo-400">→</span>
              {notice}
            </motion.div>
          )}

          {/* Main view */}
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 130, damping: 18 }}
          >
            {renderView()}
          </motion.div>
        </section>
      </div>

      {/* Mobile nav overlay */}
      {mobileNav && (
        <div className="fixed inset-0 z-50 bg-black/70 p-4 backdrop-blur-md lg:hidden">
          <div className="glass-strong flex h-full flex-col rounded-3xl p-5">
            <div className="mb-4 flex justify-end">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileNav(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <Sidebar
              mobile
              active={activeView}
              onChange={(view) => {
                setActiveView(view);
                setMobileNav(false);
              }}
            />
          </div>
        </div>
      )}

      <LeadDetailDrawer
        lead={selectedLead}
        interactions={leadInteractions}
        followups={followUpTasks}
        proposals={proposalDrafts}
        isGenerating={isGenerating}
        onClose={() => setSelectedLead(undefined)}
        onAnalyze={analyzeOneLead}
        onUpdate={(lead) => {
          updateLead(lead);
          setSelectedLead(lead);
        }}
        onGenerateMessage={generateMessage}
        onAddInteraction={addLeadInteraction}
        onCreateFollowUp={createFollowUpTask}
        onSaveProposal={saveProposalDraft}
        onImproveProposal={improveProposalDraft}
      />
    </main>
  );
}
