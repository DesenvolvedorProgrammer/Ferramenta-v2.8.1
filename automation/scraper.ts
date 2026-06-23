// filepath: automation/scraper.ts
// ─── Scraper Google Maps (Playwright) ───────────────────────────────────────
// NÃO alterar a lógica de busca sem testes. Função principal: scrapeLeads().
// Controla headless via env SCRAPER_HEADLESS. Candidatos, deduplicação e limites.
import { chromium, type Browser, type Page } from "playwright";
import type { RawLead, SearchDepth, OperationLog } from "@/types/lead";
import { createId } from "@/lib/utils";
import { createDemoLeads } from "@/lib/mock-data";
import { extractPhones, normalizeBrazilianPhone } from "@/services/phone";

interface ScraperOptions {
  niche: string;
  city: string;
  limit: number;
  depth?: SearchDepth;
}

interface ScraperResult {
  leads: RawLead[];
  mode: "demo" | "live";
  message?: string;
  logs: OperationLog[];
}

interface DepthConfig {
  leadTimeout: number;
  panelWait: number;
  maxScrolls: number;
  readBodyTimeout: number;
  delay: number;
  tryInstagramOnMaps: boolean;
  quickSelectorTimeout: number;
}

const allowDemoFallback = (process.env.SCRAPER_FALLBACK_TO_DEMO ?? "false").toLowerCase() === "true";
const blockAssets = (process.env.SCRAPER_BLOCK_ASSETS ?? "true").toLowerCase() === "true";

export async function searchLeadsOnMaps({ niche, city, limit, depth = "rapido" }: ScraperOptions): Promise<ScraperResult> {
  const mode = (process.env.SCRAPER_MODE ?? "demo").toLowerCase();
  const cleanNiche = niche.trim();
  const cleanCity = city.trim();
  const config = getDepthConfig(depth);
  const logs: OperationLog[] = [];

  addLog(logs, "running", "Busca preparada", `Nicho: ${cleanNiche} • Cidade: ${cleanCity} • Modo: ${depth}`);

  if (mode !== "live") {
    addLog(logs, "success", "Modo demo", "SCRAPER_MODE não está como live. Dados demonstrativos foram gerados sem misturar cache antigo.");
    return {
      leads: createDemoLeads(cleanNiche, cleanCity, limit),
      mode: "demo",
      logs,
      message: `Modo demo ativo. Os leads abaixo são demonstrativos para ${cleanNiche} em ${cleanCity}.`,
    };
  }

  let browser: Browser | undefined;
  try {
    console.log(`[maps] v2.8 live: "${cleanNiche}" em "${cleanCity}" | limite ${limit} | modo ${depth}`);
    const headless = (process.env.SCRAPER_HEADLESS ?? "true").toLowerCase() === "true";
    addLog(logs, "running", headless ? "Navegador invisível" : "Navegador visível", headless ? "Coleta headless: o Google Maps não abre janela no notebook." : "Modo visual ativo para depuração.");
    browser = await chromium.launch({
      headless,
      args: [
        "--disable-dev-shm-usage",
        "--disable-extensions",
        "--disable-background-networking",
        "--disable-renderer-backgrounding",
        "--disable-background-timer-throttling",
      ],
    });

    const page = await browser.newPage({ viewport: { width: 1366, height: 860 }, locale: "pt-BR" });
    page.setDefaultTimeout(Math.min(config.leadTimeout, 25000));
    await optimizePage(page, depth);

    const query = `${cleanNiche} ${cleanCity}`;
    addLog(logs, "running", "Abrindo Google Maps", `Pesquisando: ${query}`);
    await page.goto(`https://www.google.com/maps/search/${encodeURIComponent(query)}`, { waitUntil: "domcontentloaded", timeout: 25000 });
    await acceptConsentIfPresent(page);
    await page.waitForTimeout(config.panelWait);

    addLog(logs, "running", "Coletando lista inicial", "Lendo cards visíveis e rolando resultados com limite controlado.");
    const linkTarget = Math.min(Math.max(limit * 5, limit + 30), 140);
    const links = await collectPlaceLinks(page, linkTarget, config);
    addLog(logs, links.length ? "success" : "warning", "Links coletados", `${links.length} perfil(is) do Maps encontrados. Abrindo candidatos até completar ${limit} lead(s) válidos.`);

    const leads: RawLead[] = [];
    for (let index = 0; index < links.length && leads.length < limit; index += 1) {
      const link = links[index];
      const candidateLabel = `${index + 1}/${links.length}`;
      const leadLabel = `${leads.length + 1}/${limit}`;
      const startedAt = Date.now();

      try {
        console.log(`[maps] candidato ${candidateLabel} → próximo lead ${leadLabel}: painel com timeout ${config.leadTimeout}ms`);
        const lead = await withTimeout(
          extractPlaceDetails(page, link, cleanCity, cleanNiche, candidateLabel, config),
          config.leadTimeout + 2500,
          `candidato ${candidateLabel} excedeu o limite de ${Math.round(config.leadTimeout / 1000)}s`,
        );
        if (lead && isLikelyRelevantLead(lead, cleanNiche, cleanCity)) {
          const preview = dedupeLeads([...leads, lead]);
          if (preview.length === leads.length) {
            addLog(logs, "warning", `Candidato ${candidateLabel} duplicado`, `${lead.name} já apareceu na lista.`);
          } else {
            leads.push(lead);
            addLog(logs, "success", `Lead ${leads.length}/${limit} salvo`, `${lead.name} • ${lead.phone ?? "sem telefone"} • ${lead.instagramUrl ? "Instagram encontrado" : "Instagram não confirmado"}`);
            console.log(`[maps] lead ${leads.length}/${limit}: salvo (${Date.now() - startedAt}ms) - ${lead.name}`);
          }
        } else {
          addLog(logs, "warning", `Candidato ${candidateLabel} ignorado`, "Baixa relevância, sem nome ou painel incompleto.");
        }
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        addLog(logs, "warning", `Candidato ${candidateLabel} pulado`, reason);
        console.warn(`[maps] candidato ${candidateLabel}: pulado:`, reason);
      }

      await page.waitForTimeout(config.delay);
    }

    const unique = dedupeLeads(leads).slice(0, limit);
    if (unique.length === 0) {
      return liveFailure(`Coleta live não encontrou resultados confiáveis para "${cleanNiche}" em "${cleanCity}".`, cleanNiche, cleanCity, limit, logs);
    }

    if (unique.length < limit) {
      addLog(logs, "warning", "Limite parcialmente preenchido", `Foram pedidos ${limit}, mas ${unique.length} lead(s) válidos foram coletados. O Maps pode ter retornado duplicados, empresas fora do nicho ou painéis incompletos.`);
    }
    addLog(logs, "success", "Coleta finalizada", `${unique.length} lead(s) únicos coletados. Use Enriquecer Dados para Instagram/site com mais calma.`);
    return { leads: unique, mode: "live", logs, message: `Coleta live concluída para ${cleanNiche} em ${cleanCity}: ${unique.length} lead(s) coletados.` };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    addLog(logs, "error", "Coleta live falhou", reason);
    return liveFailure(`Coleta live falhou para "${cleanNiche}" em "${cleanCity}": ${reason}`, cleanNiche, cleanCity, limit, logs);
  } finally {
    await browser?.close().catch(() => undefined);
  }
}

function getDepthConfig(depth: SearchDepth): DepthConfig {
  const envLead = Number(process.env.SCRAPER_LEAD_TIMEOUT_MS ?? 0);
  const envDelay = Number(process.env.SCRAPER_DELAY_MS ?? 0);
  const envScrolls = Number(process.env.SCRAPER_MAX_SCROLLS ?? 0);

  // v2.8.0 fix: o .env antigo podia deixar SCRAPER_LEAD_TIMEOUT_MS=12000.
  // Isso era pouco para o modo equilibrado/profundo e gerava vários “lead excedeu limite”.
  // Mantemos a variável, mas nunca abaixo de um piso seguro por modo.
  const safeTimeout = (fallback: number, minimum: number) => (envLead > 0 ? Math.max(envLead, minimum) : fallback);

  if (depth === "profundo") {
    return {
      leadTimeout: safeTimeout(45000, 36000),
      panelWait: 1400,
      maxScrolls: Math.max(envScrolls || 22, 22),
      readBodyTimeout: 11000,
      delay: envDelay || 1300,
      tryInstagramOnMaps: true,
      quickSelectorTimeout: 4500,
    };
  }
  if (depth === "equilibrado") {
    return {
      leadTimeout: safeTimeout(28000, 24000),
      panelWait: 900,
      maxScrolls: Math.max(envScrolls || 20, 20),
      readBodyTimeout: 7000,
      delay: envDelay || 900,
      tryInstagramOnMaps: true,
      quickSelectorTimeout: 2500,
    };
  }
  return {
    leadTimeout: safeTimeout(13000, 10000),
    panelWait: 400,
    maxScrolls: Math.max(envScrolls || 12, 12),
    readBodyTimeout: 3500,
    delay: envDelay || 650,
    tryInstagramOnMaps: true,
    quickSelectorTimeout: 1200,
  };
}

function liveFailure(message: string, niche: string, city: string, limit: number, logs: OperationLog[]): ScraperResult {
  if (allowDemoFallback) {
    addLog(logs, "warning", "Fallback demo usado", "SCRAPER_FALLBACK_TO_DEMO=true permitiu dados demonstrativos.");
    return { leads: createDemoLeads(niche, city, Math.min(limit, 10)), mode: "demo", logs, message: `${message} Fallback demo foi usado.` };
  }
  return { leads: [], mode: "live", logs, message: `${message} Nenhum lead demo foi misturado.` };
}

async function optimizePage(page: Page, depth: SearchDepth) {
  if (!blockAssets) return;
  await page.route("**/*", async (route) => {
    const type = route.request().resourceType();
    const url = route.request().url();
    if (["image", "media", "font"].includes(type)) return route.abort().catch(() => undefined);
    if (depth !== "profundo" && ["stylesheet"].includes(type)) return route.abort().catch(() => undefined);
    if (/googlevideo|doubleclick|analytics|googletagmanager|googleads|facebook|hotjar|clarity/i.test(url)) return route.abort().catch(() => undefined);
    return route.continue().catch(() => undefined);
  }).catch(() => undefined);
}

async function acceptConsentIfPresent(page: Page) {
  for (const label of ["Aceitar tudo", "I agree", "Accept all", "Concordo", "Aceito"]) {
    const button = page.getByRole("button", { name: new RegExp(label, "i") });
    if (await button.count().catch(() => 0)) {
      await button.first().click({ timeout: 1500 }).catch(() => undefined);
      await page.waitForTimeout(250);
      return;
    }
  }
}

async function collectPlaceLinks(page: Page, limit: number, config: DepthConfig): Promise<string[]> {
  const collected = new Set<string>();
  let stalledScrolls = 0;
  const minBeforeStallBreak = Math.min(limit, 60);

  for (let i = 0; i < config.maxScrolls && collected.size < limit; i += 1) {
    const before = collected.size;
    const hrefs = await page
      .locator('a[href*="/maps/place/"]')
      .evaluateAll((anchors) => anchors.map((anchor) => (anchor as HTMLAnchorElement).href).filter(Boolean))
      .catch(() => [] as string[]);

    for (const href of hrefs) collected.add(stripMapsNoise(href));

    stalledScrolls = collected.size === before ? stalledScrolls + 1 : 0;
    // Antes quebrava com 20 candidatos; para pedidos de 20 leads isso é pouco,
    // porque parte dos perfis pode ser duplicada, fora do nicho ou lenta.
    if (stalledScrolls >= 5 && collected.size >= minBeforeStallBreak) break;

    const feed = page.locator('[role="feed"]').first();
    if (await feed.count().catch(() => 0)) {
      await feed
        .evaluate((node) => {
          node.scrollBy(0, Math.max(node.scrollHeight, 3200));
          node.scrollTop = node.scrollHeight;
        })
        .catch(() => undefined);
    } else {
      await page.mouse.wheel(0, 3200).catch(() => undefined);
    }

    await page.waitForTimeout(Math.max(config.delay, 850));
  }

  return [...collected];
}

async function extractPlaceDetails(page: Page, url: string, city: string, niche: string, label: string, config: DepthConfig): Promise<RawLead | undefined> {
  const startedAt = Date.now();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: config.leadTimeout }).catch((error) => {
    throw new Error(`timeout ao abrir lead ${label}: ${error instanceof Error ? error.message : "erro desconhecido"}`);
  });
  await acceptConsentIfPresent(page);
  await page.waitForTimeout(config.panelWait);

  const name = await firstText(page, ["h1"], Math.min(config.readBodyTimeout, 5000));
  if (!name || name.length < 2 || isBadPlaceName(name)) return undefined;

  const bodyText = await safeBodyText(page, config.readBodyTimeout);
  const [website, instagramUrl, mapsWhatsApp, extractedPhone, address, category] = await Promise.all([
    extractWebsite(page, config),
    config.tryInstagramOnMaps ? extractInstagramFromMaps(page, bodyText, config) : Promise.resolve(undefined),
    extractWhatsAppFromMaps(page, bodyText, config),
    extractPhone(page, bodyText, config),
    extractAddress(page, bodyText),
    extractCategory(page, bodyText, niche),
  ]);
  const phone = mapsWhatsApp?.phone ?? extractedPhone;
  const normalized = mapsWhatsApp?.normalized ?? normalizeBrazilianPhone(phone);
  const rating = extractRating(bodyText);
  const reviewsCount = extractReviewsCount(bodyText);

  if (Date.now() - startedAt > config.leadTimeout) {
    console.warn(`[maps] lead ${label}: salvo parcial após ${Date.now() - startedAt}ms.`);
  }

  return {
    id: createId("lead"),
    name: cleanup(name),
    category,
    phone,
    normalizedPhone: normalized.normalized,
    whatsappQuality: mapsWhatsApp?.normalized.normalized ? "confirmado" : normalized.quality,
    address,
    city,
    rating,
    reviewsCount,
    website,
    instagramUrl,
    mapsUrl: page.url(),
    source: "google_maps",
    collectionStatus: "completed",
    collectionMessage: [mapsWhatsApp?.normalized.normalized ? "WhatsApp encontrado em link público do Maps." : normalized.reason, instagramUrl ? "Instagram encontrado no Maps." : "Instagram não confirmado no Maps."].join(" "),
    createdAt: new Date().toISOString(),
  };
}

async function firstText(page: Page, selectors: string[], timeout = 2500) {
  for (const selector of selectors) {
    const text = await page.locator(selector).first().innerText({ timeout }).catch(() => "");
    if (text.trim()) return text.trim();
  }
  return "";
}

async function safeBodyText(page: Page, timeout = 3500) {
  return page.locator("body").innerText({ timeout }).catch(() => "");
}

async function extractWebsite(page: Page, config: DepthConfig) {
  const selectors = [
    'a[data-item-id="authority"]',
    'a[aria-label*="Website"]',
    'a[aria-label*="site"]',
    'a[href^="http"]:has-text("Website")',
    'a[href^="http"]:has-text("Site")',
  ];
  for (const selector of selectors) {
    const href = await page.locator(selector).first().getAttribute("href", { timeout: config.quickSelectorTimeout }).catch(() => undefined);
    if (href && !/google\.|gstatic\.|ggpht\.|schema\.org/i.test(href)) return href;
  }
  return undefined;
}

async function extractInstagramFromMaps(page: Page, bodyText: string, config: DepthConfig) {
  const href = await page.locator('a[href*="instagram.com"]').first().getAttribute("href", { timeout: config.quickSelectorTimeout }).catch(() => undefined);
  if (href) return cleanupInstagramUrl(href);
  const textMatch = bodyText.match(/https?:\/\/(?:www\.)?instagram\.com\/[A-Za-z0-9._-]+\/?/i)?.[0];
  return textMatch ? cleanupInstagramUrl(textMatch) : undefined;
}


async function extractWhatsAppFromMaps(page: Page, bodyText: string, config: DepthConfig) {
  const href = await page
    .locator('a[href*="wa.me"], a[href*="api.whatsapp.com"], a[href*="whatsapp://send"]')
    .first()
    .getAttribute("href", { timeout: Math.min(config.quickSelectorTimeout, 1200) })
    .catch(() => undefined);
  const source = href || bodyText.match(/(?:https?:\/\/)?(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=)(\d{10,14})/i)?.[0];
  if (!source) return undefined;
  const decoded = decodeURIComponent(source);
  const phone = decoded.match(/wa\.me\/(\d{10,14})/i)?.[1] ?? decoded.match(/[?&]phone=(\d{10,14})/i)?.[1] ?? decoded.match(/(55\d{10,11}|\d{10,11})/)?.[1];
  const normalized = normalizeBrazilianPhone(phone);
  if (!normalized.normalized) return undefined;
  return { url: cleanupUrl(decoded), phone, normalized };
}

async function extractPhone(page: Page, bodyText: string, config: DepthConfig) {
  const timeout = Math.min(config.quickSelectorTimeout, 1800);
  const ariaPhone = await page.locator('button[data-item-id^="phone"], button[aria-label*="Telefone"], button[aria-label*="phone"], div[aria-label*="Telefone"]').first().getAttribute("aria-label", { timeout }).catch(() => "");
  const buttonPhone = await page.locator('button[data-item-id^="phone"], button[aria-label*="Telefone"], button[aria-label*="phone"]').first().innerText({ timeout }).catch(() => "");
  const candidates = extractPhones(`${ariaPhone}\n${buttonPhone}\n${bodyText}`);
  const ranked = candidates
    .map((candidate) => ({ candidate, normalized: normalizeBrazilianPhone(candidate) }))
    .filter((item) => item.normalized.quality !== "invalido")
    .sort((a, b) => scorePhoneQuality(b.normalized.quality) - scorePhoneQuality(a.normalized.quality));
  return ranked[0]?.candidate;
}

function scorePhoneQuality(quality: string) {
  if (quality === "confirmado") return 5;
  if (quality === "provavel") return 4;
  if (quality === "fixo") return 2;
  return 0;
}

async function extractAddress(page: Page, bodyText: string) {
  const fromButton = await page.locator('button[data-item-id="address"], button[aria-label*="Endereço"], button[aria-label*="Address"]').first().innerText({ timeout: 1800 }).catch(() => "");
  if (fromButton && fromButton.length > 5) return cleanup(fromButton.replace(/Endereço|Address/gi, ""));
  const line = bodyText.split("\n").find((item) => /R\.|Rua|Av\.|Avenida|Praça|Travessa|Rodovia|Alameda/i.test(item));
  return line ? cleanup(line) : undefined;
}

async function extractCategory(page: Page, bodyText: string, niche: string) {
  const category = await page.locator('button[jsaction*="category"], button[aria-label*="Categoria"]').first().innerText({ timeout: 1400 }).catch(() => "");
  if (category && category.length < 80 && !/rotas|salvar|compartilhar/i.test(category)) return cleanup(category);
  const nicheWords = niche.split(/\s+/).filter((word) => word.length > 3).join("|");
  const categoryRegex = new RegExp(`(${nicheWords}|clínica|clinica|estética|estetica|restaurante|pizzaria|pizza|barbearia|barber|academia|odontologia|dentista|beleza|oficina|imobiliária|imobiliaria|drogaria|farmácia|farmacia|churrascaria|contabilidade)`, "i");
  const candidate = bodyText.split("\n").find((line) => categoryRegex.test(line) && line.length < 80);
  return candidate ? cleanup(candidate) : niche;
}

function extractRating(text: string) {
  const match = text.match(/(\d,[0-9])\s*(?:estrelas|stars)?/i);
  return match ? Number(match[1].replace(",", ".")) : undefined;
}

function extractReviewsCount(text: string) {
  const match = text.match(/([\d\.]+)\s*(?:avaliações|comentários|reviews)/i);
  return match ? Number(match[1].replace(/\./g, "")) : undefined;
}

function dedupeLeads(leads: RawLead[]) {
  const seen = new Set<string>();
  return leads.filter((lead) => {
    const key = `${lead.name.toLowerCase().replace(/\W/g, "")}_${lead.normalizedPhone ?? lead.address ?? lead.mapsUrl ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isLikelyRelevantLead(lead: RawLead, niche: string, city: string) {
  const text = `${lead.name} ${lead.category ?? ""} ${lead.address ?? ""} ${lead.city ?? ""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const cityTokens = city.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter((word) => word.length > 3);
  const nicheTokens = niche.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter((word) => word.length > 3);
  const hasCitySignal = cityTokens.length === 0 || cityTokens.some((token) => text.includes(token));
  const hasNicheSignal = nicheTokens.length === 0 || nicheTokens.some((token) => text.includes(token));
  return hasCitySignal || hasNicheSignal;
}

function isBadPlaceName(value: string) {
  return /google maps|resultados|pesquisar|rotas|salvar|compartilhar/i.test(value.trim());
}

function stripMapsNoise(url: string) {
  return url.split("?")[0];
}

function cleanup(value: string) {
  return value.replace(/\s+/g, " ").replace(/^[·•\-\s]+/, "").trim();
}

function cleanupInstagramUrl(url: string) {
  return cleanupUrl(url).split("?")[0].replace(/\/$/, "");
}

function cleanupUrl(url: string) {
  return url.replace(/&amp;/g, "&").replace(/["'<>)]$/g, "").trim();
}

function addLog(logs: OperationLog[], status: OperationLog["status"], title: string, message: string) {
  logs.push({ id: createId("log"), time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }), title, message, status });
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    promise.then((value) => { clearTimeout(timer); resolve(value); }).catch((error) => { clearTimeout(timer); reject(error); });
  });
}
