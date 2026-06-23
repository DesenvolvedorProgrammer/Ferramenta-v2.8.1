// filepath: services/scoring.ts
import type { EnrichedLead, LinkStatus, OllamaAnalysis, RawLead, WebsiteAudit } from "@/types/lead";
import { clamp } from "@/lib/utils";

export function inferLinkStatus(raw: RawLead, audit?: WebsiteAudit): LinkStatus {
  const url = raw.website || audit?.url || audit?.finalUrl;
  if (!url) return "Sem site";
  if (audit?.appearsBroken) return "Site quebrado/fora do ar";
  if (audit?.usesLinktree || /linktr\.ee|bio\.site|beacons\.ai|taplink|linkbio|instabio/i.test(url)) return "Usa Linktree";
  if (audit?.isLikelyAggregator) return "Link externo fraco";
  if (url) return "Site próprio";
  return "Não identificado";
}

export function calculateOpportunityScore(lead: Partial<EnrichedLead> & RawLead): { score: number; reason: string } {
  let score = 35;
  const reasons: string[] = [];
  const status = lead.analysis?.status_link ?? inferLinkStatus(lead, lead.websiteAudit);

  if (status === "Sem site") {
    score += 30;
    reasons.push("sem site próprio");
  }
  if (status === "Usa Linktree" || status === "Link externo fraco") {
    score += 22;
    reasons.push("usa link externo fraco");
  }
  if (status === "Site quebrado/fora do ar") {
    score += 28;
    reasons.push("site com falha ou fora do ar");
  }
  if (lead.whatsappQuality === "provavel" || lead.whatsappQuality === "confirmado") {
    score += 16;
    reasons.push("WhatsApp provável");
  }
  if (lead.instagram?.status === "public_read") {
    score += 8;
    reasons.push("Instagram público analisável");
  }
  if ((lead.reviewsCount ?? 0) >= 20) {
    score += 7;
    reasons.push("negócio com sinais de demanda local");
  }
  if (lead.websiteAudit?.hasWhatsAppButton === false && lead.websiteAudit?.checked) {
    score += 6;
    reasons.push("site sem CTA claro de WhatsApp");
  }
  if (lead.websiteAudit?.hasInstagramLink && !lead.websiteAudit?.hasWhatsAppButton) {
    score += 4;
    reasons.push("presença social sem conversão direta");
  }

  const finalScore = clamp(score, 0, 100);
  return {
    score: finalScore,
    reason: reasons.length ? reasons.join(" + ") : "dados públicos indicam oportunidade moderada",
  };
}

export function defaultAnalysisForLead(lead: RawLead, audit?: WebsiteAudit): OllamaAnalysis {
  const status = inferLinkStatus(lead, audit);
  const { score, reason } = calculateOpportunityScore({ ...lead, websiteAudit: audit });
  const urgency = score >= 80 ? 5 : score >= 65 ? 4 : score >= 50 ? 3 : score >= 30 ? 2 : 1;
  const opportunity = status === "Site próprio" ? "Auditoria de conversão e melhoria de presença digital" : "Criação de site institucional ou landing page com foco em WhatsApp";

  return {
    status_link: status,
    nota_urgencia: urgency,
    score_oportunidade: score,
    diagnostico:
      status === "Site próprio"
        ? `${lead.name} possui presença digital identificada, mas ainda pode melhorar conversão, clareza e captação pelo WhatsApp.`
        : `${lead.name} apresenta sinais de presença digital fraca ou incompleta nos dados públicos coletados.`,
    oportunidade: opportunity,
    motivo_score: reason,
    script_abordagem: `Olá, tudo bem? Vi a ${lead.name} e percebi uma oportunidade de fortalecer a presença digital de vocês com uma página profissional focada em confiança e contato pelo WhatsApp. Posso te mostrar uma ideia rápida de melhoria?`,
    follow_up_1: `Oi! Passando só para saber se você conseguiu ver minha mensagem sobre uma ideia simples para melhorar a presença digital da ${lead.name}.`,
    follow_up_2: `Último contato por aqui: posso te enviar um exemplo rápido de página profissional para a ${lead.name}, sem compromisso?`,
    objecoes_possiveis: ["Já tenho Instagram", "Não preciso de site agora", "Está fora do orçamento"],
    confianca: lead.whatsappQuality === "provavel" || lead.website || audit?.checked ? "media" : "baixa",
  };
}
