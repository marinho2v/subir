# Documentação operacional do Replymesh

Esta documentação descreve o funcionamento do sistema de delivery existente no snapshot da VPS. O projeto é multiempresa: o mesmo backend e frontend atendem várias lojas, isolando os dados por empresa, domínio, usuário e configurações da loja.

## 1. Visão do fluxo completo

```text
Cliente abre a loja
        ↓
Catálogo, categorias e opções de produtos
        ↓
Carrinho e checkout
        ↓
Pedido + pagamento
        ↓
Painel da loja / cozinha / PDV
        ↓
Preparação e mudança de status
        ↓
Motoboy ou retirada
        ↓
Entrega concluída + mensagens WhatsApp
```

O navegador não deve acessar o banco diretamente para operações comerciais. A loja pública e o painel chamam a API Rails; o backend valida empresa, usuário, permissões, estoque, pagamento e status antes de gravar.

## 2. Loja pública do cliente

As rotas públicas carregam a loja por domínio ou identificador da empresa. O catálogo é composto por categorias, produtos, imagens, banners, horários, zonas de entrega e promoções.

Principais operações públicas:

- consultar dados da loja e horário de funcionamento;
- listar menu, categorias e produtos;
- abrir detalhes de um produto;
- selecionar grupos de opções e adicionais;
- calcular subtotal, entrega, desconto e total;
- cadastrar/consultar cliente e endereço;
- validar cupom;
- criar pedido;
- escolher pagamento, incluindo PIX quando habilitado;
- acompanhar pedido e mensagens de status;
- consultar jogos, roleta e promoções quando a empresa tiver esses recursos ativos.

O catálogo de uma empresa não deve ser copiado para outra. Produtos, preços, disponibilidade, opções e imagens pertencem à empresa correspondente.

## 3. Produtos e opções

Um produto pode ser simples ou possuir grupos de opções. Cada grupo informa se é obrigatório, quantas escolhas são permitidas e quais itens podem ser selecionados.

Exemplo de montagem de produto:

1. Cliente abre o produto.
2. Frontend carrega grupos de opções.
3. Cliente escolhe tamanho, acompanhamento e adicionais.
4. O frontend mostra o preço atualizado.
5. O backend valida novamente as escolhas no checkout.
6. O pedido grava os itens, opções, observações, preços e totais.

O preço enviado pelo navegador não é uma fonte de confiança. O backend deve recalcular valores com base no cadastro atual da empresa.

## 4. Pedido e ciclo de status

O pedido possui status operacional, status de pagamento e status de entrega separados.

### Status operacional

`pending` → recebido e aguardando tratamento.

`accepted` → aceito pela loja.

`preparing` → em preparação.

`ready` → pronto para retirada ou envio.

`out_for_delivery` → saiu para entrega.

`completed` → concluído.

`cancelled` → cancelado.

### Status de pagamento

`not_required`, `pending_payment`, `paid`, `failed`, `expired`, `refunded` e `cancelled`.

### Status de entrega

`pending`, `assigned`, `on_the_way`, `delivered` e `cancelled`.

O painel deve mudar o status conforme a operação real. A conclusão da entrega não deve ser confundida com a confirmação do pagamento.

## 5. Painel administrativo da loja

O usuário da loja acessa somente os recursos permitidos para sua empresa e função.

Módulos principais:

- dashboard e indicadores;
- pedidos e acompanhamento da cozinha;
- PDV/Balcão;
- produtos, categorias e grupos de opções;
- estoque e movimentações;
- clientes e endereços;
- caixa, entradas, saídas e fechamento;
- mesas, QR Code e sessões de mesa;
- zonas e taxas de entrega;
- motoboys e ajustes financeiros;
- cupons, banners e horários;
- relatórios;
- usuários e funcionários;
- WhatsApp, templates e logs;
- marketing, recuperação de vendas e assistente de IA;
- jogos, recompensas e roleta, quando habilitados.

## 6. PDV e caixa

O PDV registra vendas presenciais sem depender do checkout público.

Fluxo recomendado:

1. Abrir uma sessão de caixa com o valor inicial.
2. Selecionar produtos, opções e quantidade.
3. Associar cliente opcionalmente.
4. Aplicar desconto quando autorizado.
5. Selecionar dinheiro, PIX ou cartão.
6. Informar valor recebido quando for dinheiro.
7. Finalizar a venda pela API de PDV.
8. Conferir a venda no histórico e no movimento do caixa.
9. Fechar o caixa informando o valor contado.

O fechamento deve ser feito pelo painel com conferência dos movimentos. Não apagar registros diretamente no banco para corrigir testes; usar cancelamento, estorno ou ajuste autorizado para manter rastreabilidade.

## 7. Entregas e motoboys

O pedido pode ser retirado no local ou encaminhado para entrega. A loja associa um motoboy, acompanha a rota e registra o encerramento.

Fluxo:

1. Pedido fica pronto.
2. Loja atribui o motoboy.
3. Entrega passa para `assigned`.
4. Motoboy inicia e passa para `on_the_way`.
5. Motoboy confirma e passa para `delivered`.
6. Loja confere pagamento, taxa e histórico.

O aplicativo/área do motoboy possui autenticação própria, lista de pedidos, início de rota, conclusão e histórico. Ajustes financeiros de motoboy ficam separados dos movimentos gerais do caixa.

## 8. WhatsApp e Evolution Go

O Replymesh usa a Evolution Go como serviço de instâncias WhatsApp. A API Rails mantém a relação entre empresa, instância, webhook, templates e logs.

### Fluxo de conexão

1. Administrador ou loja cria/garante a instância.
2. A Evolution fornece QR Code e estado da conexão.
3. Usuário lê o QR Code no WhatsApp.
4. Replymesh consulta status e grava a instância vinculada à empresa.
5. O webhook é configurado para receber mensagens e eventos.

### Fluxo de mensagens

- Evolution envia o evento para o webhook Rails.
- O backend identifica a instância e a empresa.
- A mensagem é registrada nos logs.
- O sistema pode atualizar pedido, atendimento ou notificação.
- Mensagens automáticas usam templates e regras da empresa.

Integrações importantes:

- mensagens recebidas;
- localização;
- aceite e atualização de pedido;
- atribuição de motoboy;
- conclusão de entrega;
- marketing e recuperação de vendas;
- teste de envio;
- logs de WhatsApp.

Quando o WhatsApp parar de enviar, verificar nesta ordem: instância conectada, número correto, API key da Evolution, webhook configurado, logs Rails e logs da Evolution. Nunca colocar API keys no código ou no Git.

## 9. Multiempresa e permissões

O sistema é compartilhado, mas os dados comerciais são isolados por empresa. Toda alteração precisa preservar:

- empresa da sessão autenticada;
- domínio/site da loja;
- permissões do usuário;
- recursos habilitados no plano;
- associação de produtos, pedidos e clientes à empresa.

O perfil master pode administrar empresas, planos, domínios, recursos, usuários, WhatsApp e configurações globais. O perfil da loja opera somente os dados da própria empresa.

## 10. Arquitetura técnica atual

### Backend

Aplicação Ruby on Rails com API versionada em `/api/v1`, PostgreSQL, jobs e integrações externas. O código possui controllers separados para `public`, `store`, `master`, `motoboy`, `auth` e `webhooks`.

### Frontend

Build estático servido pelo Nginx. O frontend contém loja pública, painel, PDV, caixa, pedidos, cozinha e módulos de gestão. Releases ficam em pastas versionadas; `current` aponta para a release ativa.

### Infraestrutura

- Nginx: HTTPS, arquivos estáticos e proxy da API.
- Container Rails: API do Replymesh.
- Evolution Go: instâncias e mensagens WhatsApp.
- PostgreSQL: dados persistentes.
- Armazenamento de mídia: imagens e arquivos, conforme configuração da aplicação.

## 11. Deploy seguro

O deploy deve seguir este fluxo:

1. Criar branch e revisar alterações.
2. Rodar testes e validações.
3. Fazer backup do banco e da release atual.
4. Construir a imagem/backend e o frontend.
5. Criar nova pasta de release.
6. Publicar arquivos e validar permissões.
7. Atualizar o apontamento `current`.
8. Reiniciar/recarregar somente os serviços necessários.
9. Testar login, loja, pedido, PDV, caixa, WhatsApp e entrega.
10. Monitorar logs e manter rollback.

Não editar diretamente a release ativa como primeira opção. Alterações rápidas devem ser copiadas para uma nova release e documentadas.

## 12. Backups e recuperação

São necessários backups separados para:

- banco PostgreSQL;
- uploads e mídia;
- arquivos de ambiente e secrets, em local protegido;
- releases anteriores;
- configurações do Nginx e Docker.

O Git guarda código e documentação, não substitui backup do banco nem dos uploads.

## 13. Diagnóstico rápido

### Site não abre

Verificar Nginx, validade do bundle frontend, apontamento `current`, console do navegador e resposta da API.

### Login funciona, mas dados não aparecem

Verificar empresa/domínio, token, resposta `/api/v1`, permissões e logs Rails.

### PDV não finaliza venda

Verificar sessão autenticada, caixa aberto, payload, permissão do usuário e resposta de `POST /api/v1/store/pos/sale`.

### Pedido não chega no painel

Verificar criação pública, status, empresa, polling/realtime do frontend e logs da API.

### WhatsApp não envia

Verificar instância, QR Code/status, API key, webhook, Evolution Go e logs Rails.

### Deploy causou tela branca

Voltar o apontamento `current` para a release anterior, limpar cache quando necessário, verificar imports dos bundles e só então corrigir a release nova.

## 14. Regra de segurança

Nunca publicar no Git: tokens, senhas, chaves privadas, `master.key`, credenciais Rails, dados de clientes, banco, logs com telefone/mensagem ou arquivos privados de empresas.
