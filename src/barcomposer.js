// SPDX-License-Identifier: MIT
// Composicao da barra: monta, ao lado do relogio, os blocos que o usuario escolheu nas preferencias
// (hora ou data com formato proprio, timer, cronometro, clima, texto livre), cada um como texto ou pilula.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { formatNow } from './presets.js';
import { formatDuration, timerLevel } from './timerlogic.js';
import { cleanBar, parseBlock } from './layoutlogic.js';
import { weatherPillData } from './weatherview.js';
import { setShown } from './anim.js';
import { bigClockFormats, bigClockMarkup, isVerticalPanel, ringClockParts, stackText } from './vertical.js';
import { cores } from './tema.js';
import { RingClock } from './ringclock.js';

const PILL_CLASS = {
  'pill-neutral': 'ec-pill-neutral',
  'pill-blue': 'ec-pill-blue',
  'pill-green': 'ec-pill-ok',
  'pill-yellow': 'ec-pill-warn',
  'pill-red': 'ec-pill-crit',
};

/** Classes de estilo de um bloco; `level` ('ok'|'warn'|'crit') so importa no estilo "auto" do timer. */
export function styleClassFor(style, level = 'ok') {
  if (style === 'plain') return 'ec-bar-plain';
  if (style === 'auto') return `ec-pill ec-pill-${level}`;
  return `ec-pill ${PILL_CLASS[style] ?? 'ec-pill-neutral'}`;
}

// St.BoxLayout: `orientation` no GNOME 48+, `vertical` antes disso.
function isBoxVertical(box) {
  return box.orientation !== undefined ? box.orientation === Clutter.Orientation.VERTICAL : box.vertical;
}

function setBoxVertical(box, vertical) {
  if (box.orientation !== undefined) box.orientation = vertical ? Clutter.Orientation.VERTICAL : Clutter.Orientation.HORIZONTAL;
  else box.vertical = vertical;
}

// O Dash to Panel reorienta as caixas do painel por conta propria (e volta para horizontal quando o
// conteudo ja empilhado cabe na largura); enquanto o painel for vertical, a caixa continua empilhada.
function holdVertical(box, wanted = () => true) {
  return ['notify::orientation', 'notify::vertical'].map(sig => box.connect(sig, () => {
    if (wanted() && !isBoxVertical(box)) setBoxVertical(box, true);
  }));
}

function stackLabel(label) {
  label.x_align = Clutter.ActorAlign.CENTER;
  label.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
  label.clutter_text.line_alignment = Pango.Alignment.CENTER;
}

class Block {
  constructor(spec, ctx) {
    this.spec = spec;
    this.ctx = ctx;
    this.actor = this._build();
    this.actor.y_align = Clutter.ActorAlign.CENTER;
    if (ctx.vertical) this._stack();
  }

  _stack() {
    this.actor.x_align = Clutter.ActorAlign.CENTER;
    if (this._ring) return; // o anel ja centraliza o que tem dentro
    if (this.spec.kind === 'weather') {
      setBoxVertical(this.actor, true);
      holdVertical(this.actor);
      this._icon.x_align = Clutter.ActorAlign.CENTER;
      stackLabel(this._text);
    } else {
      stackLabel(this.actor);
    }
  }

  _fit(text) {
    return this.ctx.vertical ? stackText(text) : text;
  }

  _label(text = '') {
    return new St.Label({ text, y_align: Clutter.ActorAlign.CENTER, style_class: styleClassFor(this.spec.style) });
  }

  _build() {
    const { kind, payload } = this.spec;
    if (kind === 'weather') {
      const box = new St.BoxLayout({ style_class: `${styleClassFor(this.spec.style)} ec-pill-wx` });
      // Painel lateral: filete, icone de 18 e a temperatura em mono 13/700, sem pilula (padrao Eltob).
      const v = this.ctx.vertical;
      this._icon = new St.Icon({ icon_size: v ? 18 : 14, style_class: v ? 'ec-v-icon' : 'ec-pill-icon', y_align: Clutter.ActorAlign.CENTER });
      this._text = new St.Label({ y_align: Clutter.ActorAlign.CENTER, style_class: v ? 'ec-v-val' : '' });
      if (v) box.add_child(new St.Widget({ style_class: 'ec-v-sep', x_align: Clutter.ActorAlign.CENTER }));
      box.add_child(this._icon);
      box.add_child(this._text);
      return box;
    }
    // Painel lateral com hora e minuto: o relogio vira um anel de segundos com a data embaixo.
    if (kind === 'time' && this.ctx.vertical && bigClockFormats(payload || this.ctx.settings.get_string('format-string'))) {
      this._ring = new RingClock();
      return this._ring.actor;
    }
    return this._label(kind === 'text' ? this._fit(payload) : '');
  }

  /** Atualiza texto e visibilidade a partir do estado atual. */
  update() {
    const { kind, style, payload } = this.spec;
    const { state, settings, client } = this.ctx;
    switch (kind) {
      case 'time':
        const format = payload || settings.get_string('format-string');
        const big = this.ctx.vertical ? bigClockFormats(format) : null;
        if (this._ring) {
          if (big) this._ring.setParts(ringClockParts(big.map(f => (f ? formatNow(f) : ''))));
          else this._ring.setText(this._fit(formatNow(format)));
        } else if (big)
          this.actor.clutter_text.set_markup(bigClockMarkup(big.map(f => (f ? formatNow(f) : '')), cores.blue, cores.subtext0));
        else
          this.actor.text = this._fit(formatNow(format));
        break;
      case 'text':
        break;
      case 'stopwatch': {
        const on = state.sw.running || state.sw.accumulated > 0;
        this._setShown(on);
        if (on) this.actor.text = this._fit(`⏱ ${formatDuration(state.swElapsed())}${state.sw.running ? '' : ' ⏸'}`);
        break;
      }
      case 'timer': {
        const on = state.tm.state !== 'idle';
        this._setShown(on);
        if (on) {
          const paused = state.tm.state === 'paused';
          const level = paused ? 'neutral' : timerLevel(state.tmFraction());
          this.actor.style_class = style === 'auto' ? styleClassFor('auto', level) : styleClassFor(style);
          this.actor.text = this._fit(`⏳ ${formatDuration(state.tmRemainingShown())}${paused ? ' ⏸' : ''}`);
        }
        break;
      }
      case 'weather': {
        const d = weatherPillData(client);
        this._setShown(!!d);
        if (d) {
          this._icon.icon_name = d.icon;
          this._icon.visible = true;
          this._text.visible = payload !== 'icon';
          this._text.text = this._fit(payload === 'full' ? `${d.temp} ${d.conditions ?? ''}`.trim() : d.temp);
        }
        break;
      }
    }
  }

  // Blocos aparecem crescendo no sentido do painel.
  _setShown(shown) {
    setShown(this.actor, shown, this.ctx.vertical ? 'v' : 'h');
  }
}

export class BarComposer {
  /** @param dateMenu o botao do relogio do shell; os blocos entram no lugar do texto original da hora. */
  constructor(dateMenu, state, weatherClient, settings) {
    this._dm = dateMenu;
    this._state = state;
    this._client = weatherClient;
    this._settings = settings;

    const box = dateMenu._clockDisplay.get_parent();
    this.actor = new St.BoxLayout({ style_class: 'ec-bar', y_align: Clutter.ActorAlign.CENTER });
    box.insert_child_above(this.actor, dateMenu._clockDisplay);
    // O texto original do GNOME fica escondido (continua existindo: o shell escreve nele).
    dateMenu._clockDisplay.hide();

    // Painel lateral: empilha. Pode virar vertical antes ou depois de nos (Dash to Panel ligado a qualquer hora).
    this.vertical = false;
    this._orientId = 0;
    this._box = box;
    this._holdIds = holdVertical(box, () => this.vertical);
    holdVertical(this.actor, () => this.vertical);
    this._panelId = Main.panel.connect('notify::allocation', () => this._queueOrientation());

    this._blocks = [];
    this._rebuild();
    this._syncOrientation();

    this._unsub = state.connectChange(() => this.update());
    this._clientId = weatherClient?.connect('changed', () => this.update()) ?? 0;
    this._settingsIds = ['changed::bar-layout', 'changed::format-string']
      .map(sig => this._settings.connect(sig, () => (sig.endsWith('bar-layout') ? this._rebuild() : this.update())));
  }

  _spec() {
    return cleanBar(this._settings.get_strv('bar-layout')).map(parseBlock);
  }

  _rebuild() {
    for (const b of this._blocks) b.actor.destroy();
    this._blocks = this._spec().map(spec => new Block(spec, { state: this._state, settings: this._settings, client: this._client, vertical: this.vertical }));
    for (const b of this._blocks) this.actor.add_child(b.actor);
    this.update();
  }

  // Mudar o layout no meio de uma alocacao nao pode; fica para o proximo ocioso.
  _queueOrientation() {
    if (this._orientId) return;
    this._orientId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
      this._orientId = 0;
      this._syncOrientation();
      return GLib.SOURCE_REMOVE;
    });
  }

  _syncOrientation() {
    // A alocacao, nao width/height: com relayout pendente esses devolvem o tamanho preferido (horizontal).
    const alloc = Main.panel.get_allocation_box();
    const vertical = isVerticalPanel(alloc.get_width(), alloc.get_height());
    if (vertical === this.vertical) return;
    this.vertical = vertical;
    setBoxVertical(this._box, vertical);
    setBoxVertical(this.actor, vertical);
    this.actor.x_align = vertical ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.FILL;
    this.actor[vertical ? 'add_style_class_name' : 'remove_style_class_name']('ec-vertical');
    this._rebuild();
  }

  /** Algum bloco de hora mostra segundos? Decide se o relogio precisa andar a cada segundo. */
  showsSeconds(formatShowsSeconds) {
    const global = this._settings.get_string('format-string');
    return this._blocks.some(b => b.spec.kind === 'time' && formatShowsSeconds(b.spec.payload || global));
  }

  update() {
    for (const b of this._blocks) b.update();
  }

  destroy() {
    this._unsub?.();
    if (this._clientId) {
      try { this._client.disconnect(this._clientId); } catch {}
    }
    for (const id of this._settingsIds) this._settings.disconnect(id);
    Main.panel.disconnect(this._panelId);
    if (this._orientId) GLib.source_remove(this._orientId);
    this._orientId = 0;
    for (const id of this._holdIds) this._box.disconnect(id);
    if (this.vertical) setBoxVertical(this._box, false);
    this.vertical = false;
    this.actor.destroy();
    this._dm._clockDisplay.show();
  }
}
