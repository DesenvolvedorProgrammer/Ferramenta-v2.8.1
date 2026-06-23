// filepath: types/lead.ts
export type CollectionStatus = "pending" | "scraping" | "enriching" | "analyzing" | "completed" | "failed";
export type InstagramStatus = "not_found" | "public_read" | "private_or_blocked" | "not_attempted" | "failed";
export type LinkStatus = "Sem site" | "Usa Linktree" | "Site próprio" | "Site quebrado/fora do ar" | "Link externo fraco" | "Não identificado";
export type ConfidenceLevel = "baixa" | "media" | "alta";
export type CommercialStatus = "novo" | "qualificado" | "mensagem_enviada" | "respondeu" | "reuniao_marcada" | "cliente_fechado" | "perdido" | "ignorado";
export type NextAction = "chamar_agora" | "fazer_followup" | "ligar" | "enviar_proposta" | "aguardar_resposta" | "descartar" | "sem_acao";
export type WhatsAppQuality = "confirmado" | "provavel" | "fixo" | "invalido" | "ausente";
export type SourceName = "google_maps" | "website" | "instagram" | "manual" | "demo";
export type MessageTone = "curta" | "consultiva" | "direta" | "clinica" | "restaurante" | "barbearia" | "followup_1" | "followup_2" | "objecao" | "proposta";
export type SearchDepth = "rapido" | "equilibrado" | "profundo";
export type EnrichmentScope = "incompletos" | "top" | "todos" | "sem_instagram" | "sem_whatsapp";

// ─── v2.8.0 Parte 3 — Dados comerciais e armazenamento futuro ─────────────
// Tipos adicionados de forma retrocompatível: todos os novos campos no lead são
// opcionais para manter os dados antigos do localStorage funcionando.
export type LeadTemperature = "frio" | "morno" | "quente";
export type LeadInteractionType = "nota" | "whatsapp" | "ligacao" | "followup" | "proposta" | "reuniao";
export type EnrichmentState = "nao_iniciado" | "aguardando" | "processando" | "enriquecido" | "parcial" | "nao_encontrado" | "falhou";
export type ProposalDraftStatus = "rascunho" | "enviada" | "aprovada" | "recusada" | "aceita" | "expirada";

export interface LeadInteraction {
  id: string;
  leadId: string;
  type: LeadInteractionType;
  title: string;
  note: string;
  createdAt: string;
}

export interface FollowUpTask {
  id: string;
  leadId: string;
  title: string;
  dueDate: string;
  completed: boolean;
  createdAt: string;
}

export interface SavedSearch {
  id: string;
  name: string;
  niche: string;
  state: string;
  city: string;
  limit: number;
  depth: SearchDepth;
  createdAt: string;
}

export interface ProposalDraft {
  id: string;
  leadId: string;
  title: string;
  offer: string;
  price: number;
  deadline: string;
  messageShort: string;
  messageLong: string;
  status: ProposalDraftStatus;
  createdAt: string;
  updatedAt: string;
}


// ─── v2.8.1 — Anotações manuais por nicho ───────────────────────────────
export type WorkspaceNoteKind = "general" | "client" | "lead";
export type WorkspaceNoteStatus =
  | "pendente"
  | "em_desenvolvimento"
  | "aguardando"
  | "aguardando_cliente"
  | "ajustes_solicitados"
  | "entrar_em_contato"
  | "contato_feito"
  | "interessado"
  | "nao_interessado"
  | "aprovado"
  | "concluido"
  | "entregue"
  | "fechado"
  | "pausado"
  | "cancelado";

export interface WorkspaceNote {
  id: string;
  kind: WorkspaceNoteKind;
  name: string;
  note: string;
  niche: string;
  status: WorkspaceNoteStatus;
  date?: string;
  clientName?: string;
  projectName?: string;
  contact?: string;
  clientRequest?: string;
  references?: string;
  deadline?: string;
  value?: number;
  leadName?: string;
  city?: string;
  phone?: string;
  opportunity?: string;
  nextStep?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SearchPayload {
  niche: string;
  city: string;
  state?: string;
  limit: number;
  analyzeWithAi?: boolean;
  depth?: SearchDepth;
}

export interface DigitalSignal {
  key: string;
  label: string;
  value: boolean | string | number;
  severity: "positive" | "neutral" | "warning" | "critical";
  source: SourceName;
}

export interface EvidenceItem {
  id: string;
  label: string;
  url?: string;
  capturedAt: string;
  type: "maps" | "website" | "instagram" | "system";
  note: string;
}

export interface RawLead {
  id: string;
  name: string;
  category?: string;
  phone?: string;
  normalizedPhone?: string;
  whatsappQuality: WhatsAppQuality;
  address?: string;
  city?: string;
  rating?: number;
  reviewsCount?: number;
  website?: string;
  instagramUrl?: string;
  mapsUrl?: string;
  source: SourceName;
  collectionStatus: CollectionStatus;
  collectionMessage?: string;
  createdAt: string;
}

export interface InstagramProfile {
  url?: string;
  displayName?: string;
  bio?: string;
  externalLink?: string;
  followers?: string;
  status: InstagramStatus;
  message?: string;
}

export interface WebsiteAudit {
  checked: boolean;
  url?: string;
  statusCode?: number;
  finalUrl?: string;
  hasSsl: boolean;
  hasWhatsAppButton: boolean;
  hasInstagramLink: boolean;
  usesLinktree: boolean;
  appearsBroken: boolean;
  isLikelyAggregator: boolean;
  title?: string;
  loadTimeMs?: number;
  discoveredInstagramUrls?: string[];
  discoveredWhatsAppUrls?: string[];
  discoveredPhones?: string[];
  discoveredEmails?: string[];
  notes: string[];
}

export interface OllamaAnalysis {
  status_link: LinkStatus;
  nota_urgencia: number;
  score_oportunidade: number;
  diagnostico: string;
  oportunidade: string;
  motivo_score: string;
  script_abordagem: string;
  follow_up_1: string;
  follow_up_2: string;
  objecoes_possiveis: string[];
  confianca: ConfidenceLevel;
}

export interface EnrichedLead extends RawLead {
  instagram: InstagramProfile;
  websiteAudit: WebsiteAudit;
  analysis: OllamaAnalysis;
  commercialStatus: CommercialStatus;
  nextAction: NextAction;
  tags: string[];
  confidenceScore: number;
  temperature?: LeadTemperature;
  enrichmentState?: EnrichmentState;
  lastContactAt?: string;
  nextFollowUpAt?: string;
  proposalValue?: number;
  isDuplicate?: boolean;
  duplicateReason?: string;
  evidence: EvidenceItem[];
}

export interface SearchSummary {
  query: string;
  city: string;
  total: number;
  withoutSite: number;
  withValidWhatsApp: number;
  highOpportunity: number;
  averageScore: number;
  recommendedOffer: string;
  generatedAt: string;
}

export interface SearchResponse {
  success: boolean;
  total: number;
  leads: EnrichedLead[];
  summary?: SearchSummary;
  message?: string;
  mode: "demo" | "live";
  logs?: OperationLog[];
  pipeline: {
    collection: "completed" | "partial" | "failed";
    enrichment: "completed" | "partial" | "failed" | "skipped";
    ai: "completed" | "partial" | "failed" | "skipped";
  };
}

export interface Campaign {
  id: string;
  name: string;
  objective: string;
  offer: string;
  leadIds: string[];
  status: "rascunho" | "em_andamento" | "pausada" | "finalizada";
  createdAt: string;
}

export interface SearchHistoryItem {
  id: string;
  niche: string;
  city: string;
  total: number;
  withoutSite: number;
  validWhatsApp: number;
  highOpportunity: number;
  createdAt: string;
}

export interface OfferSettings {
  services: string[];
  basePrices: {
    website: number;
    landingPage: number;
    monthly: number;
  };
  defaultTone: MessageTone;
}

export interface SalesEntry {
  id: string;
  date: string;
  websiteSales: number;
  netRevenue: number;
  note?: string;
}

export interface OperationLog {
  id: string;
  time: string;
  title: string;
  message: string;
  status: "running" | "success" | "warning" | "error";
}

export interface EnrichmentPayload {
  leads: EnrichedLead[];
  scope?: EnrichmentScope;
  depth?: SearchDepth;
}

export interface EnrichmentResponse {
  success: boolean;
  leads: EnrichedLead[];
  message?: string;
  processed: number;
  logs: OperationLog[];
}

export type SiteProjectStatus = "ideia" | "em_desenvolvimento" | "revisao" | "publicado" | "pausado";
export type SiteProjectFinancialStatus = "sem_proposta" | "proposta_enviada" | "aprovado" | "pago" | "entregue";

export interface SiteProjectChecklist {
  layout: boolean;
  mobile: boolean;
  whatsapp: boolean;
  footerLinks: boolean;
  privacyPolicy: boolean;
  termsOfUse: boolean;
  domain: boolean;
  deploy: boolean;
  form: boolean;
  seo: boolean;
  performance: boolean;
  review: boolean;
}

export interface SiteProject {
  id: string;
  name: string;
  category: string;
  status: SiteProjectStatus;
  stack: string;
  client?: string;
  projectValue?: number;
  deadline?: string;
  deliveryDate?: string;
  financialStatus?: SiteProjectFinancialStatus;
  localUrl?: string;
  productionUrl?: string;
  folderPath?: string;
  githubUrl?: string;
  vercelUrl?: string;
  chatgptUrl?: string;
  claudeUrl?: string;
  geminiUrl?: string;
  prompt?: string;
  notes?: string;
  favorite?: boolean;
  checklist?: SiteProjectChecklist;
  createdAt: string;
  updatedAt: string;
}
