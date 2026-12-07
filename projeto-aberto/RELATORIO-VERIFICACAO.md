# Relatório de verificação do projeto aberto

## Resultado

Foi encontrado código-fonte real, e não somente arquivos compilados.

## Evidências

- `store-template/package.json`
- `store-template/vite.config.js`
- `store-template/src/main.jsx`
- `store-template/src/pages/admin/PosSale.jsx`
- `store-template/src/pages/public/Home.jsx`
- `store-template/src/pages/public/Cart.jsx`
- `store-template/src/components/layout/AdminLayout.jsx`
- `store-template/src/components/layout/PublicLayout.jsx`
- `replymesh-frontend/package.json`
- `replymesh-frontend/src/main.jsx`
- `replymesh-api/app`

## O que foi copiado

- Frontend da loja e painel da empresa: código React/Vite completo.
- Frontend Master: código React/Vite completo.
- Backend Rails: código da aplicação, migrations, rotas e serviços, sem dados privados.

## O que foi excluído por segurança

- `.env.local` e demais arquivos de ambiente reais.
- `config/credentials.yml.enc` e `.kamal/secrets`.
- `node_modules`, `dist`, `build` e `vendor/bundle`.
- bancos locais, logs, uploads e dados temporários.

## Cópias pesquisadas

- `/run/media/marinho/conteudo/replymesh-dev`
- `/run/media/marinho/conteudo/replymesh-local-backups/backup-before-dev-sync-20260617-190355/files`
- `/run/media/marinho/conteudo/sas replymesh`
- `/run/media/marinho/conteudo/replymesh clientes/REPLYMESH`

As cópias confirmaram a existência do mesmo núcleo de código. A origem escolhida para o pacote foi `replymesh-dev/replymesh`, por ser um repositório Git com histórico e estrutura completa.
