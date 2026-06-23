/**
 * components/dashboard/
 * ─────────────────────────────────────────────────────────────────
 * Componentes principais do painel H.A Studio Lead Machine.
 *
 * Mapa de responsabilidades:
 *   app-shell.tsx        → Shell principal: estado global, navegação, layout
 *   sidebar.tsx          → Barra lateral de navegação
 *   search-panel.tsx     → Painel de busca de leads (Google Maps scraper)
 *   lead-table.tsx       → Tabela de leads com ações rápidas
 *   lead-detail-drawer.tsx → Drawer lateral de detalhes do lead
 *   filter-bar.tsx       → Barra de filtros da tabela de leads
 *   analysis-view.tsx    → View de análise IA dos leads
 *   secondary-views.tsx  → CRM, Campanhas, Vendas, Templates, Configurações
 *   agenda-view.tsx      → Agenda Comercial: follow-ups e tarefas manuais
 *   saved-searches-view.tsx → Buscas salvas para operação diária
 *   import-export-panel.tsx → Backup JSON, importação e limpeza manual
 *   notes-view.tsx      → Anotações manuais por nicho, cliente e lead
 *   sites-view.tsx       → Hub de Sites com preview grande (≥1360px)
 *   stats-cards.tsx      → Cards de estatísticas do topo
 *   urgency-badge.tsx    → Badge de urgência/prioridade do lead
 *   loading-steps.tsx    → Animação de steps durante carregamento
 *   operation-console.tsx → Console de logs de operações
 *   report-card.tsx      → Card de relatório de sessão
 *
 * ATENÇÃO: app-shell.tsx, agenda-view.tsx e sites-view.tsx são componentes
 * grandes e candidatos a divisão em versões futuras (v2.8.x+).
 * ─────────────────────────────────────────────────────────────────
 */

export { AppShell } from "./app-shell";
export { Sidebar } from "./sidebar";

export { FunnelChart } from "./funnel-chart";
export { AgendaView } from "./agenda-view";
export type {
  AgendaTaskCompletePayload,
  AgendaTaskSource,
  CreateFollowUpInput,
} from "./agenda-view";

export { EnrichmentBadge } from "./enrichment-badge";
export { EnrichmentBatchPanel } from "./enrichment-batch-panel";
export type {
  EnrichmentBatchMode,
  EnrichmentBatchProgress,
} from "./enrichment-batch-panel";

export { LeadTimeline } from "./lead-timeline";
export { ProposalBuilder } from "./proposal-builder";

export { SavedSearchesView } from "./saved-searches-view";
export type {
  SavedSearchesViewProps,
  SavedSearchFormLike,
} from "./saved-searches-view";

export { ImportExportPanel } from "./import-export-panel";
export type { ImportExportPanelProps } from "./import-export-panel";

export { NotesView } from "./notes-view";
