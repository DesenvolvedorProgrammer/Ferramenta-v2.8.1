// filepath: components/dashboard/report-card.tsx
import { FileText, Lightbulb } from "lucide-react";
import type { SearchSummary } from "@/types/lead";
import { formatDateTime } from "@/lib/utils";

export function ReportCard({ summary }: { summary?: SearchSummary }) {
  if (!summary) return null;

  return (
    <section className="glass-card rounded-[2rem] p-5 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-400">
            <FileText className="h-4 w-4" /> Relatório da busca
          </div>
          <h3 className="mt-3 text-2xl font-bold text-white">Resumo da prospecção</h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
            Foram encontrados <strong className="text-white">{summary.total}</strong> negócios em <strong className="text-white">{summary.city}</strong> para o nicho <strong className="text-white">{summary.query}</strong>. {summary.withoutSite} apresentam sinais de presença digital fraca, {summary.withValidWhatsApp} têm WhatsApp provável e {summary.highOpportunity} são oportunidades de alta prioridade.
          </p>
        </div>
        <div className="rounded-2xl border border-purpleTech/20 bg-purpleTech/10 p-4 text-sm text-purple-100">
          <div className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4" /> Oferta recomendada</div>
          <p className="mt-2 text-slate-300">{summary.recommendedOffer}</p>
          <p className="mt-3 text-xs text-slate-500">Gerado em {formatDateTime(summary.generatedAt)}</p>
        </div>
      </div>
    </section>
  );
}
