// SPDX-License-Identifier: MIT
// Widgets da área de trabalho, atrás das janelas, com os algarismos feitos de blocos. Arrastar move; clicar age no timer e no
// cronômetro (o botão do meio cancela ou zera). As regras estão em widgetlogic.js.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {agora} from './clima.js';
import {DIAS, dataLonga, dois, partes} from './hora.js';
import {formatDuration} from './timerlogic.js';
import * as W from './widgetlogic.js';

const ACESO = '██', APAGADO = '<span alpha="40%">░░</span>', ARRASTA_PX = 4;
const desenho = t => W.linhas(t).map(l => [...l].map(c => (c === '#' ? ACESO : APAGADO)).join('')).join('\n');

export class DesktopWidgets {
    constructor(settings, estado, clima) {
        Object.assign(this, {_settings: settings, _estado: estado, _clima: clima, _itens: [], _lista: [], _coberto: false, _tique: 0});
        settings.connectObject('changed::desktop-widgets', () => this._confere(), this);
        Main.layoutManager.connectObject('monitors-changed', () => this._itens.forEach(i => this._posiciona(i)), this);
        this._solta = estado.connectChange(() => this._atualiza());
        this.refaz();
    }

    _confere() {
        const novos = W.le(this._settings.get_string('desktop-widgets'));
        if (W.chave(novos) !== W.chave(this._lista)) {
            this.refaz();
            return;
        }
        this._lista = novos;
        this._itens.forEach((it, i) => {
            it.w = novos[i];
            this._posiciona(it);
        });
    }

    refaz() {
        this._limpa();
        this._lista = W.le(this._settings.get_string('desktop-widgets'));
        this._itens = this._lista.map(w => this._monta(w));
        this._atualiza();
        this._acerta();
    }

    _monta(w) {
        const hora = new St.Label({style_class: 'ec-hora'}), pe = new St.Label({style_class: 'ec-pe'});
        const ator = new St.BoxLayout({style_class: `ec-widget ec-cor-${w.accent}`, orientation: Clutter.Orientation.VERTICAL,
            reactive: true,
            visible: !this._coberto, style: `font-size: ${w.size}px;`, accessible_name: W.TIPOS[w.kind]});
        ator.add_child(hora);
        ator.add_child(pe);
        const it = {w, ator, hora, pe};
        ator.connect('button-press-event', (_a, ev) => {
            if (![1, 2].includes(ev.get_button()))
                return Clutter.EVENT_PROPAGATE;
            this._aperta(it, ev);
            return Clutter.EVENT_STOP;
        });
        Main.layoutManager._backgroundGroup.add_child(ator);
        return it;
    }

    _limpa() {
        for (const it of this._itens) {
            global.stage.disconnectObject(it.ator);
            it.ator.destroy();
        }
        this._itens = [];
    }

    // ---- mover e clicar ----

    _aperta(it, ev) {
        const [x0, y0] = ev.get_coords(), [ax, ay] = it.ator.get_position(), bt = ev.get_button();
        it.arrasta = false;
        global.stage.disconnectObject(it.ator);
        global.stage.connectObject('motion-event', (_s, e) => {
            const [x, y] = e.get_coords();
            it.arrasta ||= Math.hypot(x - x0, y - y0) > ARRASTA_PX;
            if (it.arrasta) {
                const {m, livreX, livreY} = this._espaco(it);
                it.ator.opacity = 210;
                it.ator.set_position(Math.max(m.x, Math.min(m.x + livreX, ax + x - x0)), Math.max(m.y, Math.min(m.y + livreY,
                    ay + y - y0)));
            }
            return Clutter.EVENT_STOP;
        }, 'button-release-event', () => {
            global.stage.disconnectObject(it.ator);
            if (it.arrasta)
                this._solto(it);
            else
                this._clica(it.w.kind, bt);
            return Clutter.EVENT_STOP;
        }, it.ator);
    }

    _solto(it) {
        const {m, livreX, livreY} = this._espaco(it);
        it.arrasta = false;
        it.ator.opacity = 255;
        this._settings.set_string('desktop-widgets', W.escreve(W.muda(this._lista, it.w.kind, {
            x: 100 * (it.ator.x - m.x) / Math.max(1, livreX), y: 100 * (it.ator.y - m.y) / Math.max(1, livreY)})));
    }

    _clica(tipo, botao) {
        const e = this._estado;
        if (tipo === 'timer') {
            if (botao === 2)
                e.tmCancel();
            else if (e.tm.state === 'idle')
                e.tmStart(5);
            else
                e.tmPauseResume();
        } else if (tipo === 'stopwatch') {
            botao === 2 ? e.swReset() : e.swToggle();
        }
    }

    // ---- conteúdo ----

    _dizeres(tipo) {
        const d = new Date(), e = this._estado, h24 = this._settings.get_boolean('hora-24');
        const {h, m, s} = partes(d, h24), hora = `${h}:${m}:${s}`, data = `${DIAS[d.getDay()]}, ${dataLonga(d)}`;
        const clima = () => {
            const c = agora(this._clima);
            return c ? [c.temp, c.ceu, c.cidade] : ['--°', 'sem clima', ''];
        };
        switch (tipo) {
        case 'date':
            return [`${dois(d.getDate())}/${dois(d.getMonth() + 1)}`, DIAS[d.getDay()]];
        case 'timer':
            return [formatDuration(e.tmRemainingShown()), {idle: 'timer, clique para 5 min',
                paused: 'timer parado'}[e.tm.state] ?? 'timer'];
        case 'stopwatch':
            return [formatDuration(e.swElapsed()), e.sw.running ? 'cronômetro' : 'cronômetro, clique para contar'];
        case 'weather': {
            const [t, ceu, cidade] = clima();
            return [t, [ceu, cidade].filter(Boolean).join(', ')];
        }
        case 'panel':
            return [hora, data, clima().filter(Boolean).join(' ')];
        default:
            return [hora, data];
        }
    }

    _atualiza() {
        if (this._coberto)
            return;
        for (const it of this._itens) {
            const [t, ...pe] = this._dizeres(it.w.kind), dito = pe.map(l => `// ${l.toUpperCase()}`).join('\n');
            if (t !== it.visto)
                it.hora.clutter_text.set_markup(desenho(it.visto = t));
            if (it.pe.text !== dito)
                it.pe.text = dito;
            this._posiciona(it);
        }
    }

    /** Coberto pela barra, nada roda. Sem hora à vista, basta olhar a cada 5 s. */
    _acerta() {
        if (this._tique)
            GLib.source_remove(this._tique);
        this._tique = 0;
        if (this._coberto || !this._itens.length)
            return;
        this._tique = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT,
            this._lista.some(w => ['clock', 'panel'].includes(w.kind)) ? 1 : 5, () => {
            this._atualiza();
            return GLib.SOURCE_CONTINUE;
        });
    }

    // ---- lugar: em % do espaço livre do monitor principal ----

    _espaco(it) {
        const m = Main.layoutManager.primaryMonitor, [, w] = it.ator.get_preferred_width(-1), [, h] = it.ator.get_preferred_height(w);
        return {m, livreX: Math.max(0, (m?.width ?? 0) - w), livreY: Math.max(0, (m?.height ?? 0) - h)};
    }

    _posiciona(it) {
        const {m, livreX, livreY} = this._espaco(it);
        if (m && !it.arrasta)
            it.ator.set_position(m.x + Math.round(livreX * it.w.x / 100), m.y + Math.round(livreY * it.w.y / 100));
    }

    setCovered(on) {
        this._coberto = on;
        this._itens.forEach(it => (it.ator.visible = !on));
        this._atualiza();
        this._acerta();
    }

    destroy() {
        this._settings.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        this._solta();
        this._limpa();
        this._acerta();
    }
}
