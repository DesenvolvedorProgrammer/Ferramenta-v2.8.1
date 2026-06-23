// filepath: lib/commercial-templates.ts
// ─── Templates comerciais avançados — v2.8.0 Parte 7 ──────────────────────
// Biblioteca local e segura: gera textos para cópia manual, sem disparo automático.

import type { EnrichedLead } from "@/types/lead";

export type CommercialTemplateCategory = "Primeiro contato" | "Follow-up" | "Objeções" | "Proposta" | "Reativação" | "Pós-venda";
export type CommercialTemplateNiche =
  | "geral"
  | "barbearia"
  | "clínica"
  | "restaurante"
  | "pizzaria"
  | "dentista"
  | "contabilidade"
  | "advocacia"
  | "oficina"
  | "estética"
  | "mercado/açougue";

export interface CommercialTemplate {
  id: string;
  title: string;
  category: CommercialTemplateCategory;
  niche: CommercialTemplateNiche;
  description: string;
  body: string;
  variables: string[];
}

export const TEMPLATE_CATEGORIES: CommercialTemplateCategory[] = ["Primeiro contato", "Follow-up", "Objeções", "Proposta", "Reativação", "Pós-venda"];

export const TEMPLATE_NICHES: CommercialTemplateNiche[] = [
  "geral",
  "barbearia",
  "clínica",
  "restaurante",
  "pizzaria",
  "dentista",
  "contabilidade",
  "advocacia",
  "oficina",
  "estética",
  "mercado/açougue",
];

const coreVariables = ["empresa", "diagnostico", "oportunidade", "cidade", "site", "whatsapp", "nicho", "preco", "prazo"];

export const COMMERCIAL_TEMPLATES: CommercialTemplate[] = [
  {
    id: "first-barbearia-agenda",
    category: "Primeiro contato",
    niche: "barbearia",
    title: "Agenda cheia pelo WhatsApp",
    description: "Primeiro contato consultivo para barbearias que dependem de Instagram/WhatsApp.",
    variables: coreVariables,
    body: "Oi, tudo bem? Vi a {empresa} em {cidade} e percebi uma oportunidade rápida: {diagnostico}. Para barbearia, uma página simples com serviços, localização e botão direto no WhatsApp costuma facilitar muito o agendamento. Posso te mandar uma ideia rápida de como ficaria para a {empresa}?",
  },
  {
    id: "first-clinica-autoridade",
    category: "Primeiro contato",
    niche: "clínica",
    title: "Autoridade e confiança",
    description: "Abordagem para clínicas que precisam passar mais confiança antes do contato.",
    variables: coreVariables,
    body: "Olá! Vi a {empresa} e notei uma oportunidade na presença digital: {oportunidade}. Em clínica, o paciente geralmente pesquisa antes de chamar. Um site claro, com serviços, diferenciais e WhatsApp visível, pode aumentar a confiança. Posso te mostrar um diagnóstico rápido?",
  },
  {
    id: "first-restaurante-cardapio",
    category: "Primeiro contato",
    niche: "restaurante",
    title: "Cardápio e pedidos",
    description: "Mensagem para restaurante com foco em cardápio, localização e pedidos.",
    variables: coreVariables,
    body: "Oi! Encontrei a {empresa} em {cidade} e vi que existe uma oportunidade: {diagnostico}. Para restaurante, uma página com cardápio, fotos, localização e botão de pedido no WhatsApp ajuda o cliente a decidir mais rápido. Quer que eu te mostre uma sugestão simples?",
  },
  {
    id: "first-pizzaria-pedido",
    category: "Primeiro contato",
    niche: "pizzaria",
    title: "Pedido rápido no WhatsApp",
    description: "Contato inicial para pizzaria com foco em conversão por WhatsApp.",
    variables: coreVariables,
    body: "Boa tarde! Vi a {empresa} e pensei em uma melhoria prática: deixar cardápio, sabores, localização e botão de pedido em uma página rápida. Hoje muita gente decide pelo celular. Posso te mandar uma ideia de página para vender mais pelo WhatsApp?",
  },
  {
    id: "first-dentista-confiança",
    category: "Primeiro contato",
    niche: "dentista",
    title: "Confiança para agendamento",
    description: "Abordagem para dentistas com foco em credibilidade e captação local.",
    variables: coreVariables,
    body: "Olá, tudo bem? Vi a {empresa} em {cidade}. Para dentista, a primeira impressão online pesa bastante antes do paciente agendar. Percebi esta oportunidade: {oportunidade}. Posso te enviar uma sugestão de presença digital mais profissional?",
  },
  {
    id: "first-contabilidade-credibilidade",
    category: "Primeiro contato",
    niche: "contabilidade",
    title: "Credibilidade para captar empresas",
    description: "Mensagem para escritórios contábeis captarem mais contatos qualificados.",
    variables: coreVariables,
    body: "Olá! Encontrei a {empresa} e vi uma oportunidade de melhorar a apresentação online para empresas da região. Um site simples com serviços, WhatsApp e prova de confiança ajuda bastante quem procura contador. Posso te mostrar uma ideia objetiva?",
  },
  {
    id: "first-advocacia-institucional",
    category: "Primeiro contato",
    niche: "advocacia",
    title: "Institucional profissional",
    description: "Template cuidadoso para advocacia, sem promessas ou captação agressiva.",
    variables: coreVariables,
    body: "Olá! Vi a presença online da {empresa}. Para advocacia, uma página institucional clara, ética e profissional ajuda o cliente a entender áreas de atuação e canais de contato. Percebi esta oportunidade: {diagnostico}. Posso te mandar uma sugestão visual simples?",
  },
  {
    id: "first-oficina-whatsapp",
    category: "Primeiro contato",
    niche: "oficina",
    title: "Orçamento mais rápido",
    description: "Mensagem para oficinas com foco em orçamento e localização.",
    variables: coreVariables,
    body: "Oi! Achei a {empresa} em {cidade}. Para oficina, o cliente quer saber rápido serviços, localização e WhatsApp para orçamento. Vi essa oportunidade: {oportunidade}. Posso te mostrar uma página simples para facilitar esses contatos?",
  },
  {
    id: "first-estetica-agendamento",
    category: "Primeiro contato",
    niche: "estética",
    title: "Agendamento e serviços",
    description: "Abordagem para estética com foco em serviços e agendamento.",
    variables: coreVariables,
    body: "Olá! Vi a {empresa} e percebi que dá para deixar os serviços, fotos, localização e WhatsApp mais fáceis para quem pesquisa no celular. Para estética, isso ajuda muito na decisão de agendar. Quer que eu te envie uma ideia rápida?",
  },
  {
    id: "first-mercado-acougue-ofertas",
    category: "Primeiro contato",
    niche: "mercado/açougue",
    title: "Ofertas e atendimento local",
    description: "Contato para mercados e açougues com foco em ofertas, WhatsApp e localização.",
    variables: coreVariables,
    body: "Oi! Vi a {empresa} em {cidade}. Para mercado/açougue, uma página simples com horário, localização, WhatsApp e ofertas da semana pode facilitar muito o contato dos clientes. Posso te mostrar um modelo objetivo?",
  },
  {
    id: "followup-leve",
    category: "Follow-up",
    niche: "geral",
    title: "Follow-up leve",
    description: "Retomada educada depois do primeiro contato.",
    variables: coreVariables,
    body: "Oi! Passando só para retomar a ideia que comentei sobre a presença digital da {empresa}. A oportunidade principal que vi foi: {oportunidade}. Posso te mandar um exemplo simples, sem compromisso, para você avaliar?",
  },
  {
    id: "followup-diagnostico",
    category: "Follow-up",
    niche: "geral",
    title: "Follow-up com diagnóstico",
    description: "Retomada usando diagnóstico como contexto.",
    variables: coreVariables,
    body: "Olá! Dei mais uma olhada na {empresa} e o ponto que mais chama atenção é: {diagnostico}. Minha sugestão seria organizar isso em uma página simples com WhatsApp direto. Quer que eu te mostre como ficaria?",
  },
  {
    id: "proposal-compacta",
    category: "Proposta",
    niche: "geral",
    title: "Proposta curta",
    description: "Mensagem curta para apresentar pacote e preço.",
    variables: coreVariables,
    body: "Para a {empresa}, eu sugiro um pacote com página profissional, diagnóstico comercial, botão de WhatsApp e estrutura para gerar mais contatos. Valor sugerido: {preco}. Prazo médio: {prazo}. Posso te mandar a proposta completa?",
  },
  {
    id: "proposal-completa",
    category: "Proposta",
    niche: "geral",
    title: "Proposta completa manual",
    description: "Texto mais completo para enviar depois de uma conversa inicial.",
    variables: coreVariables,
    body: "Diagnóstico da {empresa}: {diagnostico}.\n\nOportunidade encontrada: {oportunidade}.\n\nSolução sugerida: criar uma presença digital mais clara, com apresentação dos serviços, localização, prova de confiança e WhatsApp visível.\n\nPacote recomendado: site/página comercial profissional.\nInvestimento: {preco}.\nPrazo: {prazo}.\n\nA ideia é facilitar a decisão do cliente que pesquisa por {nicho} em {cidade} e transformar visitas em conversas pelo WhatsApp.",
  },
  {
    id: "reactivation-30d",
    category: "Reativação",
    niche: "geral",
    title: "Reativação após silêncio",
    description: "Mensagem para contatos antigos sem resposta.",
    variables: coreVariables,
    body: "Oi! Tudo bem? Estou passando para retomar rapidamente sobre a melhoria da presença digital da {empresa}. Se ainda fizer sentido, posso te mandar uma versão resumida da ideia com preço e prazo para você avaliar com calma.",
  },
  {
    id: "post-sale-onboarding",
    category: "Pós-venda",
    niche: "geral",
    title: "Próximos passos do projeto",
    description: "Mensagem para organizar entrega depois da venda.",
    variables: coreVariables,
    body: "Perfeito! Para começar o projeto da {empresa}, vou precisar dos dados principais: serviços, endereço, WhatsApp, fotos, redes sociais e qualquer informação que você queira destacar. A partir disso eu organizo a primeira versão dentro do prazo combinado: {prazo}.",
  },
  {
    id: "obj-instagram",
    category: "Objeções",
    niche: "geral",
    title: "Já tenho Instagram",
    description: "Resposta quando o lead acha que Instagram substitui site/página.",
    variables: coreVariables,
    body: "Entendo. O Instagram ajuda bastante, mas ele não substitui uma página organizada para quem vem do Google ou quer informação rápida. A ideia não é trocar o Instagram da {empresa}, é criar um ponto fixo com serviços, localização e WhatsApp para converter melhor.",
  },
  {
    id: "obj-site",
    category: "Objeções",
    niche: "geral",
    title: "Já tenho site",
    description: "Resposta para quem já possui site, focando otimização.",
    variables: coreVariables,
    body: "Ótimo, isso já é um bom começo. O que eu vi é que talvez exista espaço para melhorar conversão, clareza ou chamada para WhatsApp. Posso fazer uma análise rápida do site atual da {empresa} e te mostrar pontos práticos?",
  },
  {
    id: "obj-caro",
    category: "Objeções",
    niche: "geral",
    title: "Está caro",
    description: "Resposta sem pressão, reposicionando valor.",
    variables: coreVariables,
    body: "Te entendo. A proposta não é só ter uma página bonita, mas criar um canal que facilite contatos e passe mais confiança. Também posso ajustar o escopo para algo mais enxuto, mantendo o essencial: apresentação, localização e WhatsApp.",
  },
  {
    id: "obj-pensar",
    category: "Objeções",
    niche: "geral",
    title: "Vou pensar",
    description: "Resposta para manter a conversa aberta.",
    variables: coreVariables,
    body: "Claro, sem problema. Para facilitar sua análise, posso te deixar um resumo com diagnóstico, solução, valor e prazo. Assim você avalia com calma se faz sentido para a {empresa} agora.",
  },
  {
    id: "obj-sem-interesse",
    category: "Objeções",
    niche: "geral",
    title: "Não tenho interesse",
    description: "Resposta educada encerrando sem insistência.",
    variables: coreVariables,
    body: "Tudo bem, obrigado por responder. Vou respeitar seu momento. Se no futuro a {empresa} quiser melhorar site, WhatsApp ou presença digital, fico à disposição. Sucesso por aí!",
  },
  {
    id: "obj-mais-info",
    category: "Objeções",
    niche: "geral",
    title: "Manda mais informações",
    description: "Resposta para enviar resumo claro sem texto gigante.",
    variables: coreVariables,
    body: "Claro. A ideia para a {empresa} é criar uma página profissional com serviços, localização, botão de WhatsApp e informações principais para facilitar novos contatos. Valor base: {preco}. Prazo médio: {prazo}. Também posso adaptar ao seu nicho: {nicho} em {cidade}.",
  },
  {
    id: "obj-chama-depois",
    category: "Objeções",
    niche: "geral",
    title: "Chama depois",
    description: "Resposta para agendar retomada manual.",
    variables: coreVariables,
    body: "Combinado. Eu te chamo depois então. Vou deixar anotado aqui para retomar sobre a ideia da {empresa} com um resumo simples de diagnóstico, valor e prazo.",
  },
];

export function getTemplateNicheLabel(niche: CommercialTemplateNiche) {
  if (niche === "geral") return "Geral";
  return niche.charAt(0).toUpperCase() + niche.slice(1);
}

export function inferTemplateNiche(lead?: EnrichedLead): CommercialTemplateNiche {
  const text = `${lead?.category ?? ""} ${lead?.name ?? ""}`.toLowerCase();
  if (/barbear|barber/.test(text)) return "barbearia";
  if (/cl[ií]nica|m[eé]dic|sa[uú]de|fisioterapia/.test(text)) return "clínica";
  if (/restaurante|lanchonete|food|comida/.test(text)) return "restaurante";
  if (/pizz/.test(text)) return "pizzaria";
  if (/dent|odont/.test(text)) return "dentista";
  if (/cont[aá]b|contabilidade|contador/.test(text)) return "contabilidade";
  if (/advoc|jur[ií]d|direito/.test(text)) return "advocacia";
  if (/oficina|auto|mec[aâ]nic/.test(text)) return "oficina";
  if (/est[eé]tica|beleza|sal[aã]o|spa/.test(text)) return "estética";
  if (/mercado|a[cç]ougue|hortifruti|mercearia/.test(text)) return "mercado/açougue";
  return "geral";
}

function getLeadSiteLabel(lead?: EnrichedLead) {
  if (!lead) return "site/página ainda não informado";
  return lead.website || lead.websiteAudit?.url || lead.websiteAudit?.finalUrl || "sem site claro encontrado";
}

function getLeadWhatsappLabel(lead?: EnrichedLead) {
  if (!lead) return "WhatsApp ainda não informado";
  if (lead.normalizedPhone) return lead.normalizedPhone;
  if (lead.phone) return lead.phone;
  return "WhatsApp não encontrado";
}

export function buildTemplateVariables(lead?: EnrichedLead, overrides?: Partial<Record<string, string | number>>): Record<string, string | number> {
  const niche = inferTemplateNiche(lead);
  const city = lead?.city || lead?.address?.split("-").at(-1)?.trim() || "sua cidade";
  const score = lead?.analysis?.score_oportunidade ?? 0;
  const opportunity = lead?.analysis?.oportunidade || (score >= 80 ? "boa chance de melhorar conversão pelo WhatsApp" : "presença digital pode ficar mais clara e profissional");

  const variables: Record<string, string | number> = {
    empresa: lead?.name || "sua empresa",
    diagnostico: lead?.analysis?.diagnostico || "a presença digital pode ficar mais clara para quem pesquisa pelo celular",
    oportunidade: opportunity,
    cidade: city,
    site: getLeadSiteLabel(lead),
    whatsapp: getLeadWhatsappLabel(lead),
    nicho: niche,
    preco: lead?.proposalValue ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(lead.proposalValue) : "a partir de R$ 497",
    prazo: "3 a 7 dias úteis",
  };

  for (const [key, value] of Object.entries(overrides ?? {})) {
    if (value !== undefined) variables[key] = value;
  }

  return variables;
}

export function renderCommercialTemplate(template: CommercialTemplate, lead?: EnrichedLead, overrides?: Partial<Record<string, string | number>>) {
  const variables = buildTemplateVariables(lead, overrides);
  return template.body.replace(/\{(empresa|diagnostico|oportunidade|cidade|site|whatsapp|nicho|preco|prazo)\}/g, (_, key: string) => String(variables[key] ?? `{${key}}`));
}
