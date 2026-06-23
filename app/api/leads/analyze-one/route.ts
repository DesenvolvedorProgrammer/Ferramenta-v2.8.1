// filepath: app/api/leads/analyze-one/route.ts
import { NextResponse } from "next/server";
import type { EnrichedLead } from "@/types/lead";
import { analyzeExistingLead } from "@/services/lead-enrichment";

export const runtime = "nodejs";
export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { lead: EnrichedLead };
    if (!body.lead?.id) return NextResponse.json({ success: false, message: "Lead inválido." }, { status: 400 });
    const lead = await analyzeExistingLead(body.lead);
    return NextResponse.json({ success: true, lead });
  } catch (error) {
    console.error("[api/leads/analyze-one] erro:", error);
    return NextResponse.json({ success: false, message: "Não foi possível analisar este lead." }, { status: 500 });
  }
}
