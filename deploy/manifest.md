# Snapshot de implantação

- Host de origem: srv1667063
- Frontend principal: `/var/www/replymesh-stores/current`
- Backend ativo: container `replymesh-2r-api-staging`
- Serviço auxiliar: `/opt/replymesh-api`
- Somente o projeto compartilhado Replymesh foi incluído.
- Sites específicos de clientes, banco de dados, volumes persistentes, uploads e segredos: mantidos fora do Git.
- Snapshot criado a partir do estado publicado na VPS
