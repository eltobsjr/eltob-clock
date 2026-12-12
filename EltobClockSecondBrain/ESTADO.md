---
tipo: estado
atualizado: 2026-12-11
ultimo-devtrack: "2026-12-11"
---

# Estado — EltobClock

## Agora
- `main` com v1.2.0 ainda não lançada (widgets da área de trabalho, laboratório do relógio e layout vertical `ededad1`), **sem push**.
- Branch `feat/anel-barra-vertical` (commits `5aac439` e `48adf2e` do changelog, worktree em `.worktrees/anel-barra`): relógio em anel de segundos no painel lateral, sem borda, mesma posição. **Sem merge.** Os 3 arquivos já estão copiados na extensão instalada, então **a instalada ≠ `src/` da `main`** até o merge.
- A barra lateral do dono (`~/tools/sistema/barra-lateral`, fora deste repo) foi refeita em ilhas e o container "⋯" abre no clique; ver o README de lá. Nada disso foi carregado na sessão real: falta sair e entrar.
- O popup novo do relógio ("blocos de vidro" com a curva de temperatura) existe só como protótipo.

## Próximo passo
Depois do login, conferir a barra e o anel. Se o anel estiver bom, pedir o OK de merge da branch. Depois ler `src/popup.js` e aplicar o popup de blocos de vidro (CSS primeiro, layout depois).

## Bloqueios e dependências
- Push e merge: só com OK explícito do dono.
- A conferência visual depende de sair e entrar na sessão (Wayland).

## Pendências abertas
- Conferir o clima de Picos na barra, no popup e no painel (se aparecer outra cidade, investigar).
- Rodar `tools/release-publish.sh` só depois de conferir (veio do upstream).
- Barra: modo enxuto, ponto de atenção no "⋯", ícone de grade de origem desconhecida e os 3 monitores (o teste cobriu um).

## Fatos voláteis
- Extensão instalada difere do `src/` da `main`: tem `ringclock.js` e as versões do branch de `barcomposer.js` e `vertical.js` (em 2026-12). Backup do anterior: `~/tools/sistema/barra-lateral/backup-clock-20261211-ring/`.
- Testes passando em 2026-12-11 no branch: node (clockfmt, layoutlogic, timerlogic, vertical 7, widgetlogic), `validate.sh` e `nested-smoke-test.sh`.
- Teste da barra sem tocar na sessão: `~/tools/sistema/barra-lateral/teste-isolado/rig.sh <pasta>` (2026-12).
- `Clutter.DragAction`/`ClickAction` não existem neste GNOME; arrasto e clique são manuais (2026-11).
- O St não entende `currentColor` em borda e fundo (2026-11).
- Picos usa local avulso por coordenadas (-7.0769, -41.4669) (2026-11).
- Capturas com o fundo do dono: `EC_SHOT_BG=~/.config/background EC_SHOT_DIR=<pasta> tools/nested-smoke-test.sh`.
- Fonte: `devtrack/2026-12-11.md`.
