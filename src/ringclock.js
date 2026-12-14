// SPDX-License-Identifier: MIT
// Relogio digital do painel lateral (padrao Eltob da barra): um item por linha, tudo centralizado.
//   02        ec-v-hour  (mono 22/800)
//   10        ec-v-min   (mono 22/800, destaque)
//   ----      ec-v-sep   (filete)
//   SAB       ec-v-cap   (mono 10/700)
//   12 dez    ec-v-val   (mono 13/700)
// Tamanho, familia e cor vem do stylesheet.css (nao do Pango). So desenha; o texto vem de `ringClockParts`
// (vertical.js) e a barra decide quando usar. O clima (icone + temperatura) e outro bloco da barra (barcomposer.js).
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';

function centered(label) {
  label.x_align = Clutter.ActorAlign.CENTER;
  label.y_align = Clutter.ActorAlign.CENTER;
  label.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
  label.clutter_text.line_alignment = Pango.Alignment.CENTER;
}

function label(styleClass) {
  const l = new St.Label({ style_class: styleClass });
  centered(l);
  return l;
}

export class RingClock {
  constructor() {
    // Vertical ja no construtor: mudar a orientacao depois deixa a data ao lado da hora na sessao real.
    this.actor = new St.BoxLayout({
      style_class: 'ec-ring-clock',
      orientation: Clutter.Orientation.VERTICAL,
      x_align: Clutter.ActorAlign.CENTER,
    });

    this._hour = label('ec-v-hour');
    this._min = label('ec-v-min');
    this._sep = new St.Widget({ style_class: 'ec-v-sep', x_align: Clutter.ActorAlign.CENTER });
    this._rest = label('ec-v-cap');
    this._cap = label('ec-v-cap');
    this._val = label('ec-v-val');
    for (const w of [this._hour, this._min, this._sep, this._rest, this._cap, this._val]) this.actor.add_child(w);
  }

  /** @param {{hour: string, minute: string, rest: string, cap: string, val: string}} parts saida de `ringClockParts` */
  setParts({ hour, minute, rest, cap, val }) {
    this._hour.text = hour;
    this._min.text = minute;
    this._rest.text = rest;
    this._cap.text = cap;
    this._val.text = val;
    this._rest.visible = rest !== '';
    this._cap.visible = cap !== '';
    this._val.visible = val !== '';
    this._min.visible = minute !== '';
    this._sep.visible = rest !== '' || cap !== '' || val !== '';
  }

  /** Formato sem hora e minuto: mostra o texto simples no lugar dos numeros. */
  setText(text) {
    this.setParts({ hour: text, minute: '', rest: '', cap: '', val: '' });
  }
}
