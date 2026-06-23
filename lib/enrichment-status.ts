// filepath: lib/enrichment-status.ts
// ─── Estado visual e defensivo de enriquecimento — v2.8.0 Parte 4 ────────
// Mantém compatibilidade com tags antigas e prioriza o campo enrichmentState
// quando existir. Nenhuma tag antiga é removida automaticamente.

import type { EnrichedLead, EnrichmentState } from "@/types/lead";

export const ENRICHMENT_STATE_LABELS: Record<EnrichmentState, string> = {
  nao_iniciado: "Não iniciado",
  aguardando: "Aguardando enriquecimento",
  processando: "Processando",
  enriquecido: "Dados enriquecidos",
  parcial: "Enriquecimento parcial",
  nao_encontrado: "Não encontrado após enriquecimento",
  falhou: "Falhou / reprocessar",
};

export const ENRICHMENT_STATE_HELP: Record<EnrichmentState, string> = {
  nao_iniciado: "Este lead ainda não entrou na fila de enriquecimento.",
  aguardando: "Lead marcado para enriquecer, mas ainda não processado.",
  processando: "Lead em processamento no lote atual.",
  enriquecido: "O enriquecimento encontrou ou confirmou dados úteis.",
  parcial: "A tentativa retornou algum sinal, mas ainda vale reprocessar.",
  nao_encontrado: "A tentativa foi feita e não encontrou novos dados relevantes.",
  falhou: "A tentativa falhou ou ficou travada. Pode ser reprocessado.",
};

export function getLeadEnrichmentState(lead: EnrichedLead): EnrichmentState {
  if (lead.enrichmentState) return lead.enrichmentState;

  const tags = lead.tags ?? [];
  if (tags.includes("Tentativa parcial, reprocessar")) return "falhou";
  if (tags.includes("Não encontrado após enriquecimento")) return "nao_encontrado";
  if (tags.includes("Enriquecimento parcial")) return "parcial";
  if (tags.includes("Dados enriquecidos")) return hasStrongEnrichmentSignal(lead) ? "enriquecido" : "parcial";
  if (tags.includes("Aguardando enriquecimento")) return "aguardando";

  return "nao_iniciado";
}

export function getTagForEnrichmentState(state: EnrichmentState): string | undefined {
  if (state === "aguardando" || state === "processando") return "Aguardando enriquecimento";
  if (state === "enriquecido") return "Dados enriquecidos";
  if (state === "parcial") return "Enriquecimento parcial";
  if (state === "nao_encontrado") return "Não encontrado após enriquecimento";
  if (state === "falhou") return "Tentativa parcial, reprocessar";
  return undefined;
}

export function withEnrichmentState(lead: EnrichedLead, state: EnrichmentState): EnrichedLead {
  const tag = getTagForEnrichmentState(state);
  const tags = tag ? [...new Set([...(lead.tags ?? []), tag])] : lead.tags ?? [];

  return {
    ...lead,
    enrichmentState: state,
    tags,
  };
}

export function classifyEnrichmentAttempt(before: EnrichedLead, after: EnrichedLead, success: boolean): EnrichmentState {
  if (!success) return "falhou";

  if (hasStrongEnrichmentSignal(after)) return "enriquecido";
  if (hasPartialEnrichmentSignal(before, after)) return "parcial";

  return "nao_encontrado";
}

export function hasStrongEnrichmentSignal(lead: EnrichedLead): boolean {
  return Boolean(
    lead.instagram?.status === "public_read" ||
      lead.instagramUrl ||
      lead.instagram?.url ||
      lead.whatsappQuality === "confirmado" ||
      lead.websiteAudit?.discoveredWhatsAppUrls?.length ||
      lead.websiteAudit?.discoveredEmails?.length ||
      lead.websiteAudit?.discoveredPhones?.length
  );
}

export function hasPartialEnrichmentSignal(before: EnrichedLead, after: EnrichedLead): boolean {
  if (after.websiteAudit?.checked) return true;
  if (after.websiteAudit?.notes?.length && JSON.stringify(after.websiteAudit.notes) !== JSON.stringify(before.websiteAudit?.notes ?? [])) return true;
  if (after.instagram?.status && after.instagram.status !== "not_attempted") return true;
  if ((after.evidence?.length ?? 0) > (before.evidence?.length ?? 0)) return true;
  if ((after.tags ?? []).includes("Enriquecimento parcial")) return true;
  if ((after.tags ?? []).includes("Dados enriquecidos")) return true;
  return false;
}

export function countEnrichmentStates(leads: EnrichedLead[]) {
  return leads.reduce<Record<EnrichmentState, number>>((acc, lead) => {
    const state = getLeadEnrichmentState(lead);
    acc[state] += 1;
    return acc;
  }, {
    nao_iniciado: 0,
    aguardando: 0,
    processando: 0,
    enriquecido: 0,
    parcial: 0,
    nao_encontrado: 0,
    falhou: 0,
  });
}
