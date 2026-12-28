# Eltob Clock

Relógio da barra do **GNOME Shell** com painel próprio: calendário, notificações, agenda, **timer**, **cronômetro** e **clima**, montado
do jeito que você quiser, e relógios na área de trabalho.

Fork do [Numeric Clock](https://github.com/nickotmazgin/Linux-Numeric-Date-And-Clock), de Nick Otmazgin (MIT).

![Painel do Relógio](docs/painel.png)

<sub>As capturas usam dados de exemplo, feitas num GNOME separado.</sub>

## Instalar

Funciona no GNOME Shell 48 a 51 (testado no 50.6, Fedora 44, Wayland). Para o clima, instale o Clima do GNOME.

```bash
git clone https://github.com/eltobsjr/eltob-clock.git
cd eltob-clock
./tools/build.sh
gnome-extensions install --force dist/eltob-clock@eltobsjr.gmail.com.v*.shell-extension.zip
gnome-extensions enable eltob-clock@eltobsjr.gmail.com
```

No Wayland, saia e entre na sessão depois de instalar ou atualizar. Ela **substitui** o Numeric Clock: não deixe os dois ligados.

## Usar

O clique no relógio abre o painel, feito de blocos: hora com segundos, calendário, semana, agenda, notificações, clima, timer, cronômetro e atalhos.

- **Timer**: 5, 10, 15, 25 e 60 minutos, ou o seu tempo. Pausa, continua e cancela; no fim, avisa com notificação e som.
- **Timer e cronômetro atravessam o bloqueio de tela** e a volta da extensão.
- **Clima**: o do próprio GNOME (libgweather). Desligado, não há acesso à rede.
- **Área de trabalho**: o relógio grande, com segundos, e widgets de hora, data, timer, cronômetro e clima. Arraste para mover.

## Configurar

`gnome-extensions prefs eltob-clock@eltobsjr.gmail.com`, ou Ajustes no painel.

![Configurações do Relógio](docs/configuracoes.png)

| Página | O que tem |
|---|---|
| Relógio | 24 ou 12 horas, dia e data na barra, relógio grande e tema, com prévia ao vivo |
| Laboratório | monte o painel arrastando os blocos, com layouts prontos e os seus |
| Widgets | adicione e ajuste os widgets da área de trabalho |
| Timer e clima | o seu tempo, o som e a localização do clima |

![Laboratório do Relógio](docs/laboratorio.png)

## Desenvolver

| Comando | O que faz |
|---|---|
| `for t in tools/tests/*.test.mjs; do node $t; done` | testes de hora, timer, widgets e blocos |
| `./tools/build.sh` | gera o zip em `dist/` |
| `./tools/validate.sh` | confere o zip e o `metadata.json` |

Em `src/`: `extension.js` (liga tudo), `painel.js` (o painel), `blocos.js` (o que o laboratório oferece), `hora.js` (textos da hora),
`clima.js`, `clockstate.js` e `timerlogic.js` (timer e cronômetro), `desktopwidgets.js` e `widgetlogic.js` (área de trabalho). As cores e
medidas não ficam no código: `stylesheet.tpl.css` usa nomes, e o `stylesheet.css` é gerado dele. `ajustes.js`, `base.js`, `grade.js`,
`icones.js`, `janela.js`, `laboratorio.js`, `pecas.js`, `tema.js` e `tema-prefs.js` são comuns às extensões Eltob.

Privacidade: tudo é local. Veja [PRIVACY.md](PRIVACY.md).

## Licença

MIT. Copyright (c) 2025 Nick Otmazgin (Numeric Clock, a base deste fork) e (c) 2026 Eltob. Veja [LICENSE](LICENSE).
