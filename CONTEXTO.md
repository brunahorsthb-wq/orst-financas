# CONTEXTO — ORST Finanças (`orst-financas`)

> Atualize este arquivo a cada mudança estrutural. Repositório público: nada de dados do trabalho nem segredos.

- **Endereço próprio:** `orst-financas.web.app` (Hosting do projeto Firebase `orst-financas`). O antigo, `orst-hub.web.app/financas.html`, segue no ar até a virada.
- **Publicar no endereço próprio:** com o `orst-hub` na pasta ao lado, subir `VERSAO` em `publicar/montar.js`; `node publicar/montar.js`; teste: `npx firebase-tools hosting:channel:deploy teste --project orst-financas`; oficial, depois do "pode publicar": `npx firebase-tools deploy --only hosting --project orst-financas`.
- **Atenção:** o banco continua no projeto `orst-hub`. O projeto `orst-financas` só hospeda o site; nunca apagar o `orst-hub`.
- **Dados:** Firestore do projeto `orst-hub`, em `users/{uid}/`: `lancamentos`, `contas`, `categorias`, `bancos-custom`, `parceladas`, `apagar`, `receber`, `investimentos`, `ativos`, `passivos`, `metas-fin`, `fixos`, `orcamento`, `cartoes` (`nome`, `chave`, `fecha` = último dia de compra que entra na fatura; 0 = mês normal).
- **Regras do banco:** `firestore.rules` no `orst-hub`.

## Decisões

| Data | Decisão |
|---|---|
| 28/12/2026 | Separado do `index.html` do `orst-hub` (v84). O histórico anterior está lá. Banco, login e dados continuam os mesmos |
| 28/12/2026 | O app antigo deste repositório está no ramo `versao-antiga`; o `index.html` só leva para o endereço oficial |
| 28/12/2026 | Conserto: totais de Parceladas voltaram a aparecer |
| 29/12/2026 | Entraram aqui as correções da v86 do Hub: `vNum()` (na `orst-base.js`) lê valores gravados como texto; tudo conta nos totais e só sai o que a Bruna escolher (`finReservas2`, `finSemTransf`); Conferência do ano e do mês |
| 30/12/2026 | O Hub vai acabar: cada app no próprio endereço, ligados pelo `orst-docs`. Finanças publicado em `orst-financas.web.app` com login e perfil próprios e a cópia automática semanal (antes só rodava na tela inicial do Hub). Ícone próprio com "FINANÇAS" em `publicar/icones`. Mesmo login, banco e dados; o `financas.html` não mudou |
| 30/12/2026 | Camada própria em `publicar/extras` (não vai para o Hub): saldo em destaque, contas a vencer em 7 dias, menu de baixo novo, esconder valores, atalhos no ícone, uso sem internet, senha errada em português e lembrete do Drive só para admin |
| 30/12/2026 | Sem internet: o Firestore guarda uma cópia no aparelho (`proprio-base.js`). Só o `financas.html` liga a cópia: a tela de login não pode, porque uma aba parada nela faz as outras lerem vazio. Sair apaga a cópia; com alteração pendente, pede confirmação. O backup só aceita dados lidos da nuvem |
| 30/12/2026 | O convite "Instalar app" não aparece na tela de login: em celular ele cobria a senha e o botão "Entrar" |
| 30/12/2026 | Lançamentos (só no endereço próprio, `proprio-lanc.js`, que substitui a `renderLanc()`): filtros de forma e banco, lista por forma com totais ou por data. Crédito com dia de fechamento soma a fatura (do dia seguinte ao fechamento anterior até o fechamento do mês escolhido); o resto soma o mês. Entrada no cartão conta como estorno. Crédito sem banco (parcelas de "Lançar o mês") fica fora da fatura e a tela avisa. `cartoes` entra no backup deste site; o backup do Hub não a conhece |
