"use client";

import { motion } from "motion/react";
import { Bot, ExternalLink, MessageCircle, MoreHorizontal, PhoneOff } from "lucide-react";
import type { CommercialStatus, EnrichedLead } from "@/types/lead";
import { COMMERCIAL_STATUS_LABELS } from "@/lib/constants";
import { createWhatsAppUrl, isUsableWhatsApp, whatsAppQualityLabel } from "@/services/phone";
import { Button } from "@/components/ui/button";
import { ScoreBadge } from "@/components/dashboard/urgency-badge";
import { EnrichmentBadge } from "@/components/dashboard/enrichment-badge";
import { getLeadEnrichmentState } from "@/lib/enrichment-status";
import { cn } from "@/lib/utils";

export function LeadTable({ leads, onSelect, onStatusChange }: {
  leads: EnrichedLead[];
  onSelect: (lead: EnrichedLead) => void;
  onStatusChange: (leadId: string, status: CommercialStatus) => void;
}) {
  if (!leads.length) {
    return (
      <div className="empty-state rounded-3xl p-12 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/8 text-indigo-400">
          <MoreHorizontal className="h-6 w-6" />
        </div>
        <h3 className="mt-5 text-xl font-bold text-white">Nenhum lead para exibir ainda</h3>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">Pesquise um nicho e cidade para encontrar oportunidades comerciais.</p>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden rounded-3xl">
      <div className="table-scrollbar overflow-x-auto">
        <table className="min-w-[1300px] w-full text-left text-sm">
          <thead className="border-b border-indigo-500/10 bg-indigo-500/4">
            <tr>
              {["Empresa", "Score", "IA", "Enriq.", "Diagnóstico", "Contato", "Status", "Próxima ação", ""].map((col) => (
                <th key={col} className={cn(
                  "px-5 py-3.5 text-[11px] font-semibold uppercase tracking-widest text-slate-600",
                  col === "" && "text-right"
                )}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-indigo-500/6">
            {leads.map((lead, index) => {
              const canWhatsApp = isUsableWhatsApp(lead.whatsappQuality, lead.normalizedPhone);
              return (
                <motion.tr
                  key={lead.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.018, 0.28), type: "spring", stiffness: 170, damping: 21 }}
                  className="lead-row group align-top transition-colors"
                >
                  <td className="px-5 py-4">
                    <button onClick={() => onSelect(lead)} className="text-left group/name">
                      <span className="block max-w-56 font-semibold text-slate-100 group-hover/name:text-indigo-300 transition-colors">
                        {lead.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-600">{lead.category ?? "Não identificado"}</span>
                      <span className="mt-2 inline-flex rounded-lg border border-indigo-500/12 bg-indigo-500/6 px-2 py-0.5 text-[11px] text-slate-500">
                        {lead.analysis.status_link}
                      </span>
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <ScoreBadge score={lead.analysis.score_oportunidade} />
                  </td>
                  <td className="px-5 py-4">
                    <AiStatus lead={lead} />
                  </td>
                  <td className="px-5 py-4">
                    <EnrichmentBadge state={getLeadEnrichmentState(lead)} compact />
                  </td>
                  <td className="max-w-xs px-5 py-4 text-xs text-slate-400 leading-relaxed">{lead.analysis.motivo_score}</td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-200 text-xs">{lead.phone ?? "Sem telefone"}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{whatsAppQualityLabel(lead.whatsappQuality)}</p>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      value={lead.commercialStatus}
                      onChange={(event) => onStatusChange(lead.id, event.target.value as CommercialStatus)}
                      className="rounded-lg border border-indigo-500/15 bg-slate-900/60 px-2.5 py-1.5 text-xs text-slate-300 outline-none focus:border-indigo-500/40 focus:ring-1 focus:ring-indigo-500/20 transition-all cursor-pointer"
                    >
                      {Object.entries(COMMERCIAL_STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="max-w-44 px-5 py-4 text-xs text-slate-500 leading-relaxed">
                    {lead.nextAction.replace(/_/g, " ")}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => onSelect(lead)}>Ver</Button>
                      {canWhatsApp ? (
                        <Button size="sm" asChild>
                          <a href={createWhatsAppUrl(lead.normalizedPhone, lead.analysis.script_abordagem)} target="_blank" rel="noreferrer">
                            <MessageCircle className="h-3.5 w-3.5" /> WA
                          </a>
                        </Button>
                      ) : (
                        <Button size="sm" variant="ghost" disabled>
                          <PhoneOff className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {lead.mapsUrl && (
                        <Button size="icon" variant="ghost" asChild>
                          <a href={lead.mapsUrl} target="_blank" rel="noreferrer" aria-label="Abrir no Maps">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AiStatus({ lead }: { lead: EnrichedLead }) {
  const isAi = lead.tags.includes("IA Local") || lead.analysis.confianca === "alta";
  const isFallback = lead.tags.includes("Análise padrão") || lead.tags.includes("Análise padrão rápida");
  const label = isAi ? "IA Local" : isFallback ? "Padrão" : "Aguardando";

  if (isAi) {
    return (
      <span className="badge-high inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium">
        <Bot className="h-3 w-3" /> {label}
      </span>
    );
  }
  return (
    <span className="badge-low inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium">
      <Bot className="h-3 w-3" /> {label}
    </span>
  );
}
