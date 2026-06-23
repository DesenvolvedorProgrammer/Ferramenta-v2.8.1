// filepath: services/lead-enrichment.ts
import { chromium } from "playwright";
import type { EnrichedLead, EvidenceItem, InstagramProfile, RawLead } from "@/types/lead";
import { createId } from "@/lib/utils";
import { auditWebsite, findInstagramFromWebsite } from "@/services/site-audit";
import { normalizeBrazilianPhone } from "@/services/phone";
import { defaultAnalysisForLead, calculateOpportunityScore } from "@/services/scoring";
import { analyzeLeadWithOllama } from "@/services/ollama";

export interface EnrichmentOptions {
  analyzeWithAi: boolean;
  readInstagram?: boolean;
}

export async function enrichLeads(rawLeads: RawLead[], options: EnrichmentOptions): Promise<EnrichedLead[]> {
  const enriched: EnrichedLead[] = [];
  const seen = new Map<string, string>();
  const fastEnrichment = (process.env.ENRICHMENT_FAST_MODE ?? "true").toLowerCase() === "true";

  for (const rawLead of rawLeads) {
    const websiteAudit = fastEnrichment ? createDeferredWebsiteAudit(rawLead.website) : await auditWebsite(rawLead.website);
    const instagramUrl = fastEnrichment ? rawLead.instagramUrl : rawLead.instagramUrl ?? (websiteAudit.hasInstagramLink ? await findInstagramFromWebsite(rawLead.website) : undefined);
    const instagram = options.readInstagram === false || fastEnrichment ? notAttemptedInstagram(instagramUrl) : await readPublicInstagram(instagramUrl);
    const evidence = createEvidence(rawLead, websiteAudit.checked ? websiteAudit.url : rawLead.website, instagram.url);

    const initial: EnrichedLead = {
      ...rawLead,
      instagram,
      instagramUrl: instagram.url ?? rawLead.instagramUrl,
      websiteAudit,
      analysis: defaultAnalysisForLead(rawLead, websiteAudit),
      commercialStatus: "novo",
      nextAction: rawLead.normalizedPhone ? "chamar_agora" : "ligar",
      tags: buildTags(rawLead, websiteAudit, instagram),
      confidenceScore: 0,
      evidence,
      collectionStatus: "completed",
    };

    const scored = calculateOpportunityScore(initial);
    initial.analysis.score_oportunidade = scored.score;
    initial.analysis.motivo_score = scored.reason;
    initial.confidenceScore = calculateConfidence(initial);

    const duplicateKey = `${rawLead.name.toLowerCase().replace(/\W/g, "")}_${rawLead.normalizedPhone ?? rawLead.website ?? rawLead.address ?? ""}`;
    if (seen.has(duplicateKey)) {
      initial.isDuplicate = true;
      initial.duplicateReason = `Possível duplicado de ${seen.get(duplicateKey)}`;
      initial.tags.push("Possível duplicado");
    } else {
      seen.set(duplicateKey, rawLead.name);
    }

    if (options.analyzeWithAi) {
      const analysis = await analyzeLeadWithOllama(initial);
      initial.analysis = analysis;
      if (analysis.usedFallback) initial.tags.push("Análise padrão");
      initial.collectionStatus = "completed";
    }

    enriched.push(initial);
  }

  return enriched;
}

export async function analyzeExistingLead(lead: EnrichedLead): Promise<EnrichedLead> {
  const analysis = await analyzeLeadWithOllama(lead);
  return {
    ...lead,
    analysis,
    tags: analysis.usedFallback ? [...new Set([...lead.tags.filter((tag) => tag !== "IA Local"), "Análise padrão"])] : [...new Set([...lead.tags.filter((tag) => tag !== "Análise padrão" && tag !== "Análise padrão rápida" && tag !== "Aguardando IA"), "IA Local"])],
    collectionStatus: "completed",
  };
}

function createDeferredWebsiteAudit(rawUrl?: string): EnrichedLead["websiteAudit"] {
  if (!rawUrl) {
    return {
      checked: false,
      hasSsl: false,
      hasWhatsAppButton: false,
      hasInstagramLink: false,
      usesLinktree: false,
      appearsBroken: false,
      isLikelyAggregator: false,
      discoveredInstagramUrls: [],
      discoveredWhatsAppUrls: [],
      discoveredPhones: [],
      discoveredEmails: [],
      notes: ["Auditoria técnica adiada para manter a coleta rápida."],
    };
  }

  const isAggregator = /linktr\.ee|bio\.site|beacons\.ai|taplink|instabio|wa\.me|api\.whatsapp\.com|bit\.ly/i.test(rawUrl);
  return {
    checked: false,
    url: rawUrl,
    hasSsl: /^https:\/\//i.test(rawUrl),
    hasWhatsAppButton: /wa\.me|api\.whatsapp\.com/i.test(rawUrl),
    hasInstagramLink: /instagram\.com/i.test(rawUrl),
    usesLinktree: /linktr\.ee/i.test(rawUrl),
    appearsBroken: false,
    isLikelyAggregator: isAggregator,
    discoveredInstagramUrls: /instagram\.com/i.test(rawUrl) ? [rawUrl] : [],
    discoveredWhatsAppUrls: /wa\.me|api\.whatsapp\.com/i.test(rawUrl) ? [rawUrl] : [],
    discoveredPhones: [],
    discoveredEmails: [],
    notes: ["Auditoria completa adiada. Use a aba Análise para aprofundar este lead."],
  };
}

function notAttemptedInstagram(url?: string): InstagramProfile {
  return { url, status: "not_attempted", message: "Leitura pública do Instagram não executada nesta etapa." };
}

async function readPublicInstagram(url?: string): Promise<InstagramProfile> {
  if (!url) return { status: "not_found", message: "Instagram não localizado nos dados públicos." };
  if ((process.env.INSTAGRAM_PUBLIC_READ ?? "true") !== "true") return notAttemptedInstagram(url);

  let browser;
  try {
    browser = await chromium.launch({ headless: (process.env.SCRAPER_HEADLESS ?? "true") === "true" });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: "pt-BR" });
    await optimizePageForFastPublicRead(page);
    const timeout = Number(process.env.INSTAGRAM_TIMEOUT_MS ?? 9000);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout });
    await page.waitForTimeout(Number(process.env.INSTAGRAM_DELAY_MS ?? 600));
    const text = await page.locator("body").innerText({ timeout: Math.min(timeout, 6000) }).catch(() => "");

    return {
      url: page.url(),
      displayName: text.split("\n").find((line) => line.length > 2 && line.length < 80),
      bio: text.slice(0, 700),
      externalLink: text.match(/https?:\/\/[^\s]+/i)?.[0],
      followers: text.match(/([\d.,]+\s*(?:mil|mi|k|m)?\s*seguidores|followers)/i)?.[0],
      status: text.length > 80 ? "public_read" : "private_or_blocked",
      message: text.length > 80 ? "Perfil lido publicamente." : "Não foi possível ler conteúdo público suficiente.",
    };
  } catch (error) {
    return {
      url,
      status: "failed",
      message: `Não foi possível ler publicamente: ${error instanceof Error ? error.message : "erro desconhecido"}`,
    };
  } finally {
    await browser?.close().catch(() => undefined);
  }
}

function buildTags(lead: RawLead, audit: EnrichedLead["websiteAudit"], instagram: InstagramProfile) {
  const tags = new Set<string>();
  if (!lead.website) tags.add("Precisa de site");
  if (audit.usesLinktree) tags.add("Usa Linktree");
  if (audit.appearsBroken) tags.add("Site com falha");
  if (lead.normalizedPhone) tags.add("WhatsApp provável");
  if (instagram.status === "public_read") tags.add("Instagram público");
  if (!audit.hasWhatsAppButton && audit.checked) tags.add("Sem CTA claro");
  return [...tags];
}

function createEvidence(lead: RawLead, websiteUrl?: string, instagramUrl?: string): EvidenceItem[] {
  const capturedAt = new Date().toISOString();
  const items: EvidenceItem[] = [];
  if (lead.mapsUrl) items.push({ id: createId("evidence"), label: "Perfil no Google Maps", url: lead.mapsUrl, capturedAt, type: "maps", note: "Fonte inicial do lead." });
  if (websiteUrl) items.push({ id: createId("evidence"), label: "Auditoria do site", url: websiteUrl, capturedAt, type: "website", note: "Verificação técnica simples da presença digital." });
  if (instagramUrl) items.push({ id: createId("evidence"), label: "Instagram público", url: instagramUrl, capturedAt, type: "instagram", note: "Leitura pública sem login." });
  return items;
}

function calculateConfidence(lead: EnrichedLead) {
  let score = 35;
  if (lead.source === "google_maps") score += 20;
  if (lead.normalizedPhone) score += 15;
  if (lead.websiteAudit.checked) score += 15;
  if (lead.instagram.status === "public_read") score += 10;
  if (lead.rating || lead.reviewsCount) score += 5;
  return Math.min(score, 100);
}


async function optimizePageForFastPublicRead(page: import("playwright").Page) {
  if ((process.env.SCRAPER_BLOCK_ASSETS ?? "true") !== "true") return;
  await page.route("**/*", async (route) => {
    const type = route.request().resourceType();
    if (["image", "media", "font"].includes(type)) return route.abort().catch(() => undefined);
    return route.continue().catch(() => undefined);
  }).catch(() => undefined);
}

export async function deepenLeadData(lead: EnrichedLead, options: { readInstagram: boolean; deepAudit: boolean }): Promise<EnrichedLead> {
  const websiteAudit = options.deepAudit ? await auditWebsite(lead.website) : lead.websiteAudit;
  const discoveredInstagram =
    lead.instagramUrl ??
    lead.instagram.url ??
    websiteAudit.discoveredInstagramUrls?.[0] ??
    (websiteAudit.hasInstagramLink ? await findInstagramFromWebsite(lead.website) : undefined);
  const instagram = options.readInstagram ? await readPublicInstagram(discoveredInstagram) : notAttemptedInstagram(discoveredInstagram);
  const phoneFromWebsite = pickBestWebsitePhone(websiteAudit.discoveredWhatsAppUrls ?? [], websiteAudit.discoveredPhones ?? []);
  const phoneData = phoneFromWebsite ? normalizeBrazilianPhone(phoneFromWebsite) : undefined;
  const shouldUpgradePhone = Boolean(phoneData?.normalized && (!lead.normalizedPhone || lead.whatsappQuality === "ausente" || lead.whatsappQuality === "invalido" || lead.whatsappQuality === "fixo"));
  const evidence = createEvidence(lead, websiteAudit.checked ? websiteAudit.url : lead.website, instagram.url ?? discoveredInstagram);
  const tags = buildTags(lead, websiteAudit, instagram);
  if (websiteAudit.discoveredEmails?.length) tags.push("E-mail público");
  if (phoneData?.normalized) tags.push("WhatsApp via site");

  const nextLead: EnrichedLead = {
    ...lead,
    phone: shouldUpgradePhone ? phoneFromWebsite : lead.phone,
    normalizedPhone: shouldUpgradePhone ? phoneData?.normalized : lead.normalizedPhone,
    whatsappQuality: shouldUpgradePhone ? "confirmado" : lead.whatsappQuality,
    collectionMessage: shouldUpgradePhone ? "WhatsApp confirmado por link/telefone no site oficial." : lead.collectionMessage,
    instagram,
    instagramUrl: instagram.url ?? discoveredInstagram,
    websiteAudit,
    tags: [...new Set([...(lead.tags ?? []), ...tags, "Dados enriquecidos"])],
    evidence: mergeEvidence(lead.evidence, evidence),
  };

  const scored = calculateOpportunityScore(nextLead);
  nextLead.analysis = {
    ...nextLead.analysis,
    score_oportunidade: scored.score,
    motivo_score: scored.reason,
    diagnostico: refineDiagnostic(nextLead),
  };
  nextLead.confidenceScore = calculateConfidence(nextLead);
  return nextLead;
}

function pickBestWebsitePhone(whatsappUrls: string[], phones: string[]) {
  for (const url of whatsappUrls) {
    const decoded = decodeURIComponent(url);
    const fromWaMe = decoded.match(/wa\.me\/(\d{10,14})/i)?.[1];
    if (fromWaMe) return fromWaMe;
    const fromQuery = decoded.match(/[?&]phone=(\d{10,14})/i)?.[1];
    if (fromQuery) return fromQuery;
  }
  return phones[0];
}

function refineDiagnostic(lead: EnrichedLead) {
  const pieces: string[] = [];
  if (lead.instagramUrl) pieces.push("Instagram localizado em fonte pública");
  if (lead.whatsappQuality === "confirmado") pieces.push("WhatsApp confirmado no site");
  if (!lead.website) pieces.push("site próprio não encontrado");
  if (lead.websiteAudit.appearsBroken) pieces.push("site apresenta falha ou resposta ruim");
  if (lead.websiteAudit.checked && !lead.websiteAudit.hasWhatsAppButton) pieces.push("site sem CTA claro para WhatsApp");
  if (!pieces.length) return lead.analysis.diagnostico;
  return `${lead.name}: ${pieces.join(" + ")}.`;
}

function mergeEvidence(current: EvidenceItem[], next: EvidenceItem[]) {
  const byKey = new Map<string, EvidenceItem>();
  for (const item of [...current, ...next]) byKey.set(`${item.type}_${item.url ?? item.label}`, item);
  return [...byKey.values()];
}
