// filepath: app/api/leads/analyze/route.ts
import { NextResponse } from "next/server";
import type { EnrichedLead, OperationLog } from "@/types/lead";
import { createId } from "@/lib/utils";
import { analyzeExistingLead } from "@/services/lead-enrichment";
import { buildSearchSummary } from "@/services/reporting";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_AI_LEADS = Number(process.env.AI_MAX_LEADS_PER_BATCH ?? 5);
const AI_CONCURRENCY = Math.max(1, Math.min(3, Number(process.env.AI_CONCURRENCY ?? 1)));

export async function POST(request: Request) {
  const logs: OperationLog[] = [];
  try {
    const body = (await request.json()) as { leads: EnrichedLead[]; niche?: string; city?: string };
    const leads = Array.isArray(body.leads) ? body.leads : [];
    const ordered = [...leads].sort((a, b) => b.analysis.score_oportunidade - a.analysis.score_oportunidade);
    const aiTargets = ordered.slice(0, Math.max(1, MAX_AI_LEADS));
    const targetIds = new Set(aiTargets.map((lead) => lead.id));
    const analyzedMap = new Map<string, EnrichedLead>();

    addLog(logs, "running", "IA Local iniciada", `Modelo Ollama analisando até ${aiTargets.length} lead(s), concorrência ${AI_CONCURRENCY}.`);
    for (let index = 0; index < aiTargets.length; index += AI_CONCURRENCY) {
      const batch = aiTargets.slice(index, index + AI_CONCURRENCY);
      addLog(logs, "running", `Lote ${Math.floor(index / AI_CONCURRENCY) + 1}`, `Analisando: ${batch.map((lead) => lead.name).join(", ")}`);
      const results = await Promise.allSettled(batch.map((lead) => analyzeExistingLead(lead)));
      results.forEach((result, resultIndex) => {
        const original = batch[resultIndex];
        if (!original) return;
        if (result.status === "fulfilled") {
          analyzedMap.set(original.id, result.value);
          addLog(logs, "success", `IA aplicada: ${original.name}`, `Score atualizado para ${result.value.analysis.score_oportunidade}/100.`);
        } else {
          analyzedMap.set(original.id, { ...original, tags: [...new Set([...original.tags, "Análise padrão rápida"])] });
          addLog(logs, "warning", `Fallback: ${original.name}`, "A IA demorou/falhou neste lead. Mantida análise padrão para não travar.");
        }
      });
    }

    const analyzed = leads.map((lead) => analyzedMap.get(lead.id) ?? (targetIds.has(lead.id) ? lead : { ...lead, tags: [...new Set([...lead.tags, "Aguardando IA"])] }));
    const message = leads.length > MAX_AI_LEADS
      ? `IA Local aplicada em lote controlado aos ${Math.min(MAX_AI_LEADS, leads.length)} leads com maior score. Os demais ficaram na fila para análise individual.`
      : "IA Local aplicada aos leads carregados.";

    addLog(logs, "success", "Análise concluída", message);
    return NextResponse.json({ success: true, total: analyzed.length, leads: analyzed, summary: buildSearchSummary(body.niche ?? "Busca", body.city ?? "Cidade", analyzed), message, logs });
  } catch (error) {
    console.error("[api/leads/analyze] erro:", error);
    addLog(logs, "error", "Análise falhou", "Tente analisar menos leads por vez ou use um modelo mais leve.");
    return NextResponse.json({ success: false, message: "A análise com IA falhou. Tente analisar menos leads por vez ou use modelo llama3.2:1b.", logs }, { status: 500 });
  }
}

function addLog(logs: OperationLog[], status: OperationLog["status"], title: string, message: string) {
  logs.push({ id: createId("log"), time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }), title, message, status });
}
