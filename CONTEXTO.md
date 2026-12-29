# CONTEXTO — ORST Finanças (`orst-financas`)

> Atualize este arquivo a cada mudança estrutural. Repositório público: nada de dados do trabalho nem segredos.

- **Endereço:** `orst-hub.web.app/financas.html`, publicado pelo `orst-hub`.
- **Dados:** Firestore do projeto `orst-hub`, em `users/{uid}/`: `lancamentos`, `contas`, `categorias`, `bancos-custom`, `parceladas`, `apagar`, `receber`, `investimentos`, `ativos`, `passivos`, `metas-fin`, `fixos`, `orcamento`.
- **Regras do banco:** `firestore.rules` no `orst-hub`.

## Decisões

| Data | Decisão |
|---|---|
| 28/12/2026 | Separado do `index.html` do `orst-hub` (v84). O histórico anterior está lá. Banco, login e dados continuam os mesmos |
| 28/12/2026 | O app antigo deste repositório está no ramo `versao-antiga`; o `index.html` só leva para o endereço oficial |
| 28/12/2026 | Conserto: totais de Parceladas voltaram a aparecer |
| 29/12/2026 | Entraram aqui as correções da v86 do Hub: `vNum()` (na `orst-base.js`) lê valores gravados como texto; tudo conta nos totais e só sai o que a Bruna escolher (`finReservas2`, `finSemTransf`); Conferência do ano e do mês |
