// SPDX-License-Identifier: MIT
// O painel do Relógio (contrato em docs/contrato.md, no Eltob UI) e o relógio grande da área de trabalho.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Calendar from 'resource:///org/gnome/shell/ui/calendar.js';
import {G, LARGURA, layout} from './blocos.js';
import {agora, motivo, proximas} from './clima.js';
import {ALTO, DIAS, LARGO, SEGUNDOS, celulas, dataCurta, dataLonga, diaCurto, falta, horaCurta, partes} from './hora.js';
import * as p from './pecas.js';
import {formatDuration} from './timerlogic.js';

const TEMPOS = [5, 10, 15, 25, 60], CENTRO = Clutter.ActorAlign.CENTER;
const CURTO = ['calendario:0:2', 'hora:2:2', 'notificacoes:2:2', 'timer:2:2'], CURTO_LARGURA = 712;

const quadrado = (cr, x, y, w, h) => {
    const r = Math.min(3, w / 2, h / 2);
    cr.newSubPath();
    cr.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
    cr.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    cr.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    cr.arc(x + r, y + r, r, Math.PI, 1.5 * Math.PI);
    cr.closePath();
    cr.fill();
};

/** Chama `fn` na virada de cada segundo, só enquanto `ator` está à vista. */
function cadaSegundo(ator, fn) {
    let tique = 0;
    const para = () => {
        if (tique)
            GLib.source_remove(tique);
        tique = 0;
    };
    const marca = () => {
        tique = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1005 - Date.now() % 1000, () => {
            tique = 0;
            fn();
            marca();
            return GLib.SOURCE_REMOVE;
        });
    };
    const acerta = () => {
        para();
        if (ator.mapped) {
            fn();
            marca();
        }
    };
    ator.connect('notify::mapped', acerta);
    ator.connect('destroy', para);
    acerta();
}

/** A hora em quadradinhos, com os segundos menores e em ocre. Horas e segundos são desenhos à parte: só o que mudou é refeito. */
function mostrador(h24, escala = 1) {
    const area = (x, y, w, h) => new St.DrawingArea({x: x * escala, y: y * escala,
        width: Math.ceil(w * escala), height: Math.ceil(h * escala)});
    const horas = area(0, 0, celulas('00:00').largura, ALTO), {x: sx, y: sy, largura, escala: menor} = SEGUNDOS;
    const segundos = area(sx, sy, largura, ALTO - sy);
    const pinta = (a, cor, tamanho, texto) => a.connect('repaint', () => {
        const cr = a.get_context();
        cr.scale(tamanho, tamanho);
        for (const {x, y, acesa} of celulas(texto(partes(new Date(), h24))).out) {
            cr.setSourceRGBA(...p.rgb(acesa ? p.COR[cor] : p.COR.texto), acesa ? 1 : .08);
            quadrado(cr, x, y, 13, 13);
        }
        cr.$dispose();
    });
    pinta(horas, 'folha', escala, t => `${t.h.padStart(2, ' ')}:${t.m}`);
    pinta(segundos, 'ocre', escala * menor, t => t.s);
    const w = new St.Widget({width: Math.ceil(LARGO * escala), height: Math.ceil(ALTO * escala)});
    w.add_child(horas);
    w.add_child(segundos);
    let visto = '';
    cadaSegundo(w, () => {
        const d = new Date(), minuto = `${d.getHours()}:${d.getMinutes()}`;
        if (minuto !== visto)
            horas.queue_repaint();
        visto = minuto;
        segundos.queue_repaint();
    });
    return w;
}

/** Relógio grande, colado no canto da moldura. */
function relogioGrande(h24) {
    const L = LARGO, fio = {x_expand: true}, horas = mostrador(h24);
    const dia = new St.DrawingArea({width: L, height: 16, style: 'margin-top: 25px;'});
    const nome = p.texto('', 'em-rlg-dia', fio), data = p.texto('', 'em-rlg-data');
    const caixa = p.coluna('em-rlg', horas, dia, p.linha('em-rlg-pe', nome, data));
    caixa.x_expand = false;
    // o dia em 24 riscos: os que passaram, a hora de agora e os que faltam
    dia.connect('repaint', () => {
        const cr = dia.get_context(), h = new Date().getHours(), passo = (L + 3) / 24;
        for (let i = 0; i < 24; i++) {
            cr.setSourceRGBA(...p.rgb(i === h ? p.COR.ocre : i < h ? p.COR.folha : p.COR.texto), i === h ? 1 : i < h ? .5 : .15);
            quadrado(cr, i * passo, i === h ? 0 : 5, passo - 4, i === h ? 16 : 6);
        }
        cr.$dispose();
    });
    let visto = '';
    caixa.poe = () => {
        const d = new Date(), chave = `${d.getDate()} ${d.getHours()}:${d.getMinutes()}`;
        if (chave === visto)
            return;
        visto = chave;
        nome.text = DIAS[d.getDay()];
        data.text = dataLonga(d);
        dia.queue_repaint();
    };
    caixa.poe();
    return caixa;
}

/** `ext`: a extensão, com o estado do timer, o clima e as ações; `dm`: o botão do relógio do GNOME, de onde vem a agenda. */
export function painel(ext, dm) {
    const s = ext._settings, st = ext._state, gosto = ext.gosto;
    let semana = 0;
    const eventos = () => dm._eventSource ?? dm._eventsItem?._eventSource;
    const compromissos = n => {
        const hoje = new Date();
        try {
            return eventos()?.getEvents(hoje, new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 7)).slice(0, n) ?? [];
        } catch {
            return [];
        }
    };
    const agenda = n => {
        const l = compromissos(n).map(e => [horaCurta(e.date, gosto.h24), e.summary, falta(e.date)]);
        return l.length ? l : [['Agenda', 'Nada nos próximos dias', '']];
    };
    /** Um pedaço refeito só quando `chave()` muda. */
    const vivo = (chave, monta) => {
        const c = p.coluna('');
        let visto = null;
        return [c, () => {
            const k = JSON.stringify(chave());
            if (k === visto)
                return;
            visto = k;
            c.destroy_all_children();
            monta(c);
        }];
    };
    const faixa = () => {
        const l = p.linha('em-semana'), hoje = new Date();
        l.layout_manager.homogeneous = true;
        for (let i = 0; i < 7; i++) {
            const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (hoje.getDay() + 6) % 7 + semana * 7 + i);
            l.add_child(p.coluna(d.toDateString() === hoje.toDateString() ? 'em-dia em-dia-on' : 'em-dia',
                p.texto(diaCurto(d), 'em-dia-nome', {x_align: CENTRO}), p.texto(d.getDate(), 'em-dia-num', {x_align: CENTRO})));
        }
        return l;
    };

    // ---- blocos do laboratório ----
    const hora = (_b, _l, colunas) => {
        const nome = p.texto('', 'em-rlg-dia', {x_align: Clutter.ActorAlign.END}), data = p.texto('', 'em-pe',
            {x_align: Clutter.ActorAlign.END});
        const lado = p.coluna('', nome, data), l = p.linha('', mostrador(gosto.h24, colunas > 2 ? .8 : .5), lado);
        lado.set({x_expand: true, y_align: CENTRO});
        return [l, () => {
            const d = new Date();
            nome.text = DIAS[d.getDay()];
            data.text = dataLonga(d);
        }];
    };
    const titulado = (titulo, ...partes_) => {
        const v = partes_.map(x => (Array.isArray(x) ? x : [x]));
        return [p.coluna('', p.subtitulo(titulo), v.map(x => x[0])), () => v.forEach(([, f]) => f?.())];
    };
    const calendario = () => {
        const cal = new Calendar.Calendar();
        cal.add_style_class_name('em-cal');
        cal.x_align = CENTRO;
        cal.x_expand = true;
        if (eventos())
            cal.setEventSource(eventos());
        cal.setDate(new Date());
        return cal;
    };
    const notificacoes = (_b, largura) => {
        // uma lista nossa, com as mesmas peças do GNOME: nada sai do menu original
        const msgs = new Calendar.CalendarMessageList(), vazio = p.texto('Nenhuma notificação', 'em-vazio');
        msgs.add_style_class_name('em-msgs');
        msgs.style = `width: ${largura}px;`;
        msgs._placeholder?.hide();
        msgs._placeholder?.connect('notify::visible', () => msgs._placeholder.hide());
        return titulado('Notificações', vazio, [msgs, () => {
            vazio.visible = msgs._messageView.empty;
            msgs.visible = !vazio.visible;
        }]);
    };
    const clima = (b, _l, colunas) => vivo(() => [agora(ext._client), motivo(ext._client), proximas(ext._client)], c => {
        const w = agora(ext._client);
        c.add_child(p.subtitulo(w && colunas === 1 ? w.cidade : 'Clima'));
        if (!w) {
            c.add_child(p.paragrafo(motivo(ext._client), 'em-vazio'));
            c.add_child(p.acaoUnica('Escolher cidade', () => {
                b.fecha(true);
                ext.abreClima();
            }));
            return;
        }
        if (colunas === 1) {
            c.add_child(p.texto(w.temp, 'em-cron'));
            c.add_child(p.texto(w.ceu, 'em-pe'));
            return;
        }
        c.add_child(p.lista([[w.cidade, [w.ceu, w.max && `máxima ${w.max}`, w.min && `mínima ${w.min}`].filter(Boolean).join(', '),
            w.temp]]));
        const horas = proximas(ext._client);
        if (horas.length) {
            const l = p.linha('', horas.map(([h, t]) => p.coluna('em-dia', p.texto(h, 'em-dia-nome', {x_align: CENTRO}),
                p.texto(t, 'em-dia-num', {x_align: CENTRO}))));
            l.layout_manager.homogeneous = true;
            c.add_child(l);
        }
    });
    const timer = () => {
        const meu = s.get_int('timer-meu'), lista = [...new Set([...TEMPOS, ...meu ? [meu] : []])].sort((a, b) => a - b);
        const escolhe = p.seletor(lista.map(m => ({id: m, nome: String(m)})), null, m => st.tmStart(m));
        const quanto = p.texto('', 'em-cron', {x_expand: true});
        const pausa = p.seletor(['Pausar', 'Cancelar'], null, id => (id === 'Pausar' ? st.tmPauseResume() : st.tmCancel()));
        return titulado('Timer, em minutos', [p.coluna('', escolhe, quanto, pausa), () => {
            const on = st.tm.state !== 'idle';
            escolhe.visible = !on;
            quanto.visible = pausa.visible = on;
            quanto.text = formatDuration(st.tmRemainingShown());
            pausa.botao('Pausar').child.text = st.tm.state === 'paused' ? 'Continuar' : 'Pausar';
        }]);
    };
    const cronometro = () => {
        const n = p.texto('', 'em-cron');
        const bs = p.seletor(['Iniciar', 'Zerar'], null, id => (id === 'Iniciar' ? st.swToggle() : st.swReset()));
        return titulado('Cronômetro', [p.coluna('', n, bs), () => {
            const ms = st.swElapsed();
            n.text = formatDuration(ms);
            n.visible = bs.botao('Zerar').visible = ms > 0;
            bs.botao('Iniciar').child.text = st.sw.running ? 'Pausar' : ms > 0 ? 'Continuar' : 'Iniciar';
        }]);
    };
    const BLOCO = {
        hora, calendario, notificacoes, clima, timer, cronometro,
        semana: () => vivo(() => [semana, new Date().getDate()], c => c.add_child(faixa())),
        agenda: () => vivo(() => agenda(4), c => {
            c.add_child(p.subtitulo('Agenda'));
            c.add_child(p.lista(agenda(4)));
        }),
        acoes: b => p.seletor(['Copiar a hora', 'Ajustes'], null, id => {
            if (id === 'Ajustes') {
                b.fecha(true);
                ext.abreAjustes();
            } else {
                ext.copiaHora();
            }
        }),
    };
    const monta = (caixa, b, itens, total) => {
        ext._client?.update();
        const vao = s.get_int('painel-vao'), cel = (total - vao * (G.colunas - 1)) / G.colunas;
        // 28: a margem de dentro de um bloco
        const [a, atualiza] = p.mosaico(G, itens, vao, (id, w) => BLOCO[id](b, Math.floor(w * cel + (w - 1) * vao) - 28, w));
        caixa.add_child(a);
        return {atualiza, fecha: st.connectChange(() => b.atualiza())};
    };

    return {
        larguras: [400, CURTO_LARGURA + 48, LARGURA + 48],
        expandido: true,        // o clique já abre com tudo
        rola: 'semana',
        altura: 121,
        ilha(caixa, p_) {
            const canto = {x_align: CENTRO};
            const h = p_.texto('', 'em-hora', canto), m = p_.texto('', 'em-hora em-ocre', canto);
            const dia = p_.texto('', 'em-rotulo', canto), data = p_.texto('', 'em-rotulo', canto);
            h.height = m.height = 27;
            for (const a of [p_.coluna('em-ilha-junta', h, m), dia, data])
                caixa.add_child(a);
            return () => {
                const d = new Date(), t = partes(d, gosto.h24);
                h.text = t.h;
                m.text = t.m;
                // timer ou cronômetro ligado ocupa a linha do dia, para não sumir de vista
                const conta = st.tm.state !== 'idle' ? st.tmRemainingShown() : st.sw.running ? st.swElapsed() : null;
                dia.text = conta === null ? diaCurto(d) : formatDuration(conta);
                dia.visible = conta !== null || gosto.dia;
                dia.style_class = conta === null ? 'em-rotulo' : 'em-rotulo em-ocre';
                data.text = dataCurta(d);
                data.visible = gosto.data;
            };
        },
        resumo(caixa) {
            ext._client?.update();
            const hora = p.linha('', mostrador(gosto.h24, .6));
            hora.style = 'margin: 4px 0 16px;';
            caixa.add_child(hora);
            const w = () => agora(ext._client);
            const [a, f] = vivo(() => [semana, new Date().getDate(), agenda(2), w()], c => {
                c.add_child(faixa());
                c.add_child(p.lista([...agenda(2), w() ? [w().cidade, w().ceu, w().temp] : ['Clima', motivo(ext._client), '']]));
            });
            caixa.add_child(a);
            return f;
        },
        menu: (caixa, b) => monta(caixa, b, G.le(CURTO), CURTO_LARGURA),
        tudo: (caixa, b) => monta(caixa, b, layout(s.get_strv('painel-blocos')), LARGURA),
        montar: () => ext.abreAjustes('laboratorio'),
        rolar(d) {
            semana += d;
        },
        aoFechar() {
            semana = 0;
        },
        relogioGrande: () => (s.get_boolean('relogio-grande') ? relogioGrande(gosto.h24) : null),
        /** Com o relógio grande da barra à vista, os widgets daqui se recolhem. */
        cobre: on => ext._desk?.setCovered(on && s.get_boolean('relogio-grande')),
    };
}
