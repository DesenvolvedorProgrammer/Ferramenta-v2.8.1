// filepath: services/reporting.ts
import type { EnrichedLead, SearchSummary } from "@/types/lead";

export function buildSearchSummary(niche: string, city: string, leads: EnrichedLead[]): SearchSummary {
  const total = leads.length;
  const withoutSite = leads.filter((lead) => lead.analysis.status_link === "Sem site" || !lead.website).length;
  const withValidWhatsApp = leads.filter((lead) => Boolean(lead.normalizedPhone) && !["invalido", "ausente"].includes(lead.whatsappQuality)).length;
  const highOpportunity = leads.filter((lead) => lead.analysis.score_oportunidade >= 80).length;
  const averageScore = total ? Math.round(leads.reduce((sum, lead) => sum + lead.analysis.score_oportunidade, 0) / total) : 0;

  return {
    query: niche,
    city,
    total,
    withoutSite,
    withValidWhatsApp,
    highOpportunity,
    averageScore,
    recommendedOffer: withoutSite >= total / 2 ? "Site institucional com botão de WhatsApp" : "Auditoria de conversão e melhoria da presença digital",
    generatedAt: new Date().toISOString(),
  };
}

export function createCsv(leads: EnrichedLead[]) {
  const headers = [
    "Empresa",
    "Score",
    "Telefone",
    "WhatsApp",
    "Link WhatsApp",
    "Status do link",
    "Status comercial",
    "Próxima ação",
    "Diagnóstico",
    "Oportunidade",
    "Site",
    "Instagram",
    "Google Maps",
    "Confiança",
    "Tags",
  ];

  const rows = leads.map((lead) => [
    lead.name,
    String(lead.analysis.score_oportunidade),
    lead.phone ?? "",
    lead.normalizedPhone ?? "",
    lead.normalizedPhone ? `https://wa.me/${lead.normalizedPhone}` : "",
    lead.analysis.status_link,
    lead.commercialStatus,
    lead.nextAction,
    lead.analysis.diagnostico,
    lead.analysis.oportunidade,
    lead.website ?? "",
    lead.instagram.url ?? lead.instagramUrl ?? "",
    lead.mapsUrl ?? "",
    String(lead.confidenceScore),
    lead.tags.join("; "),
  ]);

  return [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
}

function csvEscape(value: string) {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}
