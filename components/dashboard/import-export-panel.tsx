// filepath: components/dashboard/import-export-panel.tsx
// ─── Backup e Exportação — v2.8.0 Parte 8 ────────────────────────────────
// Painel manual e seguro: nada é limpo automaticamente, importação é defensiva.
"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Database,
  Download,
  FileJson,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import type { ImportBackupResult } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface ImportExportPanelProps {
  counts: {
    leads: number;
    history: number;
    campaigns: number;
    sales: number;
    sites: number;
    followups: number;
    interactions: number;
    proposals: number;
    savedSearches: number;
    notes: number;
  };
  onExportBackup: () => string;
  onImportBackup: (json: string) => ImportBackupResult;
  onExportLeadsCsv: () => string;
  onClearLeads: () => void;
  onClearCrm: () => void;
  onClearAll: () => void;
}

export function ImportExportPanel({
  counts,
  onExportBackup,
  onImportBackup,
  onExportLeadsCsv,
  onClearLeads,
  onClearCrm,
  onClearAll,
}: ImportExportPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | undefined>();
  const [dangerPhrase, setDangerPhrase] = useState("");

  function downloadText(filename: string, text: string, mime: string) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportBackupFile() {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadText(
      `ha-studio-lead-machine-backup-${stamp}.json`,
      onExportBackup(),
      "application/json;charset=utf-8",
    );
    setMessage("Backup JSON completo exportado com segurança.");
  }

  function exportCsvFile() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadText(
      `ha-studio-leads-${stamp}.csv`,
      onExportLeadsCsv(),
      "text/csv;charset=utf-8",
    );
    setMessage("CSV de leads exportado.");
  }

  async function importSelectedFile(file?: File) {
    if (!file) return;

    try {
      const text = await file.text();
      const result = onImportBackup(text);
      setMessage(
        result.success
          ? result.message
          : `${result.message}${result.errors.length ? ` (${result.errors.join(", ")})` : ""}`,
      );
    } catch {
      setMessage("Não foi possível ler o arquivo de backup selecionado.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function clearLeadsSafely() {
    if (
      !window.confirm(
        "Limpar somente os leads atuais? Histórico, sites, vendas e CRM serão preservados.",
      )
    )
      return;
    onClearLeads();
    setMessage(
      "Leads limpos manualmente. Os demais módulos foram preservados.",
    );
  }

  function clearCrmSafely() {
    if (
      !window.confirm(
        "Limpar somente CRM/follow-ups/interações/propostas? Os leads serão preservados.",
      )
    )
      return;
    onClearCrm();
    setMessage(
      "CRM, follow-ups, interações e propostas foram limpos manualmente.",
    );
  }

  function clearAllSafely() {
    if (
      !window.confirm(
        "Atenção: isso limpa todos os dados locais do app nesta máquina. Você já exportou um backup?",
      )
    )
      return;
    if (dangerPhrase.trim().toUpperCase() !== "LIMPAR TUDO") {
      setMessage(
        "Para limpar tudo, digite LIMPAR TUDO no campo de confirmação.",
      );
      return;
    }
    onClearAll();
    setDangerPhrase("");
    setMessage(
      "Todos os dados locais foram limpos manualmente após confirmação dupla.",
    );
  }

  const stats = [
    ["Leads", counts.leads],
    ["Histórico", counts.history],
    ["Campanhas", counts.campaigns],
    ["Vendas", counts.sales],
    ["Sites", counts.sites],
    ["Follow-ups", counts.followups],
    ["Interações", counts.interactions],
    ["Propostas", counts.proposals],
    ["Buscas salvas", counts.savedSearches],
    ["Anotações", counts.notes],
  ] as const;

  return (
    <div className="space-y-5">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong relative overflow-hidden rounded-[2rem] p-6"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <p className="text-xs uppercase tracking-[.35em] text-emerald-300/70">
          Backup e segurança
        </p>
        <h2 className="mt-3 text-4xl font-black tracking-tight text-white md:text-5xl">
          Controle manual dos dados do SaaS.
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-400">
          Exporte tudo antes de grandes alterações, importe backups JSON e limpe
          dados somente com confirmação. Nada é apagado automaticamente.
        </p>
      </motion.section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(([label, value], index) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.035 }}
            className="glass-card rounded-3xl p-4"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-600">
              {label}
            </p>
            <p className="mt-2 text-3xl font-black text-white">{value}</p>
          </motion.div>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        <section className="glass-card rounded-[2rem] p-5">
          <div className="flex items-center gap-3">
            <Database className="h-5 w-5 text-indigo-300" />
            <div>
              <h3 className="text-xl font-black text-white">
                Exportar e importar
              </h3>
              <p className="text-sm text-slate-500">
                Use backup JSON completo para preservar toda a operação.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <Button onClick={exportBackupFile}>
              <FileJson className="h-4 w-4" /> Exportar backup JSON
            </Button>
            <Button variant="secondary" onClick={exportCsvFile}>
              <Download className="h-4 w-4" /> Exportar leads CSV
            </Button>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" /> Importar backup
            </Button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) =>
              void importSelectedFile(event.target.files?.[0])
            }
          />

          {message && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-2xl border border-indigo-500/20 bg-indigo-500/8 p-4 text-sm text-slate-300"
            >
              {message}
            </motion.div>
          )}
        </section>

        <section className="glass-card rounded-[2rem] p-5">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-300" />
            <div>
              <h3 className="text-xl font-black text-white">Limpeza manual</h3>
              <p className="text-sm text-slate-500">
                Ações destrutivas exigem confirmação.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3">
            <Button variant="danger" onClick={clearLeadsSafely}>
              <Trash2 className="h-4 w-4" /> Limpar somente leads
            </Button>
            <Button variant="danger" onClick={clearCrmSafely}>
              <RotateCcw className="h-4 w-4" /> Limpar somente CRM/follow-ups
            </Button>
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/8 p-3">
              <p className="mb-2 text-xs leading-5 text-rose-100/80">
                Para limpar tudo, confirme no alerta e digite{" "}
                <strong>LIMPAR TUDO</strong>.
              </p>
              <Input
                value={dangerPhrase}
                onChange={(event) => setDangerPhrase(event.target.value)}
                placeholder="Digite LIMPAR TUDO"
              />
              <Button
                variant="danger"
                className="mt-3 w-full"
                onClick={clearAllSafely}
              >
                <Trash2 className="h-4 w-4" /> Limpar tudo com confirmação dupla
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
