---
tipo: estado
atualizado: 2026-11-20
ultimo-devtrack: "2026-11-20"
---

# Estado — EltobClock

## Agora
- `main` limpa, **sem push**: v1.2.0 não lançada, com laboratório do relógio e **widgets da área de trabalho** (painel ASCII de hora, data e clima como padrão; relógio, data, timer, cronômetro e clima; 6 estilos).
- Clima fixo em **Picos, PI** (local avulso por coordenadas em `org.gnome.shell.weather`); localização automática desligada, inclusive como padrão da extensão.
- Widget padrão no canto superior esquerdo (x=3, y=6, em % da tela); a posição arrastada persiste entre logins.
- Extensão instalada em `~/.local/share/gnome-shell/extensions/eltob-clock@eltobsjr.gmail.com`, igual ao `src/`. O dono vai reiniciar o PC para carregá-la.
- Branch e worktree do Codex foram apagados; só existe a `main`.

## Próximo passo
Depois do login: conferir os widgets no fundo real e o clima de Picos (barra, popup e painel). Ajustar o ASCII se o pontilhado `░░` ficar fraco ou o tamanho ruim.

## Bloqueios e dependências
- Push/merge: só com OK explícito do dono.

## Pendências abertas
- Conferir o clima de Picos na barra, no popup e no painel (se aparecer outra cidade, investigar).
- Rodar `tools/release-publish.sh` só depois de conferir (veio do upstream).

## Fatos voláteis
- `Clutter.DragAction`/`ClickAction` não existem neste GNOME: arrasto e clique dos widgets são manuais (2026-11-20).
- O St não entende `currentColor` em borda e fundo (2026-11-20).
- Picos não está no banco do libgweather por nome; usa-se local avulso com coordenadas (-7.0769, -41.4669) (2026-11-20).
- Capturas com o fundo do dono: `EC_SHOT_BG=~/.config/background EC_SHOT_DIR=<pasta> tools/nested-smoke-test.sh`.
- Testes passando em 2026-11-20: node (clockfmt 10, layoutlogic 13, timerlogic 9, widgetlogic 7), `prefs-test.sh`, `validate.sh`, `nested-smoke-test.sh`.
- Fonte: `devtrack/2026-11-20.md`.
