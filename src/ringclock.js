// SPDX-License-Identifier: MIT
// Relogio em anel do painel lateral: hora e minuto dentro de um anel que completa a volta a cada minuto,
// com a data embaixo. So desenha; o texto vem de `ringClockMarkup` (vertical.js) e a barra decide quando usar.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';
import { secondsFraction } from './vertical.js';

const RING_SIZE = 60;
const LINE_WIDTH = 3.5;
// Catppuccin Macchiato: surface0 (trilho) e blue (progresso), em 0..1 para o Cairo.
const TRACK = [0x36 / 255, 0x3a / 255, 0x4f / 255];
const PROGRESS = [0x8a / 255, 0xad / 255, 0xf4 / 255];
const CAIRO_LINE_CAP_ROUND = 1;

// St.BoxLayout: `orientation` no GNOME 48+, `vertical` antes disso.
function setBoxVertical(box) {
  if (box.orientation !== undefined) box.orientation = Clutter.Orientation.VERTICAL;
  else box.vertical = true;
}

function centered(label) {
  label.x_align = Clutter.ActorAlign.CENTER;
  label.y_align = Clutter.ActorAlign.CENTER;
  label.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
  label.clutter_text.line_alignment = Pango.Alignment.CENTER;
}

export class RingClock {
  constructor() {
    this.actor = new St.BoxLayout({ style_class: 'ec-ring-clock', x_align: Clutter.ActorAlign.CENTER });
    setBoxVertical(this.actor);

    const holder = new St.Widget({
      style_class: 'ec-ring-holder',
      layout_manager: new Clutter.BinLayout(),
      width: RING_SIZE,
      height: RING_SIZE,
      x_align: Clutter.ActorAlign.CENTER,
    });
    this._area = new St.DrawingArea({ x_expand: true, y_expand: true });
    this._area.connect('repaint', area => this._paint(area));
    this._center = new St.Label({ x_expand: true, y_expand: true });
    centered(this._center);
    holder.add_child(this._area);
    holder.add_child(this._center);

    this._below = new St.Label();
    centered(this._below);
    this.actor.add_child(holder);
    this.actor.add_child(this._below);

    // O anel anda a cada segundo, so enquanto estiver visivel.
    this._tick = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
      if (this.actor.mapped) this._area.queue_repaint();
      return GLib.SOURCE_CONTINUE;
    });
    this.actor.connect('destroy', () => {
      if (this._tick) GLib.source_remove(this._tick);
      this._tick = 0;
    });
  }

  /** @param {{center: string, below: string}} markup saida de `ringClockMarkup` */
  setMarkup({ center, below }) {
    this._center.clutter_text.set_markup(center);
    this._below.clutter_text.set_markup(below);
    this._below.visible = below !== '';
    this._area.queue_repaint();
  }

  /** Formato sem hora e minuto: mostra o texto simples dentro do anel. */
  setText(text) {
    this._center.text = text;
    this._below.text = '';
    this._below.visible = false;
    this._area.queue_repaint();
  }

  _paint(area) {
    const [w, h] = area.get_surface_size();
    const cr = area.get_context();
    const radius = Math.min(w, h) / 2 - LINE_WIDTH / 2 - 0.5;
    const cx = w / 2;
    const cy = h / 2;
    cr.setLineWidth(LINE_WIDTH);
    cr.setLineCap(CAIRO_LINE_CAP_ROUND);

    cr.setSourceRGBA(...TRACK, 1);
    cr.arc(cx, cy, radius, 0, 2 * Math.PI);
    cr.stroke();

    const now = GLib.DateTime.new_now_local();
    const fraction = secondsFraction(now.get_second(), now.get_microsecond());
    if (fraction > 0) {
      cr.setSourceRGBA(...PROGRESS, 1);
      cr.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * fraction);
      cr.stroke();
    }
    cr.$dispose();
  }
}
