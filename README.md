# Replymesh — sistema de delivery

Este repositório contém somente o projeto compartilhado do Replymesh: backend, frontend do painel/PDV e serviços necessários para operar lojas de delivery multiempresa. Sites específicos de clientes, como ProLight, não fazem parte deste repositório.

## Visão geral

O Replymesh é uma aplicação multiempresa. A mesma plataforma atende várias lojas; cada empresa/site é separado por empresa, domínio e configurações próprias. Produtos, categorias, pedidos, clientes, caixa, entregas, motoboys, cupons, WhatsApp e PDV são tratados pelo backend e pelo frontend compartilhados.

## Estrutura deste snapshot

- `backend/rails-active`: cópia da aplicação Rails extraída do container que estava ativo na VPS.
- `backend/2r-api-location-forward`: outra cópia da fonte Rails mantida na VPS para desenvolvimento/deploy.
- `frontend/replymesh-stores-current`: build frontend atualmente apontado pelo release `current`, incluindo painel administrativo, PDV e loja pública.
- `frontend/master-ui-source`: código-fonte React/Vite não compilado do painel Master, com `src/`, contratos da API, testes e configuração de build. `node_modules` e `dist` não entram.
- `services/replymesh-api`: serviço Node auxiliar com schema e integração própria.
- `deploy/manifest.md`: origem e escopo do snapshot.

As duas pastas Rails foram preservadas porque representam fontes encontradas na VPS. Antes de novos deploys, compare-as e escolha uma fonte canônica; não presuma que são idênticas.

O frontend compilado é mantido apenas como referência do release publicado. O desenvolvimento do painel Master deve partir de `frontend/master-ui-source/src` e gerar um novo build somente no processo de publicação.

O funcionamento do frontend compartilhado entre todas as lojas está explicado em [`docs/FRONTEND-MULTIEMPRESA.md`](docs/FRONTEND-MULTIEMPRESA.md).

## Componentes em produção

### Backend Rails

O backend expõe a API `/api/v1` e concentra autenticação, empresas, usuários, produtos, categorias, pedidos, pagamentos, caixa, estoque, entregas, motoboys, relatórios, jogos/recompensas e integrações de WhatsApp.

### Frontend

O frontend é servido pelo Nginx a partir de uma release versionada. O link `current` aponta para a release publicada. O PDV e o painel administrativo usam a API e o banco compartilhados, respeitando a empresa autenticada.

### Evolution / WhatsApp

O serviço Evolution Go mantém as instâncias WhatsApp. O Replymesh conversa com ele por meio de `EvolutionGoClient`, provisiona webhooks e processa eventos pelo endpoint de Evolution. O fluxo geral é:

1. A empresa conecta ou configura uma instância WhatsApp.
2. O Replymesh registra/provisiona o webhook da instância.
3. A Evolution envia eventos de mensagens e status para o Replymesh.
4. O backend grava logs, atualiza pedidos e dispara mensagens de aceite, entrega e atendimento.
5. Jobs de recuperação verificam instâncias e tentam restabelecer estados quando permitido.

As chaves, URLs e números das instâncias ficam somente no ambiente da VPS. Nunca devem ser colocados no Git.

### Nginx e releases

O Nginx termina HTTPS, serve os arquivos estáticos e encaminha `/api` para o backend. Deploys devem criar uma nova pasta de release, validar os arquivos, apontar `current` e testar a aplicação antes de remover versões antigas.

## Fluxo seguro de alteração

1. Fazer backup da release atual e do banco separadamente.
2. Trabalhar em branch própria.
3. Alterar backend e frontend de forma compatível.
4. Rodar testes, lint e validação de assets.
5. Criar uma nova release, sem editar a release atualmente ativa.
6. Validar login, loja pública, PDV, criação de pedido, caixa, WhatsApp e fluxo de entrega.
7. Trocar `current` somente após os testes.
8. Monitorar logs e manter rollback para a release anterior.

## Dados que não entram no Git

Não versionar:

- `.env`, chaves Rails, tokens, senhas e credenciais de APIs;
- banco PostgreSQL e volumes persistentes;
- uploads de clientes e mídia privada;
- logs, caches, `node_modules` e artefatos temporários;
- arquivos específicos de empresas ou sites de clientes.

O banco, uploads e configurações secretas devem ter backups separados e protegidos.

## Desenvolvimento local

Use Ruby/Bundler e PostgreSQL compatíveis com `Gemfile.lock`. Configure as variáveis de ambiente a partir de um arquivo local não versionado, prepare o banco e execute a aplicação Rails. Para o frontend, instale as dependências do projeto de origem, gere o build e valide os assets em um ambiente de teste.

Não copie credenciais da VPS para o computador local. Use valores de teste e uma base de desenvolvimento separada.

## Observação importante

Este commit é um snapshot do estado publicado na VPS, não substitui um pipeline de CI/CD. Antes de usar o repositório como fonte oficial, faça uma comparação entre `backend/rails-active` e `backend/2r-api-location-forward`, escolha a versão canônica e documente o processo de build/deploy.

## Documentação operacional

O funcionamento detalhado do sistema de delivery está em [`docs/SISTEMA-DELIVERY.md`](docs/SISTEMA-DELIVERY.md). Esse documento explica o fluxo dos lanches, pedidos, opções de produtos, PDV, caixa, cozinha, motoboys, WhatsApp/Evolution, multiempresa, permissões, deploy, backups e diagnóstico.
