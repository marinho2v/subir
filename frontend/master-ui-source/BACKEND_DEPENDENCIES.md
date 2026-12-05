# Master UI — dependências de backend

Este registro acompanha a interface local e separa o que já está coberto pelos contratos consumidos do que continua dependendo de Rails, banco ou integrações futuras. Nenhum item abaixo altera o backend.

## Contratos consumidos pela UI

- `GET /api/v1/master/dashboard?period=...`: visão geral, série de vendas e empresas recentes. Métricas podem vir como `{ value, previous_value, variation_percent }`; o frontend exibe o valor e a variação quando presentes.
- `GET /api/v1/master/companies`: listagem usada na busca, filtro de status e verificação preventiva de duplicidade.
- `GET /api/v1/master/companies/:id`: detalhe, mensalidade administrativa, dia de vencimento, preferências de cobrança, administradores e observações.
- `POST /api/v1/master/companies`: onboarding da empresa com `monthly_price_cents`, `billing_due_day`, `invoice_issue_advance_days` e opções de provisionamento local.
- `PATCH /api/v1/master/companies/:id`: edição dos dados cadastrais e das preferências financeiras.
- `PATCH /api/v1/master/companies/:id/activate` e `/deactivate`: ativação e suspensão da empresa.
- `POST /api/v1/master/companies/:id/create_admin`: criação explícita do primeiro administrador associado.
- `GET /api/v1/master/financeiro` e `/financeiro/cobrancas`: previsões administrativas agregadas e por empresa; a UI não trata isso como recebimento.
- Recursos de domínios, equipe, permissões, convites, assinaturas, auditoria, suporte, alertas e notificações são somente leitura nesta camada, conforme os endpoints já definidos em `src/api.js`.

## Dependências / lacunas que permanecem no backend

- Faturas, Pix, confirmação de pagamento, estorno, conciliação, inadimplência efetiva e envio de lembretes não são executados pela UI.
- Mensalidade, vencimento e preferências de cobrança são dados administrativos; não confirmam uma cobrança emitida nem um pagamento recebido.
- O dashboard atual não fornece, para a apresentação de lojas, ticket médio, série por empresa, detalhamento PDV/mesa/delivery ou estado de estorno.
- Para completar a visão de vendas, o contrato precisa fornecer no mesmo `period`: `eligible_orders_count` (ou `completed_orders`), `average_ticket_cents`, `daily_average_cents` e uma coleção paginada/agregada por empresa com `orders_period`, `gross_revenue_cents`, `net_revenue_cents`, `received_cents`, `average_ticket_cents`, `cancelled_orders_count`, `refunded_cents` e `timezone`.
- Para o gráfico operacional, faltam uma série de pedidos por hora e a distinção entre `order_created_at` e o horário financeiro efetivamente usado pelo caixa. O denominador da média deve ser explicitado para dias sem venda e fusos diferentes.
- DNS/SSL e estado de instâncias WhatsApp não são verificados ao vivo nesta UI. A tela mantém os estados registrados pela API e não promove simulações a validações reais.
- A criação de empresa depende da confirmação conjunta de `company.id` e `admin_user` na resposta. Se o contrato mudar, o fluxo precisa ser ajustado antes de permitir repetição do envio.
- Rotas públicas da loja e login da loja são apenas links derivados de `slug`; disponibilidade e autorização continuam sob responsabilidade do backend.

## Ações deliberadamente não adicionadas

Não foram adicionadas ações de cobrar, emitir fatura, enviar mensagem, criar/desconectar instância, verificar DNS/SSL, alterar permissões em lote ou operar pedidos. Essas ações exigem contrato e regras de domínio que não estão presentes nos endpoints atuais.
