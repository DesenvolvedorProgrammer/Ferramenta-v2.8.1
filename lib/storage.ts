// filepath: lib/storage.ts
// ─── Storage seguro — H.A Studio Lead Machine v2.8.1 ───────────────────────
// Camada defensiva para localStorage. Mantém compatibilidade com as chaves
// antigas v2.7 e adiciona buckets v2.8 para futuras funções sem apagar nada.

import type {
  Campaign,
  EnrichedLead,
  FollowUpTask,
  LeadInteraction,
  OfferSettings,
  ProposalDraft,
  SalesEntry,
  SavedSearch,
  SearchHistoryItem,
  SiteProject,
  WorkspaceNote,
} from "@/types/lead";

export const LEGACY_STORAGE_KEYS = {
  leads: "ha_lead_machine_v2_7_leads",
  history: "ha_lead_machine_v2_7_history",
  campaigns: "ha_lead_machine_v2_7_campaigns",
  settings: "ha_lead_machine_v2_7_settings",
  sales: "ha_lead_machine_v2_7_sales",
  sites: "ha_lead_machine_v2_7_sites",
} as const;

export const V28_STORAGE_KEYS = {
  interactions: "ha_lead_machine_v2_8_interactions",
  followups: "ha_lead_machine_v2_8_followups",
  savedSearches: "ha_lead_machine_v2_8_saved_searches",
  proposals: "ha_lead_machine_v2_8_proposals",
  notes: "ha_lead_machine_v2_8_notes",
} as const;

export const STORAGE_KEYS = {
  ...LEGACY_STORAGE_KEYS,
  ...V28_STORAGE_KEYS,
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export interface StorageSnapshot {
  version: "2.8.1";
  exportedAt: string;
  leads: EnrichedLead[];
  history: SearchHistoryItem[];
  campaigns: Campaign[];
  settings: OfferSettings | null;
  sales: SalesEntry[];
  sites: SiteProject[];
  interactions: LeadInteraction[];
  followups: FollowUpTask[];
  savedSearches: SavedSearch[];
  proposals: ProposalDraft[];
  notes: WorkspaceNote[];
}

export interface ImportBackupResult {
  success: boolean;
  message: string;
  importedKeys: string[];
  errors: string[];
}

function canUseLocalStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isArrayValue<T>(value: unknown): value is T[] {
  return Array.isArray(value);
}

export function readStorage<T>(key: StorageKey | string, fallback: T): T {
  if (!canUseLocalStorage()) return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as unknown;
    return parsed as T;
  } catch {
    // JSON corrompido, storage bloqueado ou ambiente sem acesso não podem quebrar o app.
    return fallback;
  }
}

export function writeStorage<T>(key: StorageKey | string, value: T): boolean {
  if (!canUseLocalStorage()) return false;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Quota excedida ou localStorage indisponível: mantém o app funcionando.
    return false;
  }
}

function readArrayStorage<T>(key: StorageKey): T[] {
  const value = readStorage<unknown>(key, []);
  return Array.isArray(value) ? (value as T[]) : [];
}

function readObjectStorage<T>(key: StorageKey): T | null {
  const value = readStorage<unknown>(key, null);
  return isObjectRecord(value) ? (value as T) : null;
}

export function migrateStorage(): StorageSnapshot {
  // Migração conservadora: lê chaves antigas e novas, mas não remove nem sobrescreve
  // nada automaticamente. A escrita continua controlada por writeStorage/importBackup.
  try {
    return {
      version: "2.8.1",
      exportedAt: new Date().toISOString(),
      leads: readArrayStorage<EnrichedLead>(LEGACY_STORAGE_KEYS.leads),
      history: readArrayStorage<SearchHistoryItem>(LEGACY_STORAGE_KEYS.history),
      campaigns: readArrayStorage<Campaign>(LEGACY_STORAGE_KEYS.campaigns),
      settings: readObjectStorage<OfferSettings>(LEGACY_STORAGE_KEYS.settings),
      sales: readArrayStorage<SalesEntry>(LEGACY_STORAGE_KEYS.sales),
      sites: readArrayStorage<SiteProject>(LEGACY_STORAGE_KEYS.sites),
      interactions: readArrayStorage<LeadInteraction>(V28_STORAGE_KEYS.interactions),
      followups: readArrayStorage<FollowUpTask>(V28_STORAGE_KEYS.followups),
      savedSearches: readArrayStorage<SavedSearch>(V28_STORAGE_KEYS.savedSearches),
      proposals: readArrayStorage<ProposalDraft>(V28_STORAGE_KEYS.proposals),
      notes: readArrayStorage<WorkspaceNote>(V28_STORAGE_KEYS.notes),
    };
  } catch {
    return {
      version: "2.8.1",
      exportedAt: new Date().toISOString(),
      leads: [],
      history: [],
      campaigns: [],
      settings: null,
      sales: [],
      sites: [],
      interactions: [],
      followups: [],
      savedSearches: [],
      proposals: [],
      notes: [],
    };
  }
}

export function exportBackup(): string {
  try {
    return JSON.stringify(migrateStorage(), null, 2);
  } catch {
    return JSON.stringify({ version: "2.8.1", exportedAt: new Date().toISOString(), error: "backup_failed" }, null, 2);
  }
}

export function importBackup(input: string | Partial<StorageSnapshot>): ImportBackupResult {
  const importedKeys: string[] = [];
  const errors: string[] = [];

  try {
    const payload = typeof input === "string" ? JSON.parse(input) as unknown : input;
    if (!isObjectRecord(payload)) {
      return { success: false, message: "Backup inválido: conteúdo não é um objeto JSON.", importedKeys, errors: ["invalid_payload"] };
    }

    const importArray = <T>(field: keyof StorageSnapshot, key: StorageKey) => {
      const value = payload[field as string];
      if (value === undefined) return;
      if (!isArrayValue<T>(value)) {
        errors.push(`${String(field)}_invalid_array`);
        return;
      }
      if (writeStorage(key, value)) importedKeys.push(key);
      else errors.push(`${String(field)}_write_failed`);
    };

    importArray<EnrichedLead>("leads", LEGACY_STORAGE_KEYS.leads);
    importArray<SearchHistoryItem>("history", LEGACY_STORAGE_KEYS.history);
    importArray<Campaign>("campaigns", LEGACY_STORAGE_KEYS.campaigns);
    importArray<SalesEntry>("sales", LEGACY_STORAGE_KEYS.sales);
    importArray<SiteProject>("sites", LEGACY_STORAGE_KEYS.sites);
    importArray<LeadInteraction>("interactions", V28_STORAGE_KEYS.interactions);
    importArray<FollowUpTask>("followups", V28_STORAGE_KEYS.followups);
    importArray<SavedSearch>("savedSearches", V28_STORAGE_KEYS.savedSearches);
    importArray<ProposalDraft>("proposals", V28_STORAGE_KEYS.proposals);
    importArray<WorkspaceNote>("notes", V28_STORAGE_KEYS.notes);

    const settings = payload.settings;
    if (settings !== undefined) {
      if (settings === null || isObjectRecord(settings)) {
        if (writeStorage(LEGACY_STORAGE_KEYS.settings, settings)) importedKeys.push(LEGACY_STORAGE_KEYS.settings);
        else errors.push("settings_write_failed");
      } else {
        errors.push("settings_invalid_object");
      }
    }

    return {
      success: errors.length === 0,
      message: errors.length === 0 ? "Backup importado com segurança." : "Backup importado parcialmente. Alguns campos foram ignorados.",
      importedKeys,
      errors,
    };
  } catch {
    return { success: false, message: "Backup inválido ou JSON corrompido.", importedKeys, errors: ["parse_failed"] };
  }
}
