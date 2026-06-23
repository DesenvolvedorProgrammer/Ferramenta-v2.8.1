// filepath: app/api/messages/generate/route.ts
import { NextResponse } from "next/server";
import type { EnrichedLead, MessageTone } from "@/types/lead";
import { generateMessageVariant } from "@/services/ollama";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { lead: EnrichedLead; tone: MessageTone };
    if (!body.lead?.id || !body.tone) return NextResponse.json({ success: false, message: "Payload inválido." }, { status: 400 });
    const message = await generateMessageVariant(body.lead, body.tone);
    return NextResponse.json({ success: true, message });
  } catch (error) {
    console.error("[api/messages/generate] erro:", error);
    return NextResponse.json({ success: false, message: "Não foi possível gerar a mensagem." }, { status: 500 });
  }
}
