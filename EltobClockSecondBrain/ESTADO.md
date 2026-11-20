---
tipo: estado
atualizado: 2026-11-20
ultimo-devtrack: "2026-11-20"
---

# Estado — EltobClock

## Agora
- `main` no commit `438f4b2` (local, sem push): v1.2.0 não lançada, com laboratório do relógio **e widgets da área de trabalho** (relógio, data, timer, cronômetro, clima; 6 estilos, inclusive ASCII).
- Extensão instalada em `~/.local/share/gnome-shell/extensions/eltob-clock@eltobsjr.gmail.com` já com os widgets, mas **só carrega depois de sair e entrar na sessão** (Wayland).
- O trabalho do Codex (branch `feat/desktop-clock-widget`, commit `e95b4b1`) foi desfeito na instalação; a branch e o worktree continuam existindo.

## Próximo passo
Sair e entrar na sessão, conferir os widgets no fundo real e ajustar o estilo ASCII (opacidade do pontilhado, espaçamento).

## Bloqueios e dependências
- Push/merge: só com OK explícito do dono.
- Decisão do dono: apagar ou manter a branch/worktree do Codex.

## Pendências abertas
- Revisar e publicar as capturas com o fundo real (`EC_SHOT_BG=~/.config/background EC_SHOT_DIR=<pasta> tools/nested-smoke-test.sh`).
- Rodar `tools/release-publish.sh` só depois de conferir (veio do upstream).

## Fatos voláteis
- `Clutter.DragAction`/`ClickAction` não existem neste GNOME: arrasto e clique dos widgets são manuais (verificado em 2026-11-20).
- O St não entende `currentColor` em borda e fundo (verificado em 2026-11-20).
- Testes: node (clockfmt 10, layoutlogic 13, timerlogic 9, widgetlogic 7), `prefs-test.sh`, `validate.sh` e `nested-smoke-test.sh` passando em 2026-11-20.
- Fonte: `devtrack/2026-11-20.md`.
