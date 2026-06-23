// filepath: services/site-audit.ts
import type { WebsiteAudit } from "@/types/lead";

const AGGREGATORS = [/linktr\.ee/i, /bio\.site/i, /beacons\.ai/i, /taplink/i, /instabio/i, /wa\.me/i, /api\.whatsapp\.com/i, /bit\.ly/i];
const INSTAGRAM_REGEX_GLOBAL = /https?:\/\/(?:www\.)?instagram\.com\/(?!p\/|reel\/|stories\/|explore\/|accounts\/)[A-Za-z0-9._-]+\/?/gi;
const WHATSAPP_URL_REGEX_GLOBAL = /https?:\/\/wa\.me\/[^\s"'<>]+|https?:\/\/api\.whatsapp\.com\/send\/?\?[^\s"'<>]+|whatsapp:\/\/send\?phone=[^\s"'<>]+/gi;
const EMAIL_REGEX_GLOBAL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_REGEX_GLOBAL = /(?:\+?55\s*)?(?:\(?\d{2}\)?\s*)?(?:9\s*)?\d{4}[-\s]?\d{4}|0800\s?\d{3}\s?\d{4}/g;

export async function auditWebsite(rawUrl?: string): Promise<WebsiteAudit> {
  if (!rawUrl) {
    return {
      checked: false,
      hasSsl: false,
      hasWhatsAppButton: false,
      hasInstagramLink: false,
      usesLinktree: false,
      appearsBroken: false,
      isLikelyAggregator: false,
      notes: ["Nenhum site informado para auditoria."],
    };
  }

  const startedAt = Date.now();
  const url = normalizeUrl(rawUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.WEBSITE_AUDIT_TIMEOUT_MS ?? 10000));

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "user-agent": "Mozilla/5.0 H.A Studio Lead Machine; business presence audit",
        accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });

    const contentType = response.headers.get("content-type") ?? "";
    const html = contentType.includes("text/html") ? await response.text() : "";
    const finalUrl = response.url || url;
    const title = decodeHtml(html.match(/<title[^>]*>(.*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim());
    const discoveries = discoverPublicContactLinks(html, finalUrl);
    const notes: string[] = [];

    if (!response.ok) notes.push(`Resposta HTTP ${response.status}.`);
    if (!title) notes.push("Título da página não identificado.");
    if (!discoveries.whatsappUrls.length && !discoveries.phones.length) notes.push("Botão/link de WhatsApp não encontrado no HTML inicial.");
    if (!discoveries.instagramUrls.length) notes.push("Instagram não encontrado no HTML inicial.");
    if (discoveries.instagramUrls.length) notes.push(`Instagram encontrado no site: ${discoveries.instagramUrls[0]}.`);
    if (discoveries.whatsappUrls.length) notes.push("Link de WhatsApp encontrado no site oficial.");
    if (discoveries.emails.length) notes.push(`E-mail público encontrado: ${discoveries.emails[0]}.`);

    const usesLinktree = AGGREGATORS.some((regex) => regex.test(finalUrl));
    const isLikelyAggregator = AGGREGATORS.some((regex) => regex.test(finalUrl)) || AGGREGATORS.some((regex) => regex.test(html.slice(0, 9000)));

    return {
      checked: true,
      url,
      finalUrl,
      statusCode: response.status,
      hasSsl: finalUrl.startsWith("https://"),
      hasWhatsAppButton: discoveries.whatsappUrls.length > 0 || discoveries.phones.length > 0,
      hasInstagramLink: discoveries.instagramUrls.length > 0,
      usesLinktree,
      appearsBroken: !response.ok || /not found|página não encontrada|site em manutenção|erro 404/i.test(html),
      isLikelyAggregator,
      title,
      loadTimeMs: Date.now() - startedAt,
      discoveredInstagramUrls: discoveries.instagramUrls,
      discoveredWhatsAppUrls: discoveries.whatsappUrls,
      discoveredPhones: discoveries.phones,
      discoveredEmails: discoveries.emails,
      notes,
    };
  } catch (error) {
    return {
      checked: true,
      url,
      hasSsl: url.startsWith("https://"),
      hasWhatsAppButton: false,
      hasInstagramLink: false,
      usesLinktree: AGGREGATORS.some((regex) => regex.test(url)),
      appearsBroken: true,
      isLikelyAggregator: AGGREGATORS.some((regex) => regex.test(url)),
      loadTimeMs: Date.now() - startedAt,
      notes: [`Falha na auditoria do site: ${error instanceof Error ? error.message : "erro desconhecido"}`],
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function findInstagramFromWebsite(rawUrl?: string): Promise<string | undefined> {
  if (!rawUrl) return undefined;
  const url = normalizeUrl(rawUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.WEBSITE_AUDIT_TIMEOUT_MS ?? 10000));

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "Mozilla/5.0 H.A Studio Lead Machine" },
      redirect: "follow",
    });
    const html = await response.text();
    return discoverPublicContactLinks(html, response.url || url).instagramUrls[0];
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
}

export function discoverPublicContactLinks(html: string, baseUrl?: string) {
  const absoluteHtml = baseUrl ? absolutizeLinks(html, baseUrl) : html;
  return {
    instagramUrls: uniqueMatches(absoluteHtml.match(INSTAGRAM_REGEX_GLOBAL)).map(cleanupInstagramUrl),
    whatsappUrls: uniqueMatches(absoluteHtml.match(WHATSAPP_URL_REGEX_GLOBAL)).map(cleanupUrl),
    phones: uniqueMatches(absoluteHtml.match(PHONE_REGEX_GLOBAL)),
    emails: uniqueMatches(absoluteHtml.match(EMAIL_REGEX_GLOBAL)).map((email) => email.toLowerCase()),
  };
}

export function normalizeUrl(url: string) {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function uniqueMatches(matches: RegExpMatchArray | string[] | null) {
  return [...new Set((matches ?? []).map((item) => item.trim()).filter(Boolean))];
}

function cleanupInstagramUrl(url: string) {
  return cleanupUrl(url).split("?")[0].replace(/\/$/, "");
}

function cleanupUrl(url: string) {
  return decodeHtml(url).replace(/&amp;/g, "&").replace(/["'<>)]$/g, "").trim();
}

function decodeHtml(value?: string) {
  return (value ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function absolutizeLinks(html: string, baseUrl: string) {
  try {
    const base = new URL(baseUrl);
    return html.replace(/href=["'](\/[^"']+)["']/gi, (_full, path: string) => `href="${base.origin}${path}"`);
  } catch {
    return html;
  }
}
