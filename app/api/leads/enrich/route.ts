// filepath: app/api/leads/enrich/route.ts
import { NextResponse } from "next/server";
import type { EnrichedLead, EnrichmentPayload, EnrichmentResponse, OperationLog } from "@/types/lead";
import { createId } from "@/lib/utils";
import { deepenLeadData } from "@/services/lead-enrichment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request: Request) {
  const logs: OperationLog[] = [];
  try {
    const payload = (await request.json()) as EnrichmentPayload;
    const leads = Array.isArray(payload.leads) ? payload.leads : [];
    const scope = payload.scope ?? "incompletos";
    const depth = payload.depth ?? "equilibrado";

    if (!leads.length) {
      return NextResponse.json<EnrichmentResponse>({ success: false, leads: [], processed: 0, logs, message: "Nenhum lead recebido para enriquecer." }, { status: 400 });
    }

    addLog(logs, "running", "Enriquecimento iniciado", `Escopo: ${scope} • Profundidade: ${depth}`);
    const limit = depth === "profundo" ? Number(process.env.ENRICH_MAX_LEADS_DEEP ?? 20) : Number(process.env.ENRICH_MAX_LEADS ?? 25);
    const selected = selectLeads(leads, scope).slice(0, limit);
    const selectedIds = new Set(selected.map((lead) => lead.id));
    if (selected.length < selectLeads(leads, scope).length) addLog(logs, "warning", "Limite de enriquecimento aplicado", `${selected.length} de ${selectLeads(leads, scope).length} leads selecionados. Aumente ENRICH_MAX_LEADS para processar mais.`);
    const next: EnrichedLead[] = [];

    for (const lead of leads) {
      if (!selectedIds.has(lead.id)) {
        next.push(lead);
        continue;
      }
      try {
        addLog(logs, "running", `Enriquecendo ${lead.name}`, "Auditoria de site e tentativa de Instagram público sem login.");
        const enriched = await deepenLeadData(lead, { readInstagram: true, deepAudit: true });
        addLog(logs, "success", `Dados atualizados: ${lead.name}`, `${enriched.instagramUrl ? "Instagram encontrado" : "Instagram não confirmado"} • ${enriched.websiteAudit.checked ? "site auditado" : "site não auditado"}`);
        next.push(enriched);
      } catch (error) {
        addLog(logs, "warning", `Parcial: ${lead.name}`, error instanceof Error ? error.message : "Falha desconhecida no enriquecimento.");
        next.push({ ...lead, tags: [...new Set([...lead.tags, "Enriquecimento parcial"])] });
      }
    }

    return NextResponse.json<EnrichmentResponse>({ success: true, leads: next, processed: selected.length, logs, message: `Enriquecimento concluído em ${selected.length} lead(s).` });
  } catch (error) {
    addLog(logs, "error", "Erro no enriquecimento", error instanceof Error ? error.message : "Erro inesperado.");
    return NextResponse.json<EnrichmentResponse>({ success: false, leads: [], processed: 0, logs, message: "Não foi possível enriquecer os leads agora." }, { status: 500 });
  }
}

function selectLeads(leads: EnrichedLead[], scope: NonNullable<EnrichmentPayload["scope"]>) {
  if (scope === "top") return [...leads].sort((a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade);
  if (scope === "todos") return leads;
  if (scope === "sem_instagram") return leads.filter((lead) => !lead.instagramUrl && !lead.instagram.url && !lead.websiteAudit.discoveredInstagramUrls?.length).sort((a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade);
  if (scope === "sem_whatsapp") return leads.filter((lead) => !lead.normalizedPhone || ["ausente", "invalido", "fixo"].includes(lead.whatsappQuality)).sort((a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade);
  return leads.filter((lead) => !lead.instagramUrl || !lead.websiteAudit.checked || !lead.normalizedPhone || lead.websiteAudit.notes.some((note) => /adiada|não/i.test(note))).sort((a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade);
}

function addLog(logs: OperationLog[], status: OperationLog["status"], title: string, message: string) {
  logs.push({ id: createId("log"), time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }), title, message, status });
}
