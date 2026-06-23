// filepath: components/dashboard/notes-view.tsx
// ─── Anotações Comerciais — v2.8.1 ────────────────────────────────────────
// Área manual para anotações gerais, clientes e informações coletadas em leads.
"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileText,
  NotebookPen,
  Plus,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";
import type {
  WorkspaceNote,
  WorkspaceNoteKind,
  WorkspaceNoteStatus,
} from "@/types/lead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createId } from "@/lib/utils";

const noteKinds: { value: WorkspaceNoteKind; label: string; helper: string }[] = [
  {
    value: "general",
    label: "Anotações gerais",
    helper: "Ideias, tarefas internas, referências e organização por nicho.",
  },
  {
    value: "client",
    label: "Clientes",
    helper: "Pedidos do cliente, briefing, prazo, valor e ajustes do site.",
  },
  {
    value: "lead",
    label: "Leads",
    helper: "Informações manuais coletadas em conversas e pesquisas de leads.",
  },
];

const niches = [
  "Todos",
  "Pessoal",
  "Barbearia",
  "Clínica",
  "Restaurante",
  "Pizzaria",
  "Dentista",
  "Contabilidade",
  "Advocacia",
  "Oficina",
  "Estética",
  "Mercado/Açougue",
  "Academia",
  "Arquitetura",
  "Churrascaria",
  "Farmácia",
  "Hamburgueria",
  "Imobiliária",
  "Loja de móveis",
  "Manicure",
  "Ótica",
  "Outro",
];

const statuses: { value: WorkspaceNoteStatus; label: string }[] = [
  { value: "pendente", label: "Pendente" },
  { value: "em_desenvolvimento", label: "Em desenvolvimento" },
  { value: "aguardando", label: "Aguardando" },
  { value: "aguardando_cliente", label: "Aguardando cliente" },
  { value: "ajustes_solicitados", label: "Ajustes solicitados" },
  { value: "entrar_em_contato", label: "Entrar em contato" },
  { value: "contato_feito", label: "Contato feito" },
  { value: "interessado", label: "Interessado" },
  { value: "nao_interessado", label: "Não interessado" },
  { value: "aprovado", label: "Aprovado" },
  { value: "concluido", label: "Concluído" },
  { value: "entregue", label: "Entregue" },
  { value: "fechado", label: "Fechado" },
  { value: "pausado", label: "Pausado" },
  { value: "cancelado", label: "Cancelado" },
];

const statusLabel = Object.fromEntries(statuses.map((item) => [item.value, item.label])) as Record<WorkspaceNoteStatus, string>;

const emptyForm = {
  name: "",
  note: "",
  niche: "Pessoal",
  status: "pendente" as WorkspaceNoteStatus,
  date: new Date().toISOString().slice(0, 10),
  clientName: "",
  projectName: "",
  contact: "",
  clientRequest: "",
  references: "",
  deadline: "",
  value: "",
  leadName: "",
  city: "",
  phone: "",
  opportunity: "",
  nextStep: "",
};

export function NotesView({
  notes,
  onChange,
}: {
  notes: WorkspaceNote[];
  onChange: (notes: WorkspaceNote[]) => void;
}) {
  const [activeKind, setActiveKind] = useState<WorkspaceNoteKind>("general");
  const [nicheFilter, setNicheFilter] = useState("Todos");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string>();

  const visibleNotes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return notes
      .filter((note) => note.kind === activeKind)
      .filter((note) => nicheFilter === "Todos" || note.niche === nicheFilter)
      .filter((note) => statusFilter === "todos" || note.status === statusFilter)
      .filter((note) => {
        if (!normalizedQuery) return true;
        return [
          note.name,
          note.note,
          note.niche,
          note.clientName,
          note.projectName,
          note.clientRequest,
          note.leadName,
          note.city,
          note.opportunity,
          note.nextStep,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      })
      .sort((a, b) => {
        const aDone = ["concluido", "entregue", "fechado", "cancelado"].includes(a.status);
        const bDone = ["concluido", "entregue", "fechado", "cancelado"].includes(b.status);
        return Number(aDone) - Number(bDone) || new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
      });
  }, [notes, activeKind, nicheFilter, statusFilter, query]);

  const kindCounts = useMemo(() => {
    return noteKinds.reduce(
      (acc, kind) => ({ ...acc, [kind.value]: notes.filter((note) => note.kind === kind.value).length }),
      {} as Record<WorkspaceNoteKind, number>,
    );
  }, [notes]);

  function resetForm(nextKind = activeKind) {
    setEditingId(undefined);
    setForm({ ...emptyForm, niche: nextKind === "general" ? "Pessoal" : "Pizzaria" });
  }

  function saveNote() {
    const cleanName = form.name.trim();
    const cleanNote = form.note.trim();
    if (!cleanName || !cleanNote) return;

    const now = new Date().toISOString();
    const normalized: WorkspaceNote = {
      id: editingId ?? createId("note"),
      kind: activeKind,
      name: cleanName,
      note: cleanNote,
      niche: form.niche,
      status: form.status,
      date: form.date || now.slice(0, 10),
      clientName: clean(form.clientName),
      projectName: clean(form.projectName),
      contact: clean(form.contact),
      clientRequest: clean(form.clientRequest),
      references: clean(form.references),
      deadline: clean(form.deadline),
      value: parseMoney(form.value),
      leadName: clean(form.leadName),
      city: clean(form.city),
      phone: clean(form.phone),
      opportunity: clean(form.opportunity),
      nextStep: clean(form.nextStep),
      createdAt: editingId
        ? notes.find((note) => note.id === editingId)?.createdAt ?? now
        : now,
      updatedAt: now,
    };

    onChange(
      editingId
        ? notes.map((note) => (note.id === editingId ? normalized : note))
        : [normalized, ...notes],
    );
    resetForm();
  }

  function editNote(note: WorkspaceNote) {
    setActiveKind(note.kind);
    setEditingId(note.id);
    setForm({
      name: note.name,
      note: note.note,
      niche: note.niche,
      status: note.status,
      date: note.date ?? note.createdAt.slice(0, 10),
      clientName: note.clientName ?? "",
      projectName: note.projectName ?? "",
      contact: note.contact ?? "",
      clientRequest: note.clientRequest ?? "",
      references: note.references ?? "",
      deadline: note.deadline ?? "",
      value: note.value ? String(note.value) : "",
      leadName: note.leadName ?? "",
      city: note.city ?? "",
      phone: note.phone ?? "",
      opportunity: note.opportunity ?? "",
      nextStep: note.nextStep ?? "",
    });
  }

  function removeNote(id: string) {
    const ok = window.confirm("Remover esta anotação? Isso não mexe nos leads, sites ou CRM.");
    if (!ok) return;
    onChange(notes.filter((note) => note.id !== id));
    if (editingId === id) resetForm();
  }

  function completeNote(note: WorkspaceNote) {
    const nextStatus: WorkspaceNoteStatus = note.kind === "client" ? "entregue" : "concluido";
    onChange(
      notes.map((item) =>
        item.id === note.id
          ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
          : item,
      ),
    );
  }

  return (
    <div className="space-y-5">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong relative overflow-hidden rounded-[2rem] p-6"
      >
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <p className="text-xs uppercase tracking-[.35em] text-white/50">Organização manual</p>
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="max-w-4xl text-4xl font-black tracking-tight text-white md:text-5xl">
              Anotações para clientes, leads e ideias da operação.
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-400">
              Guarde manualmente pedidos de clientes, informações coletadas em leads e tarefas pessoais por nicho, status e data. Nada é enviado automaticamente.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-[1.5rem] border border-white/10 bg-white/[.04] p-3 text-center">
            <Metric label="Geral" value={kindCounts.general ?? 0} />
            <Metric label="Clientes" value={kindCounts.client ?? 0} />
            <Metric label="Leads" value={kindCounts.lead ?? 0} />
          </div>
        </div>
      </motion.section>

      <section className="grid gap-5 xl:grid-cols-[430px_1fr]">
        <div className="glass-card rounded-[2rem] p-5">
          <div className="flex items-center gap-3">
            {editingId ? <Edit3 className="h-5 w-5 text-white" /> : <Plus className="h-5 w-5 text-white" />}
            <div>
              <h3 className="text-xl font-black text-white">{editingId ? "Editar anotação" : "Nova anotação"}</h3>
              <p className="text-sm text-slate-500">Preencha os dados e salve localmente.</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/20 p-1.5">
            {noteKinds.map((kind) => (
              <button
                key={kind.value}
                type="button"
                onClick={() => {
                  setActiveKind(kind.value);
                  resetForm(kind.value);
                }}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${activeKind === kind.value ? "bg-white text-black" : "text-slate-400 hover:bg-white/10 hover:text-white"}`}
              >
                {kind.value === "general" ? "Geral" : kind.value === "client" ? "Clientes" : "Leads"}
              </button>
            ))}
          </div>

          <p className="mt-3 text-xs leading-5 text-slate-500">
            {noteKinds.find((kind) => kind.value === activeKind)?.helper}
          </p>

          <div className="mt-5 space-y-3">
            <Input
              placeholder={activeKind === "client" ? "Nome da anotação. Ex: Site Fornella" : activeKind === "lead" ? "Nome da anotação. Ex: Lead quente Pouso Alegre" : "Nome da anotação"}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
            <textarea
              rows={5}
              value={form.note}
              onChange={(event) => setForm({ ...form, note: event.target.value })}
              placeholder="Observação principal..."
              className="w-full rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-zinc-600 focus:border-white/35"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none"
                value={form.niche}
                onChange={(event) => setForm({ ...form, niche: event.target.value })}
              >
                {niches.filter((niche) => niche !== "Todos").map((niche) => <option key={niche}>{niche}</option>)}
              </select>
              <select
                className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none"
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as WorkspaceNoteStatus })}
              >
                {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
              </select>
            </div>
            <Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />

            {activeKind === "client" && (
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[.03] p-3">
                <Input placeholder="Nome do cliente" value={form.clientName} onChange={(event) => setForm({ ...form, clientName: event.target.value })} />
                <Input placeholder="Projeto/site. Ex: Landing page pizzaria" value={form.projectName} onChange={(event) => setForm({ ...form, projectName: event.target.value })} />
                <Input placeholder="WhatsApp ou contato" value={form.contact} onChange={(event) => setForm({ ...form, contact: event.target.value })} />
                <textarea rows={3} placeholder="O que o cliente pediu no site" value={form.clientRequest} onChange={(event) => setForm({ ...form, clientRequest: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-zinc-600 focus:border-white/35" />
                <Input placeholder="Referências/inspirações" value={form.references} onChange={(event) => setForm({ ...form, references: event.target.value })} />
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder="Prazo combinado" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} />
                  <Input placeholder="Valor combinado" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} />
                </div>
              </div>
            )}

            {activeKind === "lead" && (
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[.03] p-3">
                <Input placeholder="Nome da empresa/lead" value={form.leadName} onChange={(event) => setForm({ ...form, leadName: event.target.value })} />
                <div className="grid grid-cols-2 gap-3">
                  <Input placeholder="Cidade" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
                  <Input placeholder="WhatsApp/telefone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
                </div>
                <textarea rows={3} placeholder="Informação coletada manualmente" value={form.opportunity} onChange={(event) => setForm({ ...form, opportunity: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-zinc-600 focus:border-white/35" />
                <Input placeholder="Próximo passo" value={form.nextStep} onChange={(event) => setForm({ ...form, nextStep: event.target.value })} />
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <Button onClick={saveNote} disabled={!form.name.trim() || !form.note.trim()}>
                <NotebookPen className="h-4 w-4" /> {editingId ? "Salvar alterações" : "Salvar anotação"}
              </Button>
              {editingId && <Button variant="secondary" onClick={() => resetForm()}>Cancelar edição</Button>}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="glass-card rounded-[2rem] p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap gap-2">
                {niches.map((niche) => (
                  <button
                    key={niche}
                    type="button"
                    onClick={() => setNicheFilter(niche)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${nicheFilter === niche ? "border-white bg-white text-black" : "border-white/10 bg-white/[.03] text-slate-400 hover:bg-white/10 hover:text-white"}`}
                  >
                    {niche}
                  </button>
                ))}
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_190px] xl:w-[520px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
                  <Input className="pl-9" placeholder="Buscar anotação..." value={query} onChange={(event) => setQuery(event.target.value)} />
                </div>
                <select className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="todos">Todos os status</option>
                  {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            {visibleNotes.map((note, index) => (
              <motion.article
                key={note.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.025 }}
                className="glass-card rounded-[1.75rem] p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <KindBadge kind={note.kind} />
                      <StatusBadge status={note.status} />
                      <span className="rounded-full border border-white/10 bg-white/[.03] px-3 py-1 text-xs font-semibold text-slate-300">{note.niche}</span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[.03] px-3 py-1 text-xs text-slate-500"><CalendarDays className="h-3 w-3" /> {formatDate(note.date ?? note.createdAt)}</span>
                    </div>
                    <h3 className="mt-3 text-xl font-black text-white">{note.name}</h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-400">{note.note}</p>
                    <ExtraNoteDetails note={note} />
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {!isDone(note.status) && (
                      <Button size="sm" variant="secondary" onClick={() => completeNote(note)}>
                        <CheckCircle2 className="h-4 w-4" /> Concluir
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => editNote(note)}>
                      <Edit3 className="h-4 w-4" /> Editar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => removeNote(note.id)}>
                      <Trash2 className="h-4 w-4" /> Remover
                    </Button>
                  </div>
                </div>
              </motion.article>
            ))}

            {!visibleNotes.length && (
              <div className="glass-card rounded-[2rem] p-10 text-center">
                <NotebookPen className="mx-auto h-10 w-10 text-slate-600" />
                <h3 className="mt-4 text-xl font-black text-white">Nenhuma anotação encontrada</h3>
                <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">
                  Crie uma anotação manual ou troque os filtros de nicho/status para visualizar outros registros.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-black/20 px-4 py-3">
      <p className="text-[10px] uppercase tracking-[.25em] text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-black text-white">{value}</p>
    </div>
  );
}

function KindBadge({ kind }: { kind: WorkspaceNoteKind }) {
  const config = {
    general: { label: "Geral", icon: NotebookPen },
    client: { label: "Cliente", icon: UserRound },
    lead: { label: "Lead", icon: ClipboardList },
  }[kind];
  const Icon = config.icon;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white text-black px-3 py-1 text-xs font-bold">
      <Icon className="h-3 w-3" /> {config.label}
    </span>
  );
}

function StatusBadge({ status }: { status: WorkspaceNoteStatus }) {
  const done = isDone(status);
  return (
    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${done ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-200" : "border-white/10 bg-white/[.04] text-slate-300"}`}>
      {statusLabel[status] ?? status}
    </span>
  );
}

function ExtraNoteDetails({ note }: { note: WorkspaceNote }) {
  const rows: [string, string | number | undefined][] =
    note.kind === "client"
      ? [
          ["Cliente", note.clientName],
          ["Projeto", note.projectName],
          ["Contato", note.contact],
          ["Pedido do cliente", note.clientRequest],
          ["Referências", note.references],
          ["Prazo", note.deadline],
          ["Valor", note.value ? `R$ ${note.value.toLocaleString("pt-BR")}` : undefined],
        ]
      : note.kind === "lead"
        ? [
            ["Empresa/lead", note.leadName],
            ["Cidade", note.city],
            ["Telefone", note.phone],
            ["Oportunidade", note.opportunity],
            ["Próximo passo", note.nextStep],
          ]
        : [];

  const visible = rows.filter(([, value]) => value !== undefined && String(value).trim());
  if (!visible.length) return null;

  return (
    <div className="mt-4 grid gap-2 md:grid-cols-2">
      {visible.map(([label, value]) => (
        <div key={label} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
          <p className="text-[10px] uppercase tracking-[.2em] text-slate-600">{label}</p>
          <p className="mt-1 text-sm leading-6 text-slate-300">{value}</p>
        </div>
      ))}
    </div>
  );
}

function isDone(status: WorkspaceNoteStatus) {
  return ["concluido", "entregue", "fechado", "cancelado", "nao_interessado"].includes(status);
}

function clean(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function parseMoney(value: string) {
  const normalized = Number(value.replace(/[^\d,.-]/g, "").replace(".", "").replace(",", "."));
  return Number.isFinite(normalized) && normalized > 0 ? normalized : undefined;
}

function formatDate(value?: string) {
  if (!value) return "Sem data";
  try {
    return new Intl.DateTimeFormat("pt-BR").format(new Date(`${value}T12:00:00`));
  } catch {
    return value;
  }
}
