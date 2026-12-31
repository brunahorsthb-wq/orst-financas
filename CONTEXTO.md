# CONTEXTO — ORST Finanças (`orst-financas`)

> Atualize este arquivo a cada mudança estrutural. Repositório público: nada de dados do trabalho nem segredos.

- **Endereço próprio:** `orst-financas.web.app` (Hosting do projeto Firebase `orst-financas`). O antigo, `orst-hub.web.app/financas.html`, segue no ar até a virada.
- **Publicar no endereço próprio:** subir `VERSAO` em `publicar/montar.js`; `node publicar/montar.js`; teste: `npx firebase-tools hosting:channel:deploy teste --project orst-financas`; oficial, depois do "pode publicar": `npx firebase-tools deploy --only hosting --project orst-financas`.
- **Atenção:** o banco continua no projeto `orst-hub`. O projeto `orst-financas` só hospeda o site; nunca apagar o `orst-hub`.
- **Dados:** Firestore do projeto `orst-hub`, em `users/{uid}/`: `lancamentos`, `contas`, `categorias`, `bancos-custom`, `parceladas`, `apagar`, `receber`, `investimentos`, `ativos`, `passivos`, `metas-fin`, `fixos`, `orcamento`, `cartoes` (`nome`, `chave`, `vence` = dia do vencimento, `fecha` = último dia de compra que entra na fatura; 0 = mês normal).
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
| 31/12/2026 | **Separado do Hub de vez:** os arquivos comuns foram copiados para `publicar/base/`. O Hub não é mais lido nem alterado |
| 31/12/2026 | **Corte em 01/12/2026** (`LIGA.CORTE` em `proprio-liga.js`): as regras novas só valem para lançamentos desta data em diante. Meses anteriores não mudam de número |
| 31/12/2026 | **O lançamento é o centro.** Compra no crédito não sai da conta; quem sai é o pagamento da fatura (`fatura`, `fatDe`, `fatAte`; categoria "Pagamento de fatura"), que não conta como gasto. Pagar, receber e parcela viram lançamento com `origem`; excluir o lançamento reabre a conta ou a parcela |
| 31/12/2026 | **Investimento ligado a categoria** (`investimentos`: `cat`, `base`, `desde`): valor = base + saídas − entradas da categoria. A categoria aparece como "Guardado", fora dos gastos e das entradas. Metas podem seguir um investimento (`cat` = `inv:<id>`). Patrimônio soma contas e investimentos e desconta faturas e parcelas; cada linha pode ser desmarcada (`users.finPat`) |
| 31/12/2026 | **Avaliação do mês, previsão e sugestões** (`proprio-avalia.js`): só leitura. Nota pela sobra (20% Ótimo, 10% Bom, 0% Atenção, negativo Alerta); compara com a média dos até 3 meses anteriores com lançamentos |
| 31/12/2026 | **Importar extrato é o caminho principal; lançar à mão é a segunda opção** e abre em Dinheiro. Aceita CSV e OFX, com conferência antes de gravar. `lancamentos.extId` impede repetição. Banco com colunas desconhecidas: a pessoa mostra quais são e o aparelho lembra. O arquivo não é guardado |
| 31/12/2026 | **Visual da marca** (`proprio-tela.js`, `proprio-visual.js`, `proprio.css`): faixa com a espiral, ícones de linha, Dashboard com os 4 quadros e os gráficos originais, centavos em todas as telas |
| 31/12/2026 | Consertos: data de hoje pelo relógio do aparelho; parcela do dia 31 em mês curto e centavos na última parcela; o login espera a página carregar inteira; editar não troca mais sozinho forma ou banco fora da lista |
| 31/12/2026 | **Entre meus bancos** (`proprio-transf.js`): cada transferência grava saída e entrada com o mesmo `lancamentos.transf`; mexe nos saldos e não conta como ganho nem gasto. Aceita vários destinos; excluir tira as duas pontas. Na importação, a segunda ponta é reconhecida pelo valor e pela data (até 3 dias). A transferência antiga da tela Contas foi escondida |
| 31/12/2026 | **"Lançar o mês" virou "Fixos do mês"** (`proprio-fixos.js`): a receber, a pagar e parcelas ficam só nas telas próprias, com o aviso "parece já lançado" nas janelas de pagar e receber. Os fixos já lançados para o ano são reconhecidos nos lançamentos (3 meses futuros ou 6 no ano, no máximo cerca de 1 por mês, sem parcelamento, transferência nem fatura). Só leitura, e não aparecem como sugestão de fixo novo |
| 31/12/2026 | **Visão anual em abas** (`proprio-anual.js`): totais sempre no alto e nove abas, uma por gráfico ou quadro; no celular vira uma lista de escolha. Nada foi tirado |
