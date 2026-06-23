// filepath: lib/proposal.ts
// ─── Propostas comerciais locais — v2.8.0 Parte 6 ────────────────────────
// Geração 100% local/defensiva. Ollama pode melhorar o texto via API, mas
// nunca é obrigatório para criar uma proposta utilizável.

import type { EnrichedLead, ProposalDraft, ProposalDraftStatus } from "@/types/lead";
import { createId } from "@/lib/utils";

export interface ProposalBlueprint {
  diagnostic: string;
  problem: string;
  solution: string;
  packageName: string;
  recommendedPrice: number;
  deadline: string;
}

export const PROPOSAL_STATUS_LABELS: Record<ProposalDraftStatus, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  aprovada: "Aprovada",
  aceita: "Aprovada",
  recusada: "Recusada",
  expirada: "Expirada",
};

function hasOwnWebsite(lead: EnrichedLead) {
  return Boolean(lead.website && lead.analysis.status_link === "Site próprio" && !lead.websiteAudit.appearsBroken);
}

function hasSocialSignal(lead: EnrichedLead) {
  return Boolean(lead.instagramUrl || lead.instagram.url || lead.websiteAudit.discoveredInstagramUrls?.length);
}

function hasContactSignal(lead: EnrichedLead) {
  return Boolean(lead.normalizedPhone || lead.websiteAudit.discoveredWhatsAppUrls?.length || lead.websiteAudit.discoveredEmails?.length);
}

export function getSuggestedProposalValue(lead: EnrichedLead) {
  if (lead.proposalValue && lead.proposalValue > 0) return lead.proposalValue;

  const score = lead.analysis.score_oportunidade;
  if (score >= 85) return 1497;
  if (score >= 65) return 1197;
  if (!hasOwnWebsite(lead)) return 997;
  return 797;
}

export function buildProposalBlueprint(lead: EnrichedLead): ProposalBlueprint {
  const score = lead.analysis.score_oportunidade;
  const websiteText = hasOwnWebsite(lead)
    ? "O negócio já possui site, então a oportunidade principal é melhorar conversão, CTA para WhatsApp e apresentação comercial."
    : "Não foi encontrado um site próprio forte, o que pode fazer o cliente depender só de redes sociais, Google Maps ou links externos.";

  const socialText = hasSocialSignal(lead)
    ? "Foram encontrados sinais de presença em redes sociais, então a proposta pode conectar site, WhatsApp e prova social."
    : "Não há sinal social público forte nos dados coletados, então a proposta deve priorizar presença profissional e contato rápido.";

  const contactText = hasContactSignal(lead)
    ? "Há canal de contato público aproveitável para abordagem manual e acompanhamento comercial."
    : "O canal de contato ainda não está totalmente confirmado, então a abordagem deve ser cuidadosa e consultiva.";

  const packageName = score >= 80
    ? "Pacote Presença Premium + Conversão no WhatsApp"
    : score >= 55
      ? "Pacote Site Profissional + Página de Contato"
      : "Pacote Presença Digital Essencial";

  return {
    diagnostic: `${lead.name} aparece como uma oportunidade ${score >= 80 ? "forte" : score >= 55 ? "média" : "inicial"} no nicho ${lead.category ?? "informado"} em ${lead.city ?? "sua região"}. ${websiteText}`,
    problem: `${websiteText} ${socialText} ${contactText}`,
    solution: "Criar ou melhorar uma presença digital com página profissional, botões claros para WhatsApp, informações de confiança, prova social e estrutura pronta para campanhas futuras.",
    packageName,
    recommendedPrice: getSuggestedProposalValue(lead),
    deadline: "7 dias úteis",
  };
}

export function buildLocalProposalDraft(lead: EnrichedLead, existing?: ProposalDraft): ProposalDraft {
  const now = new Date().toISOString();
  const blueprint = buildProposalBlueprint(lead);
  const price = existing?.price && existing.price > 0 ? existing.price : blueprint.recommendedPrice;
  const deadline = existing?.deadline || blueprint.deadline;
  const title = existing?.title || `Proposta comercial — ${lead.name}`;
  const offer = existing?.offer || blueprint.packageName;

  const messageShort = existing?.messageShort || `Olá! Analisei a presença digital da ${lead.name} e vi uma oportunidade de melhorar a apresentação online e facilitar contatos pelo WhatsApp. Posso te mandar uma proposta simples?`;

  const messageLong = existing?.messageLong || [
    `Olá! Fiz uma análise rápida da presença digital da ${lead.name}.`,
    "",
    `Diagnóstico: ${blueprint.diagnostic}`,
    "",
    `Problema encontrado: ${blueprint.problem}`,
    "",
    `Solução sugerida: ${blueprint.solution}`,
    "",
    `Pacote recomendado: ${offer}`,
    `Investimento sugerido: R$ ${price.toLocaleString("pt-BR")}`,
    `Prazo estimado: ${deadline}`,
    "",
    "A ideia é deixar o negócio mais profissional, facilitar o contato de clientes interessados e organizar melhor as informações públicas da empresa, sem prometer resultado garantido.",
  ].join("\n");

  return {
    id: existing?.id ?? createId("proposal"),
    leadId: lead.id,
    title,
    offer,
    price,
    deadline,
    messageShort,
    messageLong,
    status: existing?.status ?? "rascunho",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}
