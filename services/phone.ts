// filepath: services/phone.ts
import type { WhatsAppQuality } from "@/types/lead";

const BRAZIL_COUNTRY_CODE = "55";

export interface PhoneNormalizationResult {
  raw?: string;
  normalized?: string;
  display?: string;
  quality: WhatsAppQuality;
  reason: string;
}

export function extractPhones(text: string): string[] {
  const matches = text.match(/(?:\+?55\s*)?(?:\(?\d{2}\)?\s*)?(?:9\s*)?\d{4}[-\s]?\d{4}|0800\s?\d{3}\s?\d{4}/g) ?? [];
  return [...new Set(matches.map((item) => item.trim()))];
}

export function normalizeBrazilianPhone(raw?: string): PhoneNormalizationResult {
  if (!raw) return { quality: "ausente", reason: "Telefone ausente" };

  const onlyDigits = raw.replace(/\D/g, "");
  if (!onlyDigits) return { raw, quality: "invalido", reason: "Telefone sem dígitos" };

  if (onlyDigits.startsWith("0800") || onlyDigits.startsWith("0300") || onlyDigits.startsWith("4004")) {
    return { raw, display: raw, quality: "fixo", reason: "Número comercial/fixo; WhatsApp não confirmado" };
  }

  let local = onlyDigits;
  if (local.startsWith(BRAZIL_COUNTRY_CODE) && local.length >= 12) local = local.slice(2);

  if (local.length === 10) {
    return {
      raw,
      normalized: `${BRAZIL_COUNTRY_CODE}${local}`,
      display: formatPhone(local),
      quality: "fixo",
      reason: "Telefone comercial brasileiro. Pode ser WhatsApp Business, mas precisa confirmar.",
    };
  }

  if (local.length === 11 && local[2] === "9") {
    return {
      raw,
      normalized: `${BRAZIL_COUNTRY_CODE}${local}`,
      display: formatPhone(local),
      quality: "provavel",
      reason: "Celular brasileiro provável para WhatsApp",
    };
  }

  if (local.length === 9 && local[0] === "9") {
    return {
      raw,
      normalized: `${BRAZIL_COUNTRY_CODE}${local}`,
      display: raw,
      quality: "provavel",
      reason: "Celular sem DDD; precisa confirmar DDD antes de contato",
    };
  }

  return { raw, display: raw, quality: "invalido", reason: "Formato não reconhecido como telefone brasileiro válido" };
}

export function formatPhone(localDigits: string) {
  if (localDigits.length === 11) return `(${localDigits.slice(0, 2)}) ${localDigits.slice(2, 7)}-${localDigits.slice(7)}`;
  if (localDigits.length === 10) return `(${localDigits.slice(0, 2)}) ${localDigits.slice(2, 6)}-${localDigits.slice(6)}`;
  return localDigits;
}

export function createWhatsAppUrl(phone: string | undefined, message: string) {
  if (!phone) return "#";
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function createWhatsAppPlainUrl(phone: string | undefined) {
  if (!phone) return "";
  return `https://wa.me/${phone}`;
}

export function isUsableWhatsApp(quality: WhatsAppQuality, normalized?: string) {
  return Boolean(normalized && !["invalido", "ausente"].includes(quality));
}

export function whatsAppQualityLabel(quality: WhatsAppQuality) {
  const labels: Record<WhatsAppQuality, string> = {
    confirmado: "WhatsApp confirmado",
    provavel: "WhatsApp provável",
    fixo: "Telefone comercial",
    invalido: "Número inválido",
    ausente: "Sem telefone",
  };
  return labels[quality];
}
