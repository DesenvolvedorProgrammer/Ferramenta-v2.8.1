// filepath: app/api/proposals/improve/route.ts
import { NextResponse } from "next/server";
import type { EnrichedLead, ProposalDraft } from "@/types/lead";
import { improveProposalWithOllama } from "@/services/ollama";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { lead: EnrichedLead; proposal: ProposalDraft };
    if (!body.lead?.id || !body.proposal?.id) {
      return NextResponse.json({ success: false, message: "Payload inválido." }, { status: 400 });
    }

    const proposal = await improveProposalWithOllama(body.lead, body.proposal);
    return NextResponse.json({
      success: true,
      proposal,
      usedFallback: proposal.usedFallback,
      message: proposal.usedFallback ? "IA local indisponível. Proposta local mantida." : "Proposta melhorada com IA local.",
    });
  } catch (error) {
    console.error("[api/proposals/improve] erro:", error);
    return NextResponse.json({ success: false, message: "Não foi possível melhorar a proposta." }, { status: 500 });
  }
}
