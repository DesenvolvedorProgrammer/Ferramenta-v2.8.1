"use client";

import { motion } from "motion/react";
import { Gauge, Search, ShieldCheck, Sparkles, Zap } from "lucide-react";
import type { SearchDepth } from "@/types/lead";
import { BRAZIL_STATES, getCitiesForState, getStateName, NICHE_SUGGESTIONS } from "@/lib/brazil-locations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export interface SearchFormState {
  niche: string;
  state: string;
  city: string;
  limit: number;
  depth: SearchDepth;
}

const depthOptions: Array<{ value: SearchDepth; label: string; text: string; icon: typeof Zap; color: string }> = [
  { value: "rapido", label: "Rápido", text: "Coleta primeiro, sem IA. Ideal para 10–20 leads.", icon: Zap, color: "emerald" },
  { value: "equilibrado", label: "Equilibrado", text: "Instagram no Maps e mais dados por lead.", icon: Gauge, color: "amber" },
  { value: "profundo", label: "Profundo", text: "Até 40–50s por lead, mais preciso.", icon: ShieldCheck, color: "violet" },
];

const colorMap = {
  emerald: {
    active: "border-emerald-500/40 bg-emerald-500/10 text-white",
    icon: "text-emerald-400",
    dot: "bg-emerald-400",
    text: "text-emerald-300/60",
  },
  amber: {
    active: "border-amber-500/40 bg-amber-500/10 text-white",
    icon: "text-amber-400",
    dot: "bg-amber-400",
    text: "text-amber-300/60",
  },
  violet: {
    active: "border-violet-500/40 bg-violet-500/10 text-white",
    icon: "text-violet-400",
    dot: "bg-violet-400",
    text: "text-violet-300/60",
  },
};

export function SearchPanel({ form, isLoading, hasLeads, onChange, onSearch, onAnalyze }: {
  form: SearchFormState;
  isLoading: boolean;
  hasLeads: boolean;
  onChange: (form: SearchFormState) => void;
  onSearch: () => void;
  onAnalyze: () => void;
}) {
  const filteredCities = getCitiesForState(form.state, form.city).slice(0, 80);
  const stateName = getStateName(form.state);

  return (
    <section className="glass-strong relative overflow-hidden rounded-3xl p-6 md:p-7">
      {/* Decorative glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent" />

      {/* Header */}
      <div className="relative mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-500/20 border border-indigo-500/30">
              <Search className="h-3.5 w-3.5 text-indigo-400" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest text-indigo-400">Busca inteligente</span>
          </div>
          <h2 className="text-2xl font-black text-white md:text-3xl">
            Encontrar <span className="text-gradient">empresas locais</span>
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Coleta em camadas: busca rápida primeiro, enriquecimento e IA depois, com controle total para não travar seu setup.
          </p>
        </div>
        <div className="shrink-0 rounded-xl border border-indigo-500/15 bg-indigo-500/6 px-3.5 py-2 text-[11px] text-slate-500 whitespace-nowrap">
          Maps seguro · Sem login · Sem bypass
        </div>
      </div>

      {/* Form grid */}
      <div className="relative grid gap-3.5 xl:grid-cols-[1fr_140px_1fr_140px_auto_auto]">
        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">Nicho</span>
          <Input
            list="niche-suggestions"
            value={form.niche}
            onChange={(e) => onChange({ ...form, niche: e.target.value })}
            placeholder="Barbearia, Clínica, Pizzaria..."
          />
          <datalist id="niche-suggestions">{NICHE_SUGGESTIONS.map((item) => <option key={item} value={item} />)}</datalist>
        </label>
        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">Estado</span>
          <Select value={form.state} onChange={(e) => onChange({ ...form, state: e.target.value, city: "" })}>
            {BRAZIL_STATES.map((s) => <option key={s.uf} value={s.uf}>{s.uf}</option>)}
          </Select>
        </label>
        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">Cidade em {stateName}</span>
          <Input
            list="city-suggestions"
            value={form.city}
            onChange={(e) => onChange({ ...form, city: e.target.value })}
            placeholder="Digite para filtrar..."
          />
          <datalist id="city-suggestions">{filteredCities.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label className="space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">Quantidade</span>
          <Select value={String(form.limit)} onChange={(e) => onChange({ ...form, limit: Number(e.target.value) })}>
            {[3, 5, 10, 20, 30, 50].map((v) => <option key={v} value={v}>{v} leads</option>)}
          </Select>
        </label>
        <div className="flex items-end">
          <Button disabled={isLoading} onClick={onSearch} className="w-full xl:w-auto">
            <Search className="h-4 w-4" />
            {isLoading ? "Buscando..." : "Buscar"}
          </Button>
        </div>
        <div className="flex items-end">
          <Button disabled={isLoading || !hasLeads} variant="secondary" onClick={onAnalyze} className="w-full xl:w-auto">
            <Sparkles className="h-4 w-4" /> Análise
          </Button>
        </div>
      </div>

      {/* Depth selector */}
      <div className="relative mt-5 grid gap-3 md:grid-cols-3">
        {depthOptions.map((option) => {
          const Icon = option.icon;
          const active = form.depth === option.value;
          const colors = colorMap[option.color as keyof typeof colorMap];
          return (
            <motion.button
              key={option.value}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onChange({ ...form, depth: option.value })}
              className={
                active
                  ? `rounded-2xl border px-4 py-4 text-left transition-all ${colors.active}`
                  : "rounded-2xl border border-indigo-500/10 bg-indigo-500/4 px-4 py-4 text-left text-slate-500 transition-all hover:border-indigo-500/20 hover:bg-indigo-500/8 hover:text-slate-300"
              }
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 ${active ? colors.icon : ""}`} />
                <span className="text-sm font-bold">{option.label}</span>
                {active && <div className={`ml-auto h-2 w-2 rounded-full ${colors.dot} shadow-sm`} />}
              </div>
              <p className={`mt-2 text-xs leading-5 ${active ? colors.text : "text-slate-600"}`}>{option.text}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Niche chips */}
      <div className="relative mt-5 flex flex-wrap gap-1.5">
        {NICHE_SUGGESTIONS.slice(0, 26).map((niche) => (
          <button
            key={niche}
            type="button"
            onClick={() => onChange({ ...form, niche })}
            className={`rounded-lg border px-2.5 py-1 text-xs transition-all duration-150 ${
              form.niche === niche
                ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-300"
                : "border-indigo-500/10 bg-indigo-500/4 text-slate-500 hover:border-indigo-500/25 hover:bg-indigo-500/10 hover:text-slate-300"
            }`}
          >
            {niche}
          </button>
        ))}
      </div>
    </section>
  );
}
