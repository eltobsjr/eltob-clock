---
tipo: estado
atualizado: 2026-12-12
ultimo-devtrack: "2026-12-12 - Vidro nos outros indicadores"
---

# Estado — EltobClock

## Agora
- `main` com v1.2.0 ainda não lançada: widgets da área de trabalho, laboratório do relógio, layout vertical com **relógio em anel** e **popup em blocos de vidro** (bloco de hora em gradiente, curva de temperatura no clima, cartões de vidro, menu compacto). Tudo **mergeado e enviado** ao `origin/main` em 2026-12-11.
- Extensão instalada = `src/` da `main` (conferido com `cmp`). Falta sair e entrar na sessão para carregar o anel, o popup e a barra lateral.
- A barra lateral do dono (`~/tools/sistema/barra-lateral`, fora deste repo) foi refeita em ilhas e o container "⋯" abre no clique; ver o README de lá.
- Worktrees `anel-barra` e `popup-vidro` e as branches `feat/anel-barra-vertical` e `feat/popup-blocos-vidro` estão mergeadas e foram mantidas (sem apagar).

## Próximo passo
O vidro dos outros indicadores foi **aplicado e igualado ao desenho em 2026-12-12** (moldura global, caixa alta, ícones vetorizados, Celular em blocos, patch do Vitals em `~/tools/sistema/barra-lateral/vitals-vidro/`, Área de Transferência com a correção do histórico); o que ainda difere está no artefato "Roadmap: popups em vidro". Aplicado antes: **aplicado em 2026-12-12** (Claude Usage, Nitro, WhatsApp, Celular, Área de Transferência, e Vitals/Configurações rápidas/Cafeína via `eltob-shell`); falta o dono conferir depois do login. Antes: Depois do login, conferir a barra, o anel e o popup de verdade. Em seguida, o dono pediu um design de vidro para os popups do Nitro, Claude Usage, WhatsApp Bridge e dos outros indicadores (artefato primeiro, depois aplicar).

## Bloqueios e dependências
- Push e merge: só com OK explícito do dono (dado em 2026-12-11 para esta leva; vale a mesma regra daqui para frente).
- A conferência visual depende de sair e entrar na sessão (Wayland).

## Pendências abertas
- Conferir o clima de Picos na barra, no popup e no painel (se aparecer outra cidade, investigar).
- Rodar `tools/release-publish.sh` só depois de conferir (veio do upstream).
- Barra: modo enxuto, ponto de atenção no "⋯", ícone de grade de origem desconhecida e os 3 monitores (o teste cobriu um).

## Fatos voláteis
- Backup dos indicadores antes do vidro: `~/tools/sistema/barra-lateral/backup-indicadores-20261212-antes-vidro/`; rig de capturas: `~/tools/sistema/barra-lateral/teste-isolado/rig-popups.sh` (em 2026-12).
- Backups da extensão antes das mudanças de 2026-12-11: `~/tools/sistema/barra-lateral/backup-clock-20261211-ring/` e `backup-clock-20261211-popup/` (popup, clima, estilo e schema).
- O padrão de `popup-col3` agora termina em `actions|compact`; quem já gravou a chave no dconf não é afetado (em 2026-12).
- O push neste ambiente exige SSH: `git -c url."git@github.com:".insteadOf="https://github.com/" push origin main` (o `origin` está em HTTPS e não há credencial HTTPS) (em 2026-12).
- Testes passando em 2026-12-11 na `main`: node (clockfmt, layoutlogic, timerlogic, vertical 7, sparkline 5, widgetlogic), `validate.sh` e `nested-smoke-test.sh`.
- Teste da barra sem tocar na sessão: `~/tools/sistema/barra-lateral/teste-isolado/rig.sh <pasta>` (2026-12).
- `Clutter.DragAction`/`ClickAction` não existem neste GNOME; arrasto e clique são manuais (2026-11).
- O St não entende `currentColor` em borda e fundo (2026-11).
- Picos usa local avulso por coordenadas (-7.0769, -41.4669) (2026-11).
- Capturas com o fundo do dono: `EC_SHOT_BG=~/.config/background EC_SHOT_DIR=<pasta> tools/nested-smoke-test.sh`.
- Fonte: `devtrack/2026-12-11.md`.
