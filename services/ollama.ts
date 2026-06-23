// filepath: services/ollama.ts
import axios from "axios";
import type { EnrichedLead, MessageTone, OllamaAnalysis, ProposalDraft } from "@/types/lead";
import { defaultAnalysisForLead } from "@/services/scoring";

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "llama3.2:3b";
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS ?? 30000);

function extractJson(text: string) {
  const cleaned = text.trim().replace(/^```json/i, "").replace(/^```/i, "").replace(/```$/i, "").trim();
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first >= 0 && last > first) return cleaned.slice(first, last + 1);
  return cleaned;
}

function safeAnalysisParse(text: string, fallback: OllamaAnalysis): OllamaAnalysis {
  try {
    const parsed = JSON.parse(extractJson(text)) as Partial<OllamaAnalysis>;
    return {
      status_link: parsed.status_link ?? fallback.status_link,
      nota_urgencia: Number(parsed.nota_urgencia ?? fallback.nota_urgencia),
      score_oportunidade: Number(parsed.score_oportunidade ?? fallback.score_oportunidade),
      diagnostico: parsed.diagnostico ?? fallback.diagnostico,
      oportunidade: parsed.oportunidade ?? fallback.oportunidade,
      motivo_score: parsed.motivo_score ?? fallback.motivo_score,
      script_abordagem: parsed.script_abordagem ?? fallback.script_abordagem,
      follow_up_1: parsed.follow_up_1 ?? fallback.follow_up_1,
      follow_up_2: parsed.follow_up_2 ?? fallback.follow_up_2,
      objecoes_possiveis: Array.isArray(parsed.objecoes_possiveis) ? parsed.objecoes_possiveis : fallback.objecoes_possiveis,
      confianca: parsed.confianca ?? fallback.confianca,
    };
  } catch {
    return fallback;
  }
}

export async function analyzeLeadWithOllama(lead: EnrichedLead): Promise<OllamaAnalysis & { usedFallback: boolean }> {
  const fallback = defaultAnalysisForLead(lead, lead.websiteAudit);
  const prompt = `Você é uma IA local de análise comercial para uma agência de sites e presença digital.
Analise o lead usando apenas os dados públicos abaixo. Responda em JSON válido, sem markdown.

DADOS:
${JSON.stringify({
  empresa: lead.name,
  categoria: lead.category,
  telefone: lead.phone,
  whatsappQuality: lead.whatsappQuality,
  endereco: lead.address,
  website: lead.website,
  instagram: lead.instagram,
  auditoria_site: lead.websiteAudit,
  avaliacoes: { nota: lead.rating, quantidade: lead.reviewsCount },
}, null, 2)}

FORMATO OBRIGATÓRIO:
{
  "status_link": "Sem site | Usa Linktree | Site próprio | Site quebrado/fora do ar | Link externo fraco | Não identificado",
  "nota_urgencia": 1,
  "score_oportunidade": 0,
  "diagnostico": "Resumo curto do problema encontrado.",
  "oportunidade": "Tipo de serviço recomendado.",
  "motivo_score": "Motivo curto do score.",
  "script_abordagem": "Mensagem curta para WhatsApp, humana e consultiva.",
  "follow_up_1": "Primeiro follow-up curto.",
  "follow_up_2": "Segundo follow-up curto.",
  "objecoes_possiveis": ["objeção 1", "objeção 2"],
  "confianca": "baixa | media | alta"
}

Regras: não prometa resultado garantido; não seja agressivo; cite o nome da empresa; seja específico sobre a oportunidade; não invente Instagram, WhatsApp, site ou e-mail; se um dado não estiver no JSON, diga que não foi confirmado publicamente.`;

  try {
    const response = await axios.post(
      `${OLLAMA_BASE_URL}/api/generate`,
      { model: OLLAMA_MODEL, prompt, stream: false, format: "json" },
      { timeout: OLLAMA_TIMEOUT_MS },
    );
    const content = typeof response.data?.response === "string" ? response.data.response : JSON.stringify(response.data);
    return { ...safeAnalysisParse(content, fallback), usedFallback: false };
  } catch (error) {
    console.warn(`[ollama] análise padrão usada para ${lead.name}:`, error instanceof Error ? error.message : error);
    return { ...fallback, usedFallback: true };
  }
}

export async function generateMessageVariant(lead: EnrichedLead, tone: MessageTone): Promise<string> {
  const base = lead.analysis.script_abordagem;
  const prompt = `Reescreva a mensagem de prospecção abaixo no tom "${tone}".
Use português do Brasil, seja curto, humano, consultivo e sem promessa de resultado.
Empresa: ${lead.name}
Oportunidade: ${lead.analysis.oportunidade}
Diagnóstico: ${lead.analysis.diagnostico}
Mensagem base: ${base}
Responda apenas com a mensagem.`;

  try {
    const response = await axios.post(
      `${OLLAMA_BASE_URL}/api/generate`,
      { model: OLLAMA_MODEL, prompt, stream: false },
      { timeout: OLLAMA_TIMEOUT_MS },
    );
    return String(response.data?.response ?? base).trim();
  } catch {
    if (tone === "followup_1") return lead.analysis.follow_up_1;
    if (tone === "followup_2") return lead.analysis.follow_up_2;
    return base;
  }
}


export async function improveProposalWithOllama(lead: EnrichedLead, proposal: ProposalDraft): Promise<ProposalDraft & { usedFallback: boolean }> {
  const prompt = `Você é uma IA local de proposta comercial para uma agência de sites e presença digital.
Melhore a proposta abaixo sem prometer resultado garantido, sem inventar dados e mantendo tom humano, consultivo e profissional.
Responda em JSON válido, sem markdown.

DADOS DO LEAD:
${JSON.stringify({
  empresa: lead.name,
  categoria: lead.category,
  cidade: lead.city,
  score: lead.analysis.score_oportunidade,
  status_link: lead.analysis.status_link,
  diagnostico: lead.analysis.diagnostico,
  oportunidade: lead.analysis.oportunidade,
  website: lead.website,
  instagram: lead.instagram?.url ?? lead.instagramUrl,
  whatsapp_confirmado: lead.whatsappQuality,
  avaliacoes: { nota: lead.rating, quantidade: lead.reviewsCount },
}, null, 2)}

PROPOSTA ATUAL:
${JSON.stringify(proposal, null, 2)}

FORMATO OBRIGATÓRIO:
{
  "title": "Título da proposta",
  "offer": "Pacote recomendado",
  "price": 997,
  "deadline": "7 dias úteis",
  "messageShort": "Mensagem curta para WhatsApp",
  "messageLong": "Proposta completa formatada em texto"
}

Regras: mantenha português do Brasil; preserve preço e prazo se fizer sentido; não crie disparo automático; texto deve servir para copiar manualmente; não prometa vendas garantidas; não invente dados não presentes.`;

  try {
    const response = await axios.post(
      `${OLLAMA_BASE_URL}/api/generate`,
      { model: OLLAMA_MODEL, prompt, stream: false, format: "json" },
      { timeout: OLLAMA_TIMEOUT_MS },
    );
    const content = typeof response.data?.response === "string" ? response.data.response : JSON.stringify(response.data);
    const parsed = JSON.parse(extractJson(content)) as Partial<ProposalDraft>;
    return {
      ...proposal,
      title: parsed.title ?? proposal.title,
      offer: parsed.offer ?? proposal.offer,
      price: Number(parsed.price ?? proposal.price),
      deadline: parsed.deadline ?? proposal.deadline,
      messageShort: parsed.messageShort ?? proposal.messageShort,
      messageLong: parsed.messageLong ?? proposal.messageLong,
      updatedAt: new Date().toISOString(),
      usedFallback: false,
    };
  } catch (error) {
    console.warn(`[ollama] proposta local mantida para ${lead.name}:`, error instanceof Error ? error.message : error);
    return { ...proposal, usedFallback: true };
  }
}
