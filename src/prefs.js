// SPDX-License-Identifier: MIT
// Configurações do Relógio. A janela e os controles são os de ajustes.js, iguais em todas as extensões Eltob.
import Gio from 'gi://Gio';
import GioUnix from 'gi://GioUnix';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import * as A from './ajustes.js';
import * as lab from './blocos.js';
import {DIAS, LARGO, SEGUNDOS, celulas, dataCurta, dataLonga, diaCurto, partes} from './hora.js';
import {laboratorio} from './laboratorio.js';
import {coresDe} from './tema-prefs.js';
import * as W from './widgetlogic.js';

const tinta = (cr, hex, a = 1) => cr.setSourceRGBA(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), a);

/** Refaz `fn` quando algum ajuste muda e a cada segundo, enquanto `w` existir. */
function aoVivo(s, w, fn) {
    const sinal = s.connect('changed', fn), tique = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
        fn();
        return GLib.SOURCE_CONTINUE;
    });
    w.connect('destroy', () => {
        s.disconnect(sinal);
        GLib.source_remove(tique);
    });
    fn();
}

/** A ilha da barra e o relógio grande, com a hora de agora e as cores do tema. */
function previa(s) {
    const on = k => s.get_boolean(k), rotulo = (cls = 'ej-sub') => A.texto('', cls, {xalign: .5, wrap: false});
    const h = rotulo('ej-hora'), m = rotulo('ej-hora ej-minuto'), dia = rotulo(), data = rotulo();
    const ilha = A.coluna(0, 'ej-ilha', h, m, dia, data);
    ilha.set({valign: Gtk.Align.CENTER, halign: Gtk.Align.CENTER, width_request: 76});
    const largura = LARGO, escala = .7, quadro = new Gtk.DrawingArea({content_width: Math.ceil(largura * escala),
        content_height: Math.ceil(150 * escala)});
    quadro.set_draw_func((_a, cr) => {
        const cor = coresDe('eltob-clock'), d = new Date(), t = partes(d, on('hora-24')), agora = d.getHours(), passo = (largura + 3) / 24;
        cr.scale(escala, escala);
        const matriz = (texto, acende) => {
            for (const {x, y, acesa} of celulas(texto).out) {
                tinta(cr, acesa ? acende : cor.text, acesa ? 1 : .08);
                cr.rectangle(x, y, 13, 13);
                cr.fill();
            }
        };
        matriz(`${t.h.padStart(2, ' ')}:${t.m}`, cor.green);
        cr.save();
        cr.translate(SEGUNDOS.x, SEGUNDOS.y);
        cr.scale(SEGUNDOS.escala, SEGUNDOS.escala);
        matriz(t.s, cor.accent);
        cr.restore();
        for (let i = 0; i < 24; i++) {
            tinta(cr, i === agora ? cor.accent : i < agora ? cor.green : cor.text, i === agora ? 1 : i < agora ? .5 : .15);
            cr.rectangle(i * passo, i === agora ? 134 : 139, passo - 4, i === agora ? 16 : 6);
            cr.fill();
        }
        cr.$dispose();
    });
    const nome = A.texto('', 'ej-nome', {hexpand: true}), longa = A.texto('', 'ej-sub');
    const grande = A.coluna(10, '', quadro, A.linhaDe(10, '', nome, longa)), sem = A.texto('Relógio grande escondido', 'ej-sub',
        {xalign: .5});
    grande.set({valign: Gtk.Align.CENTER, halign: Gtk.Align.CENTER});
    const lado = A.coluna(0, '', grande, sem);
    lado.set({hexpand: true, valign: Gtk.Align.CENTER});
    const tudo = A.linhaDe(28, 'ej-previa', ilha, lado);
    aoVivo(s, tudo, () => {
        const d = new Date(), t = partes(d, on('hora-24'));
        [h.label, m.label, dia.label, data.label] = [t.h, t.m, diaCurto(d), dataCurta(d)];
        [nome.label, longa.label] = [DIAS[d.getDay()], dataLonga(d)];
        dia.visible = on('mostra-dia');
        data.visible = on('mostra-data');
        grande.visible = on('relogio-grande');
        sem.visible = !grande.visible;
        quadro.queue_draw();
    });
    return tudo;
}

function relogio(s) {
    const formato = A.segmentos([[true, '24 h'], [false, '12 h']], s.get_boolean('hora-24'), v => s.set_boolean('hora-24', v));
    return [previa(s),
        A.grupo('Na barra', A.linha('Formato', '', formato), A.interruptor(s, 'mostra-dia', 'Dia da semana'), A.interruptor(s,
            'mostra-data', 'Data')),
        A.grupo('Na mesa', A.interruptor(s, 'relogio-grande', 'Relógio grande', 'O quadro de luzes no canto da tela, com a Barra lateral')),
        A.aparencia('eltob-clock'),
        A.texto('Feito a partir do Numeric Clock, de Nick Otmazgin (licença MIT).', 'ej-sub', {margin_top: 18, margin_start: 4})];
}

/** Um de cada tipo: ligar põe na mesa, e aí aparecem a cor e o tamanho. */
function widgets(s) {
    const casa = A.coluna(10, ''), le = () => W.le(s.get_string('desktop-widgets')), grava = l => s.set_string('desktop-widgets',
        W.escreve(l));
    const monta = () => A.troca(casa, ...Object.entries(W.TIPOS).map(([tipo, nome]) => {
        const w = le().find(x => x.kind === tipo), sw = new Gtk.Switch({active: !!w});
        sw.connect('notify::active', () => {
            grava(sw.active ? W.poe(le(), tipo) : W.tira(le(), tipo));
            A.depois(200, monta);       // deixa a chave terminar de andar
        });
        if (!w)
            return A.coluna(0, 'ej-grupo', A.linha(nome, '', sw));
        const ids = Object.keys(W.CORES), cor = new Gtk.DropDown({model: Gtk.StringList.new(Object.values(W.CORES)),
            selected: ids.indexOf(w.accent)});
        cor.connect('notify::selected', () => grava(W.muda(le(), tipo, {accent: ids[cor.selected]})));
        return A.coluna(0, 'ej-grupo', A.linha(nome, '', sw), A.linha('Cor', '', cor),
            A.linha('Tamanho', '', A.numero(w.size, W.TAMANHO, `Tamanho de ${nome}`, n => grava(W.muda(le(), tipo, {size: n})))));
    }));
    monta();
    return [A.texto('Ficam no papel de parede, atrás das janelas: arraste cada um para o lugar que quiser. Com a Barra lateral ligada, ' +
        'o relógio grande toma o lugar deles.', 'ej-sub', {margin_bottom: 14}), casa];
}

/** A cidade escolhida no aplicativo Clima. */
function cidade() {
    try {
        const v = new Gio.Settings({schema_id: 'org.gnome.shell.weather'}).get_value('locations').deepUnpack()[0];
        return v.deepUnpack()[1].deepUnpack()[0] || '';
    } catch {
        return '';
    }
}

function tempo(s) {
    const app = GioUnix.DesktopAppInfo.new('org.gnome.Weather.desktop');
    const escolhe = A.botao(app ? 'Abrir o Clima' : 'Não instalado', () => app.launch([], null));
    escolhe.sensitive = !!app;
    return [A.grupo('Timer', A.interruptor(s, 'timer-sound', 'Som ao terminar', 'O aviso aparece de qualquer jeito'),
        A.inteiro(s, 'timer-meu', 'Um tempo a mais', {min: 0, max: 180, passo: 5, escreve: n => (n ? `${n} min` : 'Nenhum')},
            'Junto de 5, 10, 15, 25 e 60 minutos')),
    A.grupo('Clima', A.linha('Cidade', cidade() || 'Escolhida no aplicativo Clima, do GNOME', escolhe),
        A.interruptor(s, 'weather-auto-location', 'Usar a localização', 'Liga a localização automática do clima do GNOME'))];
}

export default class RelogioPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const s = this.getSettings();
        A.janela(window, {id: 'eltob-clock', nome: 'Relógio', icone: A.icone(`${this.path}/icons/eltob-clock-symbolic.svg`),
            versao: this.metadata['version-name'].split(' ')[0], ajustes: s,
            paginas: [{id: 'relogio', nome: 'Relógio', monta: () => relogio(s)},
                {id: 'laboratorio', nome: 'Laboratório', monta: () => laboratorio(s, lab)},
                {id: 'widgets', nome: 'Widgets', monta: () => widgets(s)}, {id: 'tempo', nome: 'Timer e clima', monta: () => tempo(s)}]});
    }
}
