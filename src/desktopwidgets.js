// SPDX-License-Identifier: MIT
// Widgets da area de trabalho (relogio, data, timer, cronometro, clima), atras das janelas.
// Cada widget e arrastavel e guarda a posicao; a lista e o design vem de widgetlogic.js (chave desktop-widgets).
// Os estilos minimal/glass/editorial/sketch/stack seguem o desenho do widget feito antes pelo Codex.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { formatNow } from './presets.js';
import { formatDuration } from './timerlogic.js';
import { weatherPillData } from './weatherview.js';
import * as W from './widgetlogic.js';

const ON = '██';
const OFF = '<span alpha="40%">░░</span>';

function asciiMarkup(text) {
  return W.asciiRows(text).map(row => [...row].map(c => (c === '#' ? ON : OFF)).join('')).join('\n');
}

export class DesktopWidgets {
  constructor(settings, state, client) {
    this._settings = settings;
    this._state = state;
    this._client = client;
    this._items = [];
    this._list = [];
    this._tickId = 0;

    this._settingsId = settings.connect('changed::desktop-widgets', () => this._reload());
    this._monitorId = Main.layoutManager.connect('monitors-changed', () => this._positionAll());
    this._unState = state?.connectChange(() => this._refreshAll()) ?? null;
    this._clientId = 0;
    try { this._clientId = client?.connect('changed', () => this._refreshAll()) ?? 0; } catch { /* sem clima */ }

    this._build();
    this._syncTick();
  }

  /** Coberto pela Moldura, o laço de 1 s para: ninguém vê o que ele desenha. */
  _syncTick() {
    if (this._covered || !this._items.length) {
      if (this._tickId) GLib.source_remove(this._tickId);
      this._tickId = 0;
    } else if (!this._tickId) {
      this._tickId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
        this._refreshAll();
        return GLib.SOURCE_CONTINUE;
      });
    }
  }

  // ── Construcao ────────────────────────────────────────────────────
  _reload() {
    const next = W.parseWidgets(this._settings.get_string('desktop-widgets'));
    if (W.layoutKey(next) === W.layoutKey(this._list)) {
      // So a posicao mudou (arrastar ou editar nas preferencias).
      this._list = next;
      this._items.forEach((it, i) => { it.data = next[i]; });
      this._positionAll();
      return;
    }
    this._clear();
    this._build();
    this._syncTick();
  }

  _build() {
    this._list = W.parseWidgets(this._settings.get_string('desktop-widgets'));
    this._items = this._list.map(data => this._makeItem(data));
    if (this._covered) this.setCovered(true);
    this._refreshAll();
  }

  _clear() {
    for (const it of this._items) {
      this._endPress(it);
      it.actor.destroy();
    }
    this._items = [];
  }

  _makeItem(data) {
    const item = { data, dragging: false, origin: null };
    const asc = data.style === 'ascii';
    item.actor = new St.BoxLayout({
      style_class: `ec-desktop-widget ec-desktop-${data.style} ec-accent-${data.accent}`,
      vertical: data.style !== 'editorial',
      reactive: true,
    });
    item.actor.set_style(`font-size: ${data.size}px;`);
    item.time = new St.Label({ style_class: 'ec-desktop-time' });
    item.time.clutter_text.set_use_markup(asc);
    item.date = new St.Label({ style_class: 'ec-desktop-date' });
    if (data.style === 'editorial') {
      const mark = new St.Widget({ style_class: 'ec-desktop-mark' });
      const body = new St.BoxLayout({ vertical: true, style_class: 'ec-desktop-body' });
      body.add_child(item.time);
      body.add_child(item.date);
      item.actor.add_child(mark);
      item.actor.add_child(body);
    } else {
      item.actor.add_child(item.time);
      item.actor.add_child(item.date);
    }

    // Arrastar para mover; clicar sem arrastar age (timer/cronometro). Feito a mao: Clutter.DragAction/ClickAction
    // nao existem nas versoes novas do shell.
    item.actor.connect('button-press-event', (_a, ev) => {
      const b = ev.get_button();
      if (b !== 1 && b !== 2) return Clutter.EVENT_PROPAGATE;
      this._beginPress(item, ev, b);
      return Clutter.EVENT_STOP;
    });

    Main.layoutManager._backgroundGroup.add_child(item.actor);
    return item;
  }

  // ── Arrastar / clicar ─────────────────────────────────────────────
  _beginPress(item, ev, button) {
    this._endPress(item);
    const [x, y] = ev.get_coords();
    item.press = { button, x, y, moved: false };
    item.origin = item.actor.get_position();
    item.stageIds = [
      global.stage.connect('motion-event', (_s, e) => {
        const [mx, my] = e.get_coords();
        const dx = mx - item.press.x;
        const dy = my - item.press.y;
        if (!item.press.moved && Math.hypot(dx, dy) > 4) {
          item.press.moved = true;
          item.dragging = true;
          item.actor.add_style_class_name('ec-desktop-dragging');
        }
        if (item.press.moved) this._move(item, dx, dy);
        return Clutter.EVENT_STOP;
      }),
      global.stage.connect('button-release-event', () => {
        const { moved, button: b } = item.press;
        this._endPress(item);
        if (moved) this._finishMove(item);
        else this._onClick(item, b);
        return Clutter.EVENT_STOP;
      }),
    ];
  }

  _endPress(item) {
    for (const id of item.stageIds ?? []) global.stage.disconnect(id);
    item.stageIds = null;
    item.press = null;
  }

  // ── Conteudo ──────────────────────────────────────────────────────
  _refreshAll() {
    for (const it of this._items) this._refresh(it);
    this._positionAll();
  }

  _content(w) {
    const dt = GLib.DateTime.new_now_local();
    const asc = w.style === 'ascii';
    switch (w.kind) {
      case 'date':
        return { main: dt.format(asc ? '%d/%m' : '%-d %b') ?? '', sub: dt.format('%A') ?? '' };
      case 'timer': {
        const st = this._state;
        if (!st) return { main: '--:--', sub: 'indisponível' };
        const idle = st.tm.state === 'idle';
        return {
          main: formatDuration(idle ? 0 : st.tmRemainingShown()),
          sub: idle ? 'timer · toque p/ 5 min' : st.tm.state === 'paused' ? 'timer · pausado' : 'timer · rodando',
        };
      }
      case 'stopwatch': {
        const st = this._state;
        if (!st) return { main: '--:--', sub: 'indisponível' };
        return { main: formatDuration(st.swElapsed()), sub: st.sw.running ? 'cronômetro · rodando' : 'cronômetro · toque p/ iniciar' };
      }
      case 'weather': {
        const d = weatherPillData(this._client);
        return { main: d?.temp ?? '--°', sub: d?.conditions || 'sem clima' };
      }
      case 'panel': {
        const d = weatherPillData(this._client);
        let place = '';
        try { place = this._client?.info?.location?.get_name?.() ?? ''; } catch { /* sem cidade */ }
        const wx = d ? `${d.temp} ${d.conditions}`.trim() : 'sem clima';
        return {
          main: formatNow(w.format),
          sub: `${dt.format('%A, %-d %B') ?? ''}\n${[wx, place].filter(Boolean).join(' · ')}`,
        };
      }
      default: // clock
        return {
          main: formatNow(w.format),
          sub: w.showDate ? (dt.format('%A, %-d %B') ?? '') : '',
        };
    }
  }

  _refresh(it) {
    const { main, sub } = this._content(it.data);
    const asc = it.data.style === 'ascii';
    if (asc) it.time.clutter_text.set_markup(asciiMarkup(main));
    else if (it.time.text !== main) it.time.text = main;
    const subText = asc && sub ? sub.split('\n').map(l => `// ${l.toUpperCase()}`).join('\n') : sub;
    if (it.date.text !== subText) it.date.text = subText;
    it.date.visible = subText !== '';
  }

  _onClick(item, button) {
    const st = this._state;
    if (!st) return;
    const kind = item.data.kind;
    if (kind === 'timer') {
      if (button === 2) st.tmCancel();
      else if (st.tm.state === 'idle') st.tmStart(5);
      else st.tmPauseResume();
    } else if (kind === 'stopwatch') {
      if (button === 2) st.swReset();
      else st.swToggle();
    }
  }

  // ── Posicao (em % do espaco livre no monitor principal) ───────────
  _positionAll() {
    for (const it of this._items) this._position(it);
  }

  _position(it) {
    const monitor = Main.layoutManager.primaryMonitor;
    if (!monitor || it.dragging) return;
    const [minW, natW] = it.actor.get_preferred_width(-1);
    const w = Math.max(minW, natW);
    const [minH, natH] = it.actor.get_preferred_height(w);
    const h = Math.max(minH, natH);
    const maxX = Math.max(0, monitor.width - w);
    const maxY = Math.max(0, monitor.height - h);
    it.actor.set_position(
      monitor.x + Math.round(maxX * it.data.x / 100),
      monitor.y + Math.round(maxY * it.data.y / 100));
  }

  _move(it, dx, dy) {
    const monitor = Main.layoutManager.primaryMonitor;
    if (!monitor) return;
    const maxX = Math.max(0, monitor.width - it.actor.width);
    const maxY = Math.max(0, monitor.height - it.actor.height);
    const [ox, oy] = it.origin;
    it.actor.set_position(
      Math.max(monitor.x, Math.min(monitor.x + maxX, ox + dx)),
      Math.max(monitor.y, Math.min(monitor.y + maxY, oy + dy)));
  }

  _finishMove(it) {
    if (!it.dragging) return;
    it.dragging = false;
    it.origin = null;
    it.actor.remove_style_class_name('ec-desktop-dragging');
    const monitor = Main.layoutManager.primaryMonitor;
    if (!monitor) return;
    const maxX = Math.max(1, monitor.width - it.actor.width);
    const maxY = Math.max(1, monitor.height - it.actor.height);
    this._list = W.updateWidget(this._list, it.data.id, {
      x: 100 * (it.actor.x - monitor.x) / maxX,
      y: 100 * (it.actor.y - monitor.y) / maxY,
    });
    it.data = this._list.find(w => w.id === it.data.id) ?? it.data;
    this._settings.set_string('desktop-widgets', W.serializeWidgets(this._list));
  }

  /** A Moldura desenha o relogio grande: enquanto isso os widgets daqui ficam escondidos. */
  setCovered(on) {
    this._covered = on;
    for (const it of this._items) it.actor.visible = !on;
    this._syncTick();
    if (!on) this._refreshAll();
  }

  destroy() {
    if (this._tickId) GLib.source_remove(this._tickId);
    this._tickId = 0;
    this._settings.disconnect(this._settingsId);
    Main.layoutManager.disconnect(this._monitorId);
    this._unState?.();
    if (this._clientId) {
      try { this._client.disconnect(this._clientId); } catch { /* cliente ja foi embora */ }
    }
    this._clear();
    this._settings = this._state = this._client = null;
  }
}
