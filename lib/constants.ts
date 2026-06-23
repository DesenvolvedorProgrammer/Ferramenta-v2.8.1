// filepath: lib/constants.ts
import type { CommercialStatus, MessageTone, NextAction } from "@/types/lead";

// ─── Versão do App ───────────────────────────────────────────────────────────
export const APP_VERSION = "2.8.1";

export const APP_NAME = "H.A Studio Lead Machine";
export const APP_TAGLINE = "Busque, analise e transforme empresas locais em oportunidades comerciais.";

export const COMMERCIAL_STATUS_LABELS: Record<CommercialStatus, string> = {
  novo: "Novo lead",
  qualificado: "Qualificado",
  mensagem_enviada: "Mensagem enviada",
  respondeu: "Respondeu",
  reuniao_marcada: "Reunião marcada",
  cliente_fechado: "Cliente fechado",
  perdido: "Perdido",
  ignorado: "Ignorado",
};

export const NEXT_ACTION_LABELS: Record<NextAction, string> = {
  chamar_agora: "Chamar agora",
  fazer_followup: "Fazer follow-up",
  ligar: "Ligar",
  enviar_proposta: "Enviar proposta",
  aguardar_resposta: "Aguardar resposta",
  descartar: "Descartar lead",
  sem_acao: "Sem próxima ação",
};

export const MESSAGE_TONES: Array<{ value: MessageTone; label: string; description: string }> = [
  { value: "curta", label: "Mensagem curta", description: "Abordagem rápida para primeiro contato." },
  { value: "consultiva", label: "Consultiva", description: "Tom profissional, diagnóstico e ajuda." },
  { value: "direta", label: "Direta", description: "Objetiva, sem enrolação, mas sem agressividade." },
  { value: "clinica", label: "Para clínica", description: "Foco em autoridade, agenda e confiança." },
  { value: "restaurante", label: "Para restaurante", description: "Foco em cardápio, WhatsApp e presença local." },
  { value: "barbearia", label: "Para barbearia", description: "Foco em agendamento e visual profissional." },
  { value: "followup_1", label: "Follow-up 1", description: "Retomada leve após primeiro contato." },
  { value: "followup_2", label: "Follow-up 2", description: "Última tentativa consultiva." },
  { value: "objecao", label: "Resposta para objeção", description: "Quando o lead demonstra dúvida." },
  { value: "proposta", label: "Mensagem de proposta", description: "Convite para ver uma ideia de solução." },
];

export const DEFAULT_OFFERS = [
  "Site institucional",
  "Landing page",
  "Catálogo online",
  "Página de agendamento",
  "Página para WhatsApp",
  "Gestão de tráfego",
  "Identidade visual",
];

export const QUICK_TEMPLATE_CATEGORIES = [
  "Clínicas",
  "Barbearias",
  "Restaurantes",
  "Pizzarias",
  "Advogados",
  "Dentistas",
  "Imobiliárias",
  "Oficinas",
];
