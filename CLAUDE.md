# CLAUDE.md — Eltob Clock

## 1. Ler antes de começar

1. Memória: `~/.claude/projects/-home-eltobsjr-dev-linux-eltob-clock/memory/MEMORY.md` (índice).
2. Estado atual: `EltobClockSecondBrain/ESTADO.md`. Mapa do vault: `EltobClockSecondBrain/_secondbrain.md`.

## 2. O que é

Extensão do GNOME Shell: relógio da barra com painel em blocos (calendário, avisos, timer, cronômetro, clima) e relógios na área de trabalho. Fork do **Numeric Clock** (Nick Otmazgin, MIT) — mantenha o crédito ao autor original no README e nas preferências (Sobre). Dev solo.

## 3. Estrutura

- `src/` — código da extensão (GJS): `extension.js`, `painel.js`, `blocos.js`, `prefs.js`; lógica pura em `hora.js`, `timerlogic.js` e `widgetlogic.js`
- `tools/` — `validate.sh`, `build.sh`, `tests/` (Node)
- `docs/` — capturas de tela; `dist/` — pacote gerado
- `.worktrees/` — trabalho de feature em worktree separado
- `EltobClockSecondBrain/` — vault (só neste computador, fora do git)

## 4. Comandos

```bash
tools/build.sh && tools/validate.sh      # empacotar e conferir
for t in tools/tests/*.test.mjs; do node $t; done
```

Para recarregar a extensão no Wayland é preciso **sair e entrar na sessão**.

## 5. Regras

- **Nada de push nem merge sem OK explícito do dono.**
- **O fork substitui o Numeric Clock:** nunca instalar os dois juntos. UUID `eltob-clock@eltobsjr.gmail.com`, schema `org.gnome.shell.extensions.eltob-clock`, classes CSS com prefixo `ec-`.
- **Privacidade:** clima usa o serviço do próprio GNOME (libgweather) + GeoClue; **clima desligado = zero acesso à rede**. Qualquer mudança que use rede exige atualizar `PRIVACY.md`.
- **Design:** o da Eltob UI; estado em verde, amarelo e vermelho, **nunca** na cor de destaque.

## 6. Fluxo

1. Ler memória e `ESTADO.md`
2. Implementar (feature em worktree) e rodar `tools/validate.sh`
3. Ao fim da sessão, `/devtrack` (atualiza o `ESTADO.md`)

## Tema e base comum (Eltob UI)
- Id do tema: `eltob-clock`. Instalada por **cópia**. Cadastro em `~/dev/linux/eltob-ui/extensoes.json`.
- O desenho é um só, a Moldura; tema muda só cores. O painel segue `eltob-ui/docs/contrato.md` e aparece na barra ou no menu do ícone.
- São cópias: `tema.js`, `base.js`, `pecas.js`, `icones.js`, `janela.js`, `ajustes.js`, `tema-prefs.js`, `grade.js`, `laboratorio.js`. Edite em `eltob-ui/ui/` e rode `eltob sincroniza`.
- O painel completo é feito dos blocos de `blocos.js`, montados no laboratório das configurações.
- Só nomes de cor no `stylesheet.tpl.css`. O bloco das peças vem de `eltob-ui/ui/pecas.tpl.css` e não se edita aqui.
- Timer e cronômetro ficam em `~/.local/state/eltob-clock/timer.json` e atravessam o bloqueio de tela. O relógio atualiza na virada do minuto.
- Testar e instalar: `eltob testar eltob-clock`, `eltob instalar eltob-clock` (guarda ponto de volta).
