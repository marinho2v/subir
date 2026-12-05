# Frontend compartilhado do Replymesh/2R

## O frontend é o mesmo para todas as lojas

O Replymesh não possui um frontend React separado para cada cliente. A plataforma usa uma única aplicação frontend compartilhada para:

- loja pública;
- painel administrativo da loja;
- pedidos e cozinha;
- PDV/Balcão;
- caixa;
- estoque;
- motoboys e entregas;
- clientes, cupons, mesas e demais módulos.

Cada loja apresenta seus próprios dados porque o frontend identifica o domínio/empresa e chama a mesma API com o contexto correto. O código da interface é compartilhado; produtos, preços, imagens, pedidos, configurações e permissões ficam separados no backend.

## Como uma requisição funciona

```text
Domínio da loja
      ↓
Nginx serve a mesma release React
      ↓
Frontend identifica a empresa/domínio
      ↓
API Rails compartilhada em /api/v1
      ↓
Backend filtra dados pela empresa autenticada
      ↓
Resposta da loja correta
```

Exemplo: duas lojas podem usar o mesmo arquivo React para abrir a tela de produtos. A primeira recebe os produtos da empresa A e a segunda recebe os produtos da empresa B porque a API aplica o contexto da empresa, não porque existe outro frontend.

## Onde está o frontend publicado

Na VPS, o frontend compartilhado publicado fica em:

```text
/var/www/replymesh-stores/current
```

Esse caminho é um link para uma release versionada em:

```text
/var/www/replymesh-stores/releases/
```

No Git, a cópia do build atualmente publicado está em:

```text
frontend/replymesh-stores-current
```

Esse diretório contém os assets compilados usados pelo navegador. Ele foi incluído para referência, rollback e conferência da versão que estava publicada.

## Código-fonte React encontrado

O código-fonte React encontrado no disco local é o painel Master:

```text
frontend/master-ui-source
```

Ele contém `src/`, `package.json`, `vite.config.js` e testes.

Esse painel é diferente do frontend compartilhado da loja/PDV.

## Código-fonte da loja/PDV

Até esta busca, o código-fonte Vite/React original da loja/PDV não foi encontrado. Foram localizados somente os builds compilados e releases, sem `src/`, `package.json` ou `vite.config.js` correspondentes à loja.

Por isso, não se deve tratar `frontend/replymesh-stores-current` como código-fonte. Ele é um artefato de publicação. Para desenvolvimento correto da loja/PDV, ainda é necessário localizar o projeto original Vite/React.

## Regra para alterações

Não criar um frontend separado para cada cliente. A alteração deve ser feita no projeto compartilhado e testada em uma empresa de homologação antes de publicar para todas as lojas.

Ao alterar o frontend compartilhado, validar pelo menos:

1. loja pública;
2. login;
3. catálogo e opções;
4. checkout;
5. painel de pedidos;
6. PDV e caixa;
7. motoboy e entrega;
8. permissões de outra empresa.

Uma mudança visual ou de regra no frontend compartilhado pode afetar todos os sites Replymesh, mesmo que o teste tenha sido feito em apenas uma loja.
