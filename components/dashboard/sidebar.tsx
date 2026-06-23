// filepath: components/dashboard/sidebar.tsx
"use client";

import { motion } from "motion/react";
import {
  BarChart3,
  Bot,
  CalendarDays,
  Clock3,
  Cog,
  Download,
  FolderKanban,
  KanbanSquare,
  Layers3,
  Library,
  NotebookPen,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  WalletCards,
  Zap,
} from "lucide-react";
import { APP_VERSION } from "@/lib/constants";
import { cn } from "@/lib/utils";

export type ViewKey =
  | "dashboard"
  | "search"
  | "analysis"
  | "leads"
  | "campaigns"
  | "crm"
  | "agenda"
  | "sales"
  | "sites"
  | "history"
  | "saved-searches"
  | "templates"
  | "notes"
  | "backup"
  | "settings";

const nav = [
  { id: "dashboard", label: "Dashboard", icon: BarChart3, group: "main" },
  { id: "search", label: "Busca de Leads", icon: Search, group: "main" },
  { id: "analysis", label: "Análise IA", icon: Bot, group: "main" },
  { id: "leads", label: "Oportunidades", icon: Layers3, group: "main" },
  { id: "campaigns", label: "Campanhas", icon: Send, group: "crm" },
  { id: "crm", label: "CRM Kanban", icon: KanbanSquare, group: "crm" },
  { id: "agenda", label: "Agenda", icon: CalendarDays, group: "crm" },
  { id: "sales", label: "Vendas de Sites", icon: WalletCards, group: "crm" },
  { id: "sites", label: "Hub de Sites", icon: FolderKanban, group: "crm" },
  { id: "history", label: "Histórico", icon: Clock3, group: "tools" },
  {
    id: "saved-searches",
    label: "Buscas Salvas",
    icon: Search,
    group: "tools",
  },
  { id: "templates", label: "Templates", icon: Library, group: "tools" },
  { id: "notes", label: "Anotações", icon: NotebookPen, group: "tools" },
  { id: "backup", label: "Backup", icon: Download, group: "tools" },
  { id: "settings", label: "Configurações", icon: Cog, group: "tools" },
] as const;

const groups = [
  { key: "main", label: "Principal" },
  { key: "crm", label: "Vendas & CRM" },
  { key: "tools", label: "Ferramentas" },
];

export function Sidebar({
  active,
  onChange,
  mobile = false,
}: {
  active: ViewKey;
  onChange: (view: ViewKey) => void;
  mobile?: boolean;
}) {
  return (
    <aside
      className={cn(
        "glass-sidebar relative flex flex-col overflow-hidden",
        mobile
          ? "block h-full w-full rounded-3xl p-5"
          : "sticky top-4 hidden h-[calc(100vh-32px)] w-72 shrink-0 rounded-3xl lg:flex lg:flex-col",
      )}
    >
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-indigo-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-0 h-56 w-56 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/55 to-transparent" />

      <div className="relative px-5 pb-5 pt-6">
        <div className="flex items-center gap-3">
          <motion.div
            whileHover={{ rotate: -6, scale: 1.04 }}
            className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-600 to-indigo-700 shadow-glow"
          >
            <Sparkles className="h-5 w-5 text-white" />
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/20 to-transparent" />
          </motion.div>
          <div>
            <p className="text-sm font-bold leading-tight text-white">
              H.A Studio
            </p>
            <p className="text-[11px] font-medium text-indigo-400">
              Lead Machine v{APP_VERSION}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/8 p-3">
          <div className="flex items-center gap-2">
            <div className="status-dot shrink-0" />
            <p className="text-[11px] font-semibold text-slate-300">
              Sistema operacional
            </p>
          </div>
          <p className="mt-1.5 text-[11px] leading-4 text-slate-500">
            IA local, enriquecimento e CRM conectados em fluxo seguro.
          </p>
        </div>
      </div>

      <div className="divider mx-5" />

      <nav className="table-scrollbar relative flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => {
          const items = nav.filter((item) => item.group === group.key);
          return (
            <div key={group.key}>
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                {group.label}
              </p>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = active === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ x: 3 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => onChange(item.id)}
                      className={cn(
                        "relative flex w-full items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200",
                        isActive ? "nav-active" : "nav-item",
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={
                            mobile ? "mobile-active-nav" : "desktop-active-nav"
                          }
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-500/18 to-violet-500/12"
                          transition={{
                            type: "spring",
                            stiffness: 360,
                            damping: 30,
                          }}
                        />
                      )}
                      <Icon
                        className={cn(
                          "relative h-4 w-4 shrink-0 transition-colors",
                          isActive ? "text-indigo-300" : "text-slate-600",
                        )}
                      />
                      <span className="relative">{item.label}</span>
                      {isActive && (
                        <span className="relative ml-auto flex h-1.5 w-1.5 rounded-full bg-indigo-300 shadow-[0_0_12px_rgba(129,140,248,.9)]" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="divider mx-5" />

      <div className="m-3 rounded-2xl border border-indigo-500/10 bg-indigo-500/5 p-4">
        <div className="mb-1.5 flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          <span className="text-[11px] font-semibold text-slate-300">
            Uso responsável
          </span>
        </div>
        <p className="text-[11px] leading-4 text-slate-600">
          Dados públicos • Sem login forçado • Decisão humana
        </p>
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/10 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-300/80">
          <Zap className="h-3.5 w-3.5" /> Pipeline pronto
        </div>
      </div>
    </aside>
  );
}
