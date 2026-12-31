# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Leia primeiro o `CONTEXTO.md` e, no `orst-docs`, o `PADROES.md`. Fale com a Bruna em português simples.

- **Um arquivo só:** `financas.html` (HTML e JavaScript puro, sem build). Login, `DB`, janelas, datas e visual vêm do `orst-base.js` e
  `orst-base.css`. Desde 31/12/2026 o endereço próprio usa a cópia de `publicar/base/`; o Hub não é alterado.
- **Endereço próprio (`orst-financas.web.app`):** montado por `node publicar/montar.js`, sem depender do `orst-hub` ao lado. A cópia dos arquivos comuns fica em `publicar/base/`; o que é só do Finanças fica em `publicar/extras/`. O `financas.html` só muda para conserto que também valha para o Hub.
- **Testar no PC:** com as pastas dos repositórios lado a lado, abrir `ABRIR TESTE.bat` do `orst-hub`.
- **Publicar:** push aqui não publica na hora. O workflow "Site unificado ORST" do `orst-hub` busca o ramo `teste` ou `main`.
  O oficial confere de hora em hora; o teste precisa de push no `teste` do Hub ou "Run workflow" nesse ramo.
  `main` só depois do "pode publicar" da Bruna.
- **`DB` não lança erro:** `save` devolve `null`, `update` e `delete` devolvem `false`, `getAll` devolve `[]`. Confira antes de avisar sucesso.
- **Coleção nova:** incluir em `COLS_HUB` no `orst-backup.js` do Hub, senão fica fora do backup. Nunca renomear nem apagar coleção.
- O Assistente (`sis-ia`) está escondido nos menus e abre em `financas.html#ia`. Outras âncoras: `#novo` e `#f-<tela>`.
