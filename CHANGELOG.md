# Changelog

## v1.2.0 — não lançada

**Laboratório do relógio, widgets da área de trabalho e popup em blocos de vidro.**

- **Widgets na área de trabalho** (atrás das janelas): **Hora, data e clima** (um painel ASCII só, padrão), relógio, data, timer, cronômetro e clima. Você adiciona, remove e arrasta para mover; cada um tem estilo (**ASCII**, Minimalista, Vidro, Editorial, Contorno, Destaque), cor de destaque (12 da paleta Catppuccin), tamanho e posição, na página **Widgets** das preferências. O relógio e a data em ASCII desenham os dígitos em blocos com fundo pontilhado, no clima de um fundo de tela em dither. Timer e cronômetro são os mesmos do popup (clique inicia/pausa; botão do meio cancela/zera). O clima usa só o cliente do GNOME, sem rede nova. Os estilos Minimalista, Vidro, Editorial, Contorno e Destaque vêm do desenho feito antes pelo Codex; o contorno e a barra do Editorial foram corrigidos (o St não entende `currentColor`). Nova opção no GSettings: `desktop-widgets` (JSON).

- **Painel do relógio na Moldura** (2026-12-23): o clique abre direto com tudo. As notificações têm a coluna inteira, com o dobro da largura; timer e cronômetro ficam lado a lado embaixo. O clima mostra o nome da cidade escolhida.

- **Popup em blocos de vidro:** os cartões ganham fundo translúcido, contorno fino e raio 16. A hora vira um bloco azul em gradiente com a hora grande (e a data embaixo, quando o formato não a mostra). O clima ganha uma **curva de temperatura** alinhada às horas e um fundo em gradiente. O cartão "Eltob Clock" passa a ser compacto por padrão (só ícones; quem já escolheu outro tamanho não é afetado). O dia de hoje no calendário usa o azul da paleta. O calendário, a mídia e as notificações continuam sendo do GNOME. Novo `sparkline.js` (regras puras) e testes em node (5).
- **Painel lateral (Dash to Panel na vertical):** a barra empilha o conteúdo em vez de cortar. A hora e os minutos ficam grandes e a data e os segundos embaixo; blocos de timer, cronômetro e clima também quebram linha. Se o formato tem hora e minuto, o relógio vira um **anel de segundos**: hora e minuto dentro, o anel completa a volta a cada minuto e a data fica embaixo, sem contorno nem fundo próprio. Em outros formatos volta ao texto empilhado. Novo `ringclock.js`; testes de `vertical` (7) em node e uma captura do anel no smoke test (`EC_SHOT_DIR`).

- **Relógio digital no painel lateral** (2026-12-12, opção "A" escolhida pelo dono numa prévia lado a lado): sai o anel de segundos; hora em cima e minuto no destaque embaixo, grandes, em JetBrains Mono com algarismos de largura fixa, e a data embaixo. O anel não dizia o que media (os segundos do minuto). O chip de clima da barra vertical perde o fundo e o contorno.
- **Página Laboratório** nas preferências: galeria com 16 formatos (cada cartão mostra a hora de agora) e opções para montar o seu: data (dia da semana, dia, mês, ano, ordem, separador, semana ISO, dia do ano), hora (24 h ou 12 h, segundos, separador, números ou palavras), composição e estilo. Cada opção mostra o resultado ao vivo, e a prévia da barra muda na hora.
- **Hora e dia por extenso:** "dezessete horas e dois minutos", "treze de novembro", "1º". Entram no `format-string` como marcadores `{hora:extenso}`, `{hora12:extenso}`, `{dia:extenso}` e `{dia:ordinal}` (com `+s` para incluir segundos); funcionam em qualquer bloco de hora e no cartão do popup.
- **Posição do relógio:** centro (padrão), esquerda ao lado de Atividades ou direita antes dos ícones (`clock-position`). Desativar a extensão devolve o relógio à caixa de onde ele saiu. Em "centro" a extensão não move nada, então a posição definida por outra extensão (como a Just Perfection) continua valendo.
- A localização automática do clima (`weather-auto-location`) agora vem **desligada**; o clima fica na cidade escolhida em Configurações do GNOME.
- A escolha de pílula do laboratório vale para o primeiro bloco de hora da barra. O laboratório avisa quando o formato foi editado à mão em outra página.
- Novas opções no GSettings: `clock-position` e `lab-config`.
- Testes: `clockfmt` (10) em node, 10 verificações novas das preferências e 7 no smoke test (marcadores e posição); `widgetlogic` (7) em node e 8 verificações dos widgets no smoke test.

## v1.1.0 — 2026-11-13

**Barra e popup configuráveis, com transições suaves.**

- **Barra por blocos:** hora ou data com formato próprio, timer, cronômetro, clima e texto livre, cada um em texto ou pílula, na ordem escolhida. Segundos em qualquer bloco fazem o relógio andar a cada segundo.
- **Layout do popup editável:** mostrar, esconder, ordenar, mover entre a coluna do meio e a da direita e escolher tamanho normal ou compacto para cada cartão.
- **Editor nas preferências:** páginas **Barra** (com prévia ao vivo) e **Popup**, com botões para mover, esconder, remover e restaurar o padrão.
- **Transições suaves:** pílulas da barra, listas de presets e estilos, controles do timer e conteúdo do clima aparecem e somem com animação; o popup acompanha. Respeita "reduzir animações" do GNOME.
- Novas opções no GSettings: `bar-layout`, `popup-col2` e `popup-col3`. Saíram `bar-pills`, `weather-enabled` e `weather-bar-pill` (viraram parte do layout; layout padrão = comportamento da v1.0).
- Testes: layout (13) e timer (9) em node, preferências com o editor (16 verificações) e smoke test no GNOME 50 isolado com blocos, layout, tamanhos e animações. Novo `tools/prefs-shots.sh`.
- Corrigido: aviso do Clutter ao desligar o shell com a extensão ativa.

## v1.0.1 — 2026-11-13

- **Removido:** o botão "Apoiar autor" do popup e o link de doação das preferências. O crédito ao autor original continua no README, no LICENSE e na página Sobre.

## v1.0.0 — 2026-11-13 (fork Eltob Clock)

Primeira versão do fork do Numeric Clock v17.7.0.

- **Popup em 3 colunas:** coluna nova com hora formatada, timer, cronômetro e ações; cartão de clima abaixo do calendário; eventos e relógios mundiais nativos escondidos (voltam ao desativar).
- **Timer** com anel de progresso, presets de 5 a 60 min, pausa e aviso com som ao terminar. **Cronômetro** com iniciar, pausar e zerar.
- **Pílulas na barra:** timer, cronômetro e temperatura.
- **Clima** pelo WeatherClient nativo do GNOME (libgweather + GeoClue): sem rede nem localização guardadas pela extensão.
- **Visual** Eltob Indicator (Catppuccin Macchiato); estilos Padrão, Claro e Escuro nos cartões novos.
- **Removido:** ícone do painel, menu rápido e cliques direito/médio (as ações foram para o popup).
- Renomeado: UUID `eltob-clock@eltobsjr.gmail.com`, schema `org.gnome.shell.extensions.eltob-clock`. Interface em português.
- Testes: lógica do timer (node), preferências (gjs) e smoke test num GNOME Shell isolado com 46 verificações.
- Limpeza do que era do projeto original: workflow de release, FUNDING, CODEOWNERS, capturas e scripts de vídeo.

---

# Histórico do Numeric Clock (upstream)

## v17.7.0 — 2026-10-22

**About and Donate in the menu, and a menu-position fix.**

- **Fix:** after right-clicking the top-bar clock, the next left-click on the panel icon opened the menu over by the clock. The menu now goes back to the icon whenever it closes, and a left-click on the icon always opens it under the icon
- **About Numeric Clock** in the quick menu opens Preferences straight on the About page (new `prefs-page` setting)
- **Donate** in the quick menu opens the PayPal donation page
- New screenshots, collage, social preview and demo video for 17.7 ([YouTube](https://youtu.be/VlcEy6rQHBw))
- Tests cover the menu anchor after a clock right-click, the new items, and opening Preferences on the About page

## v17.6.1 — 2026-10-22

**Fix: a stray key press could replace the clock format.**

- Preferences opened with the format field focused and its text selected, and every key press was saved at once, so typing anything (for example `\\`) replaced the whole format. Now the window opens with nothing focused, and the format is saved only when you press **Enter** or the ✓ button
- Empty formats and formats without any `%` code are refused instead of saved; the preview shows what you type before you apply it
- Opening Preferences from the panel icon no longer logs "Unhandled promise rejection" when the Extensions app is slow to answer
- New `tools/prefs-test.sh` checks the Preferences behaviour in plain gjs

> **Recommended upgrade** from v17.6.0. If your clock shows odd text, open Preferences and press **Reset**.

## v17.6.0 — 2026-10-22

**Menu styles and distinct panel icon clicks.**

- **Menu style: System, Light or Dark** — in Preferences → Appearance or straight from the quick menu. System follows the shell theme; Light and Dark use Numeric Clock's own colors for the menu and tooltip
- **Panel icon clicks do different things:** left-click opens the quick menu, **right-click opens Preferences**, **middle-click copies the current time**. Right- and middle-click are configurable (quick menu, Preferences, copy time); the tooltip shows the hints
- Right-clicking the top-bar clock now opens the quick menu under the clock instead of under the icon
- Gallery redone from a real GNOME Shell session with descriptive file names (tray menu, presets, menu styles, clock menu, tooltip, copy, Preferences); new collage and a more readable social preview
- Nested smoke test covers click actions and menu styles (31 checks)
- Narrated 1080p demo video (README and [Discussion #76](https://github.com/nickotmazgin/Linux-Numeric-Date-And-Clock/discussions/76)), made with `tools/media/demo_video.py`

## v17.5.0 — 2026-10-22

**GNOME Shell 51 support, a sharper icon, and an audit of the clock engine.**

- GNOME Shell **51** in `shell-version` (now 45–51). Numeric Clock uses nothing GNOME 51 removed or changed (`St` `vertical`, async `disable()`, `ui/pointerWatcher.js`, `Shell.GLSLEffect`, `Clutter.get_default_backend()`, `PopupMenu.open()` animation argument), per the official porting guide
- **Smooth tick now really ticks on the second.** It used `timeout_add_seconds()` after the first tick, which GLib shifts by a per-session offset, so seconds could lag by up to one second. Each tick now lands within ~10 ms of the boundary
- **Invalid or empty formats no longer blank the clock** — GLib returns `null` instead of throwing, and an empty string showed nothing. Both fall back to the default format; Preferences marks the format field red
- **Disabling restores the stock clock immediately** (it previously waited up to a minute for GNOME's next update) and puts back the clock label's original click behavior
- **"Only change the top bar clock" off is safer:** other labels are taken over only when their whole text looks like a clock or they carry a `clock` style class. Previously any label containing a day or month word ("Monday", "may") or a time ("meeting at 10:30") — including notifications and the calendar's world clocks — could be overwritten. The full stage scan also runs every 5 s instead of every second
- Hooked labels are released when destroyed, so long sessions no longer collect stale signal handlers
- Right-click menu opens next to the clock when the panel icon is hidden
- Panel icon **redrawn on the 16 px pixel grid** (crisp hands, no tick merging into the hand) and sized by the shell theme like other status icons instead of a forced 18 px
- Working hover **tooltip** on the panel icon showing the current time (the old tooltip call did nothing in GNOME Shell)
- Quick menu: Preferences moved to the bottom, preset notifications name the preset
- New preset: **ISO date + week number** (`%Y-%m-%d W%V %H:%M`)
- Preferences rebuilt with libadwaita rows bound directly to settings, so changes from the panel menu show up live; presets show a live sample; new **format codes** cheat sheet; search; the preview timer stops when the window closes
- Strings marked for translation with the extension's gettext domain
- Repository: ESLint + ShellCheck CI, nested GNOME Shell smoke test (`tools/nested-smoke-test.sh`), deterministic `tools/build.sh`, `tools/validate.sh` checks the zip against `src/metadata.json`, CONTRIBUTING, Code of Conduct, SUPPORT, release checklist, Discussions link in the issue chooser
- Release zips now get a Sigstore build-provenance attestation (`gh attestation verify`), like EaseHub
- Panel icon uses the Adwaita symbolic fill color like the other extensions
- New HD screenshots, collage and social preview for v17.5.0; README FAQ, keywords and topics for search

> **Recommended upgrade** for everyone on v17.4.4 and earlier.

## v17.4.4 — 2026-06-11

**Fix extension enable crash on GNOME Shell 46.**

- Remove `theme.load_stylesheet()` (not available on Shell 46) — use `icon_size: 18` on the panel icon instead
- Extension enables cleanly with no journal errors

> **Recommended upgrade** from v17.4.3 and earlier.

## v17.4.3 — 2026-06-11

**UI fixes, clearer panel icon, and release CI repair.**

- Redesign panel icon as a **bold analog clock** (more visible, no keyboard-like segments)
- Add `stylesheet.css` for slightly larger panel icon (18px)
- Fix preferences presets layout — each preset is a normal horizontal row with **Apply** button (no vertical/garbled text)
- Fix release CI `startup_failure` — pin `actions/checkout` SHA (same as validate workflow) and install `gnome-shell-extensions` on CI

> **Recommended upgrade** from v17.4.2 and earlier.

## v17.4.2 — 2026-06-11

**Fix extension enable crash on quick-presets submenu.**

- `PopupSubMenuMenuItem` now passes `wantIcon=true` so `presets.icon` exists on GNOME 45–50
- Extension enables cleanly again after disable or Shell reload

> **Recommended upgrade** from v17.4.1 if enable failed with `TypeError: presets.icon is undefined`.

## v17.4.1 — 2026-06-11

**International polish, refined icon, and easier access.**

- Redesign panel icon to a cleaner **digital display** style (readable at 16px)
- Add **7 international format presets** (ISO, compact, time-only, US 12-hour, and more) via shared `presets.js`
- **Tooltip** on panel icon; **right-click / middle-click** the formatted clock for the quick menu (left-click keeps GNOME calendar)
- Documentation reframed for **worldwide** use — system locale/timezone, not region-specific
- Menu items include symbolic icons; `only-topbar` preference shows a safety note

> **Recommended upgrade** from v17.4.0 and earlier.

## v17.4.0 — 2026-06-11

**Panel access icon and quick controls.**

- Add a **top-bar clock icon** (`numeric-clock-symbolic`) for fast access to preferences, format presets, and copy-current-time
- New **Show panel access icon** preference (on by default; hide if you only want the formatted clock text)
- Fix `shellMajor()` to use the GNOME 45+ `Config` module instead of legacy `imports`
- Preferences reset now updates all toggle switches correctly
- README and install docs aligned to extension build **v24**

> **Recommended upgrade** from v17.3.3 and earlier.

## v17.3.3 — 2026-06-11

**Security and packaging hardening.**

- Cap format-string length in preferences (128 characters)
- Release validation asserts `extension.js` and `prefs.js` are present in the zip
- `only-topbar` remains default `true` (safest; disabling can affect other panel clocks)

> **Recommended upgrade** from v17.3.2 and earlier.

## End of GNOME Shell 42–44 support — 2026-06-02

**Numeric Clock no longer builds, tests, or maintains a GNOME Shell 42–44 package.**

- Removed `src-legacy/` and dual-zip packaging from `tools/build.sh`
- Deleted the `legacy/42-44` branch
- Removed legacy zip assets from GitHub Releases
- **Minimum supported Shell:** GNOME **45**

## v17.3.2 — 2026-05-31

**Current release for GNOME Shell 45–50 (ESM, extension version 22).**

### Preferences
- New **About** tab: developer name, email, version, description, and links (repo, README, issues, releases, PayPal)
- **Settings** tab holds format, preview, presets, and reset (Support/Donate moved to About)
- Preset buttons include tooltips; **DD/MM + seconds** preset verified

### Fixes (carried from v17.3.1)
- GNOME Shell 46: stage signals use `child-added` only
- Restore default GNOME clock on disable/uninstall
- Live preview ticks every second when format includes seconds

Download only from [latest release](https://github.com/nickotmazgin/Linux-Numeric-Date-And-Clock/releases/latest).
