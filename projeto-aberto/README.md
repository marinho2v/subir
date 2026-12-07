# Replymesh Delivery — código-fonte aberto

Esta pasta contém o código-fonte React/Vite do Replymesh Delivery encontrado nas cópias locais do projeto, separado da build compilada usada em produção.

## Conteúdo

- `replymesh/frontend/store-template`: loja pública, painel administrativo da empresa, PDV, caixa, pedidos, produtos, carrinho, motoboy e componentes compartilhados.
- `replymesh/frontend/replymesh-frontend`: frontend do painel Master da plataforma.
- `replymesh/backend/replymesh-api`: backend Rails correspondente, sem credenciais, banco local ou arquivos de ambiente reais.

## Pontos importantes

- O PDV está em `replymesh/frontend/store-template/src/pages/admin/PosSale.jsx`.
- A loja pública começa em `replymesh/frontend/store-template/src/pages/public`.
- O painel da empresa fica em `replymesh/frontend/store-template/src/pages/admin`.
- O roteamento e a inicialização ficam em `src/app`, `src/router` ou `src/main.jsx`, conforme o módulo.
- O sistema é multiempresa: o mesmo frontend atende lojas diferentes, e a empresa é resolvida pelo domínio/slug e pela API.
- As pastas `dist`, `build`, `node_modules`, dados locais, logs, credenciais e `.env.local` não fazem parte deste pacote.

## Como trabalhar

1. Entre no módulo desejado.
2. Instale as dependências com `npm install`.
3. Copie o arquivo `.env.example` para `.env.local` e preencha apenas os valores do ambiente de desenvolvimento.
4. Rode `npm run dev` para desenvolvimento.
5. Rode `npm run build` somente depois de validar as alterações.

Nunca coloque tokens, senhas, chaves SSH, credenciais da Evolution, Mercado Pago ou banco no Git.

## Origem verificada

O código foi recuperado de `/run/media/marinho/conteudo/replymesh-dev/replymesh`, que possui histórico Git e os módulos completos de loja, painel e PDV. Cópias equivalentes também foram encontradas em `sas replymesh` e nos backups locais.
