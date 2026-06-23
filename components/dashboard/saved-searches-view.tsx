// filepath: components/dashboard/saved-searches-view.tsx
// ─── Buscas salvas — v2.8.0 Parte 7 ───────────────────────────────────────
// Reexecuta pesquisas manualmente e mantém os parâmetros no storage seguro.
"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { CopyPlus, Edit3, Play, Plus, Search, Trash2 } from "lucide-react";
import type { SavedSearch, SearchDepth } from "@/types/lead";
import { createId } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface SavedSearchFormLike {
  niche: string;
  state: string;
  city: string;
  limit: number;
  depth: SearchDepth;
}

export interface SavedSearchesViewProps {
  savedSearches: SavedSearch[];
  currentForm: SavedSearchFormLike;
  onCreate: (search: SavedSearch) => void;
  onRun: (search: SavedSearch) => void;
  onDuplicate: (search: SavedSearch) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
}

const depthLabel: Record<SearchDepth, string> = {
  rapido: "Rápido",
  equilibrado: "Equilibrado",
  profundo: "Profundo",
};

export function SavedSearchesView({ savedSearches, currentForm, onCreate, onRun, onDuplicate, onRemove, onRename }: SavedSearchesViewProps) {
  const [name, setName] = useState(`Busca ${currentForm.niche} ${currentForm.city}`.trim());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [filter, setFilter] = useState("");

  const filtered = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) return savedSearches;
    return savedSearches.filter((item) => [item.name, item.niche, item.city, item.state, item.depth].join(" ").toLowerCase().includes(query));
  }, [filter, savedSearches]);

  function saveCurrentSearch() {
    const cleanName = name.trim() || `${currentForm.niche} - ${currentForm.city}/${currentForm.state}`;
    onCreate({
      id: createId("saved-search"),
      name: cleanName,
      niche: currentForm.niche.trim(),
      state: currentForm.state,
      city: currentForm.city.trim(),
      limit: Number(currentForm.limit || 5),
      depth: currentForm.depth,
      createdAt: new Date().toISOString(),
    });
  }

  function startRename(search: SavedSearch) {
    setEditingId(search.id);
    setEditingName(search.name);
  }

  function commitRename() {
    if (!editingId) return;
    const cleanName = editingName.trim();
    if (cleanName) onRename(editingId, cleanName);
    setEditingId(null);
    setEditingName("");
  }

  return (
    <div className="space-y-5">
      <section className="glass-strong relative overflow-hidden rounded-[2rem] p-6">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
          <div>
            <p className="text-xs uppercase tracking-[.35em] text-indigo-400">Rotina comercial</p>
            <h2 className="mt-2 text-3xl font-black text-white">Buscas salvas</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
              Salve combinações de nicho, cidade, limite e profundidade para repetir a operação manualmente quando quiser. Nada é disparado automaticamente.
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/8 px-4 py-3 text-xs text-emerald-200/80">
            {savedSearches.length} busca(s) armazenada(s) no navegador
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <section className="glass-card rounded-[2rem] p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Salvar busca atual</h3>
              <p className="text-xs text-slate-500">Usa os filtros atuais da tela de busca.</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <label className="space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">Nome da busca</span>
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex: Barbearias em Recife" />
            </label>
            <div className="rounded-2xl border border-indigo-500/12 bg-indigo-500/5 p-4 text-sm text-slate-400">
              <p><span className="text-slate-500">Nicho:</span> <strong className="text-white">{currentForm.niche || "—"}</strong></p>
              <p className="mt-1"><span className="text-slate-500">Local:</span> <strong className="text-white">{currentForm.city || "—"}/{currentForm.state}</strong></p>
              <p className="mt-1"><span className="text-slate-500">Limite:</span> <strong className="text-white">{currentForm.limit}</strong> lead(s)</p>
              <p className="mt-1"><span className="text-slate-500">Profundidade:</span> <strong className="text-white">{depthLabel[currentForm.depth]}</strong></p>
            </div>
            <Button onClick={saveCurrentSearch} className="w-full">
              <Plus className="h-4 w-4" /> Salvar busca atual
            </Button>
          </div>
        </section>

        <section className="glass-card rounded-[2rem] p-5">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h3 className="text-xl font-bold text-white">Biblioteca de buscas</h3>
              <p className="mt-1 text-sm text-slate-500">Rode novamente, duplique, remova ou edite o nome.</p>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
              <Input value={filter} onChange={(event) => setFilter(event.target.value)} className="pl-9" placeholder="Filtrar buscas..." />
            </div>
          </div>

          <div className="mt-5 grid gap-3">
            {filtered.map((search, index) => (
              <motion.div
                key={search.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.025 }}
                whileHover={{ y: -2 }}
                className="rounded-2xl border border-indigo-500/12 bg-black/20 p-4 transition-colors hover:border-indigo-500/24 hover:bg-indigo-500/6"
              >
                <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-start">
                  <div className="min-w-0 flex-1">
                    {editingId === search.id ? (
                      <div className="flex max-w-xl gap-2">
                        <Input value={editingName} onChange={(event) => setEditingName(event.target.value)} autoFocus />
                        <Button size="sm" onClick={commitRename}>Salvar</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancelar</Button>
                      </div>
                    ) : (
                      <>
                        <p className="truncate text-lg font-bold text-white">{search.name}</p>
                        <p className="mt-1 text-sm text-slate-500">{search.niche} • {search.city}/{search.state}</p>
                      </>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full border border-indigo-500/20 bg-indigo-500/8 px-2.5 py-1 text-indigo-200">{search.limit} leads</span>
                      <span className="rounded-full border border-violet-500/20 bg-violet-500/8 px-2.5 py-1 text-violet-200">{depthLabel[search.depth]}</span>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-slate-400">{new Date(search.createdAt).toLocaleDateString("pt-BR")}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => onRun(search)}>
                      <Play className="h-3.5 w-3.5" /> Rodar novamente
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => onDuplicate(search)}>
                      <CopyPlus className="h-3.5 w-3.5" /> Duplicar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => startRename(search)}>
                      <Edit3 className="h-3.5 w-3.5" /> Nome
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => onRemove(search.id)}>
                      <Trash2 className="h-3.5 w-3.5" /> Remover
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {!filtered.length && (
            <div className="empty-state mt-5 rounded-[2rem] p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
                <Search className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-white">Nenhuma busca encontrada</h3>
              <p className="mt-2 text-sm text-slate-500">Salve a busca atual ou ajuste o filtro para encontrar uma rotina já cadastrada.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
