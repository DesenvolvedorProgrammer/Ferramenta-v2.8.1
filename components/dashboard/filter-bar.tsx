"use client";

import { Download, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export interface LeadFilters {
  search: string;
  score: string;
  linkStatus: string;
  commercialStatus: string;
}

export function FilterBar({ filters, onChange, onExport }: { filters: LeadFilters; onChange: (filters: LeadFilters) => void; onExport: () => void }) {
  return (
    <div className="glass-card rounded-2xl p-3">
      <div className="flex items-center gap-2 px-1 mb-3">
        <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-400" />
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Filtrar leads</span>
      </div>
      <div className="grid gap-2.5 lg:grid-cols-[1fr_180px_210px_200px_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-600" />
          <Input
            className="pl-10"
            value={filters.search}
            onChange={(event) => onChange({ ...filters, search: event.target.value })}
            placeholder="Buscar empresa, cidade, diagnóstico..."
          />
        </div>
        <Select value={filters.score} onChange={(event) => onChange({ ...filters, score: event.target.value })}>
          <option value="all">Todos os scores</option>
          <option value="high">80–100 Alta</option>
          <option value="medium">50–79 Média</option>
          <option value="low">0–49 Baixa</option>
        </Select>
        <Select value={filters.linkStatus} onChange={(event) => onChange({ ...filters, linkStatus: event.target.value })}>
          <option value="all">Presença digital</option>
          <option value="Sem site">Sem site</option>
          <option value="Usa Linktree">Usa Linktree</option>
          <option value="Link externo fraco">Link fraco</option>
          <option value="Site quebrado/fora do ar">Site quebrado</option>
          <option value="Site próprio">Site próprio</option>
        </Select>
        <Select value={filters.commercialStatus} onChange={(event) => onChange({ ...filters, commercialStatus: event.target.value })}>
          <option value="all">Status comercial</option>
          <option value="novo">Novo lead</option>
          <option value="qualificado">Qualificado</option>
          <option value="mensagem_enviada">Mensagem enviada</option>
          <option value="respondeu">Respondeu</option>
          <option value="reuniao_marcada">Reunião marcada</option>
          <option value="cliente_fechado">Fechado</option>
          <option value="perdido">Perdido</option>
        </Select>
        <Button variant="secondary" onClick={onExport} className="shrink-0">
          <Download className="h-3.5 w-3.5" /> CSV
        </Button>
      </div>
    </div>
  );
}
