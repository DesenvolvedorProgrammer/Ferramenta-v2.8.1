# H.A Studio Lead Machine v2.8.1


### Ajustes pós-v2.8.1
- Tema visual alterado para preto, branco e tons de cinza.
- Paleta azul/roxa foi neutralizada no Tailwind e nos estilos globais.
- Mantidos glassmorphism, glow sutil, animações e responsividade.
- Busca live ajustada para coletar mais candidatos e evitar que o modo equilibrado pare com poucos leads por timeout baixo no `.env.local`.

SaaS local para encontrar oportunidades comerciais em negócios locais, organizar leads, enriquecer dados públicos, controlar CRM, agenda, propostas, templates, vendas e projetos de sites.

## Novidades da v2.8.1

### Parte 1 — Preparação
- Versionamento central com `APP_VERSION`.
- README e organização inicial do projeto.
- Índices de componentes para facilitar manutenção futura.

### Parte 2 — Visual premium
- Interface com fundo aurora/glow, glassmorphism, cards mais modernos e microinterações.
- Dashboard com métricas comerciais: leads totais, leads quentes, follow-ups, propostas, valor em negociação, sites vendidos e receita estimada.
- Funil visual simples em HTML/Tailwind, sem biblioteca pesada de gráficos.

### Parte 3 — Dados e storage seguro
- Novos tipos comerciais: temperatura do lead, interações, follow-ups, buscas salvas, propostas e estados de enriquecimento.
- Camada `lib/storage.ts` com leitura/escrita defensiva, migração, exportação e importação.
- Compatibilidade mantida com as chaves antigas v2.7 do `localStorage`.

### Parte 4 — Enriquecimento em lotes
- Fila visual para enriquecer leads em lotes.
- Botões para enriquecer pendentes, reprocessar falhas, reprocessar parciais e limpar status travados.
- Estados claros: não iniciado, aguardando, processando, enriquecido, parcial, não encontrado e falhou.
- Sem alteração no endpoint `/api/leads/enrich`.

### Parte 5 — Agenda Comercial
- Nova tela Agenda para follow-ups e tarefas manuais.
- Cards de follow-ups de hoje, vencidos, leads quentes, propostas abertas e valor em negociação.
- Criação e conclusão de follow-ups usando storage seguro.

### Parte 6 — Detalhe do lead e propostas
- Drawer do lead com temperatura, valor provável, último contato, próximo follow-up e status de enriquecimento.
- Timeline de notas, WhatsApp copiado, follow-ups, propostas e reuniões.
- Builder de proposta comercial funcionando sem IA.
- Botão opcional para melhorar proposta com Ollama, sem travar o app se a IA local falhar.

### Parte 7 — Templates e buscas salvas
- Biblioteca comercial de templates por categoria e nicho.
- Objeções comerciais cobertas, com variáveis como `{empresa}`, `{cidade}`, `{nicho}`, `{preco}` e `{prazo}`.
- Nova tela de Buscas Salvas para salvar, rodar novamente, duplicar, remover e renomear pesquisas.

### Parte 8 — Hub de Sites, backup e revisão final
- Hub de Sites com campos opcionais de cliente, valor do projeto, prazo, data de entrega e status financeiro.
- Botões para gerar prompt de melhoria, briefing, checklist de entrega e resumo para cliente.
- Checklist de entrega ampliado: layout, mobile, WhatsApp, rodapé, política, termos, domínio, deploy e formulário.
- Preview grande preservado, agora com altura mais inteligente e sem área preta gigante no iframe.
- Nova tela Backup com exportação JSON completa, importação JSON, exportação CSV, limpeza de leads, limpeza de CRM/follow-ups e limpeza total com confirmação dupla.

### v2.8.1 — Ajuste do Hub e Anotações
- Preview do Hub de Sites ajustado para continuar grande, mas sem altura exagerada/área preta sobrando no iframe.
- Coluna de Ferramentas rápidas reposicionada mais para a esquerda e com largura mais confortável.
- Nova aba **Anotações** no menu lateral.
- Anotações gerais com nome, observação, nicho, status e data.
- Nicho **Pessoal** incluído para anotações próprias.
- Filtros superiores por nicho: Todos, Pessoal, Pizzaria, Barbearia, Clínica, Dentista e outros.
- Aba interna de **Clientes** para guardar pedidos do cliente, briefing, referências, prazo, valor e status do projeto.
- Aba interna de **Leads** para registrar informações coletadas manualmente em empresas/leads.
- Backup JSON agora inclui `ha_lead_machine_v2_8_notes`.
- Corrigido o detalhe do lead para não mostrar “Dados enriquecidos” dentro de campos vazios como Instagram/e-mail. Campos não encontrados agora aparecem como “Não encontrado”.

## Como rodar

```bash
npm install
npm run dev
```

Acesse:

```txt
http://localhost:3000
```

Para validar build:

```bash
npm run typecheck
npm run build
```

## Variáveis de ambiente importantes

Copie `.env.example` para `.env.local` e ajuste conforme seu ambiente.

```env
NEXT_PUBLIC_APP_NAME="H.A Studio Lead Machine"
NEXT_PUBLIC_APP_VERSION="2.8.1"
OLLAMA_BASE_URL="http://localhost:11434"
OLLAMA_MODEL="llama3.2:3b"
ENRICHMENT_BATCH_SIZE="4"
SCRAPER_MODE="live"
SCRAPER_LEAD_TIMEOUT_MS="28000"
SCRAPER_MAX_SCROLLS="24"
SCRAPER_DELAY_MS="900"
```

A integração com Ollama é opcional. O app continua gerando propostas locais mesmo sem IA.

Para buscas live no Google Maps, evite `SCRAPER_LEAD_TIMEOUT_MS=12000` no modo equilibrado. Esse valor pode fazer vários candidatos serem pulados antes de carregar o painel. A v2.8.1 aplica um piso seguro por modo, mas é recomendado manter o `.env.local` atualizado com os valores do `.env.example`.

## Storage e compatibilidade

A v2.8.1 preserva as chaves antigas da v2.7:

```txt
ha_lead_machine_v2_7_leads
ha_lead_machine_v2_7_history
ha_lead_machine_v2_7_campaigns
ha_lead_machine_v2_7_settings
ha_lead_machine_v2_7_sales
ha_lead_machine_v2_7_sites
```

E adiciona buckets novos:

```txt
ha_lead_machine_v2_8_interactions
ha_lead_machine_v2_8_followups
ha_lead_machine_v2_8_saved_searches
ha_lead_machine_v2_8_proposals
ha_lead_machine_v2_8_notes
```

A migração é conservadora: o app lê dados antigos e novos, mas não apaga nada automaticamente.

## Uso responsável

Este projeto foi feito para organizar dados públicos e apoiar prospecção manual responsável. Ele não cria disparos automáticos, spam, automação de WhatsApp ou envio em massa. As mensagens e propostas são geradas para o usuário copiar e usar manualmente, com decisão humana em cada contato.

## Observações finais

- O Hub de Sites mantém o preview grande e confortável.
- A busca principal e o endpoint de enriquecimento foram preservados.
- A aba Backup deve ser usada antes de grandes alterações, testes ou limpezas.
