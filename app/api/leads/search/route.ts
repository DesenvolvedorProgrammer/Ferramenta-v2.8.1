// filepath: app/api/leads/search/route.ts
import { NextResponse } from "next/server";
import type { SearchPayload, SearchResponse } from "@/types/lead";
import { searchLeadsOnMaps } from "@/automation/scraper";
import { enrichLeads } from "@/services/lead-enrichment";
import { buildSearchSummary } from "@/services/reporting";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as SearchPayload;
    const niche = String(payload.niche ?? "").trim();
    const city = String(payload.city ?? "").trim();
    const limit = Math.min(Math.max(Number(payload.limit ?? process.env.SCRAPER_DEFAULT_LIMIT ?? 10), 1), 50);
    const analyzeWithAi = Boolean(payload.analyzeWithAi);
    const depth = payload.depth ?? "rapido";

    if (!niche || !city) {
      return NextResponse.json<SearchResponse>(
        {
          success: false,
          total: 0,
          leads: [],
          message: "Informe nicho e cidade para iniciar a busca.",
          mode: "demo",
          pipeline: { collection: "failed", enrichment: "skipped", ai: "skipped" },
        },
        { status: 400 },
      );
    }

    console.log(`[api/leads/search] nova busca: ${niche} em ${city} | limite ${limit} | modo ${depth} | IA ${analyzeWithAi ? "sim" : "não"}`);

    const collected = await searchLeadsOnMaps({ niche, city, limit, depth });
    const readInstagramDuringSearch = (process.env.INSTAGRAM_READ_DURING_SEARCH ?? "false").toLowerCase() === "true";
    const leads = collected.leads.length > 0 ? await enrichLeads(collected.leads, { analyzeWithAi, readInstagram: readInstagramDuringSearch }) : [];
    const summary = buildSearchSummary(niche, city, leads);

    return NextResponse.json<SearchResponse>({
      success: true,
      total: leads.length,
      leads,
      summary,
      message: collected.message,
      mode: collected.mode,
      logs: collected.logs,
      pipeline: {
        collection: leads.length === 0 ? "failed" : leads.length >= Math.min(limit, collected.leads.length) ? "completed" : "partial",
        enrichment: "completed",
        ai: analyzeWithAi ? "completed" : "skipped",
      },
    });
  } catch (error) {
    console.error("[api/leads/search] erro:", error);
    return NextResponse.json<SearchResponse>(
      {
        success: false,
        total: 0,
        leads: [],
        message: "Não foi possível concluir a busca agora. Confira o terminal, o Playwright e tente novamente com menos leads.",
        mode: "demo",
        pipeline: { collection: "failed", enrichment: "failed", ai: "skipped" },
      },
      { status: 500 },
    );
  }
}
