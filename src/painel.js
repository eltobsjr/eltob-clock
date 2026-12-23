// SPDX-License-Identifier: MIT
// Painel do relogio na Moldura (contrato `eltobPainel`, da barra Eltob) e o relogio grande da area de trabalho.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Calendar from 'resource:///org/gnome/shell/ui/calendar.js';
import { formatDuration } from './timerlogic.js';
import { weatherPillData } from './weatherview.js';

const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dois = n => String(n).padStart(2, '0');

// matriz 5 x 7 de cada algarismo: as mesmas celulas do quadro do GitHub
const DG = {
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
  3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010001001100',
};

/** Celulas do texto "21:09": { x, y, acesa } em passos de 16 px, e a largura total. */
export function celulas(texto) {
  const out = [];
  let x = 0;
  for (const c of texto) {
    const w = c === ':' ? 1 : 5;
    for (let r = 0; r < 7; r++) {
      for (let k = 0; k < w; k++)
        out.push({ x: x + k * 16, y: r * 16, acesa: c === ':' ? r === 2 || r === 4 : DG[c][r * 5 + k] === '1' });
    }
    x += w * 16 + 16;
  }
  return { out, largura: x - 19 };
}

/** Relogio grande, colado no canto da moldura. Desenha so quando o minuto muda. */
export function relogioGrande(p) {
  const L = celulas('00:00').largura;
  const horas = new St.DrawingArea({ width: L, height: 112 });
  const dia = new St.DrawingArea({ width: L, height: 16, style: 'margin-top: 22px;' });
  const nome = p.texto('', 'em-rlg-dia', { x_expand: true }), data = p.texto('', 'em-rlg-data');
  const caixa = new St.BoxLayout({ style_class: 'em-rlg', orientation: Clutter.Orientation.VERTICAL });
  for (const a of [horas, dia, p.linha('em-rlg-pe', nome, data)]) caixa.add_child(a);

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
  const agora = () => new Date();
  horas.connect('repaint', () => {
    const cr = horas.get_context(), d = agora();
    for (const { x, y, acesa } of celulas(`${dois(d.getHours())}:${dois(d.getMinutes())}`).out) {
      cr.setSourceRGBA(...p.rgb(acesa ? p.COR.folha : p.COR.texto), acesa ? 1 : .08);
      quadrado(cr, x, y, 13, 13);
    }
    cr.$dispose();
  });
  dia.connect('repaint', () => {
    const cr = dia.get_context(), h = agora().getHours(), passo = (L + 3) / 24;
    for (let i = 0; i < 24; i++) {
      cr.setSourceRGBA(...p.rgb(i === h ? p.COR.ocre : i < h ? p.COR.folha : p.COR.texto), i === h ? 1 : i < h ? .5 : .15);
      quadrado(cr, i * passo, i === h ? 0 : 5, passo - 4, i === h ? 16 : 6);
    }
    cr.$dispose();
  });
  let visto = '';
  caixa.poe = () => {
    const d = agora(), chave = `${d.getDate()} ${d.getHours()}:${d.getMinutes()}`;
    if (chave === visto) return;
    visto = chave;
    nome.text = DIAS[d.getDay()];
    data.text = `${d.getDate()} de ${MESES[d.getMonth()]}`;
    horas.queue_repaint();
    dia.queue_repaint();
  };
  caixa.poe();
  return caixa;
}

/** `ext` da o estado (timer e cronometro), o clima e as acoes do menu de sempre. */
export function painel(ext, dm, p, ativo) {
  let semana = 0;
  const st = () => ext._state;
  const eventos = () => dm._eventSource ?? dm._eventsItem?._eventSource;
  const compromissos = () => {
    const hoje = new Date();
    try {
      return eventos()?.getEvents(hoje, new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 7)).slice(0, 2) ?? [];
    } catch {
      return [];
    }
  };
  const falta = d => {
    const min = Math.round((d - Date.now()) / 60000);
    return min <= 0 ? 'agora' : min < 60 ? `${min} min` : min < 1440 ? `${Math.round(min / 60)} h` : `${Math.round(min / 1440)} d`;
  };
  const clima = () => {
    const w = weatherPillData(ext._client);
    return w ? [ext._client.info?.location?.get_name() || 'Clima', w.conditions, w.temp] : null;
  };
  const faixa = () => {
    const l = p.linha('em-semana'), hoje = new Date();
    l.layout_manager.homogeneous = true;
    const ini = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (hoje.getDay() + 6) % 7 + semana * 7);
    ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].forEach((n, i) => {
      const d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i), on = d.toDateString() === hoje.toDateString();
      const c = p.coluna(on ? 'em-dia em-dia-on' : 'em-dia', p.texto(n, 'em-dia-nome', { x_align: Clutter.ActorAlign.CENTER }),
        p.texto(d.getDate(), 'em-dia-num', { x_align: Clutter.ActorAlign.CENTER }));
      l.add_child(c);
    });
    return l;
  };
  const tempo = lista => {
    const t = p.subtitulo('Timer');
    const s = p.seletor(lista.map(m => ({ id: m, nome: String(m) })), null, m => st().tmStart(m));
    const ctl = p.linha('em-conta', p.texto('', 'em-cron', { x_expand: true }));
    const pausa = p.seletor(['Pausar', 'Cancelar'], null, id => (id === 'Pausar' ? st().tmPauseResume() : st().tmCancel()));
    const c = p.coluna('', t, s, ctl, pausa);
    return [c, () => {
      const on = st().tm.state !== 'idle';
      s.visible = !on;
      ctl.visible = pausa.visible = on;
      ctl.get_first_child().text = formatDuration(st().tmRemainingShown());
      pausa.botao('Pausar').child.text = st().tm.state === 'paused' ? 'Continuar' : 'Pausar';
    }];
  };
  const cron = inteiro => {
    const n = p.texto('00:00:00', 'em-cron');
    n.visible = inteiro || st().swElapsed() > 0;
    const s = p.seletor(inteiro ? ['Iniciar', 'Zerar'] : ['Iniciar'], null, id => (id === 'Iniciar' ? st().swToggle() : st().swReset()));
    return [p.coluna('', p.subtitulo('Cronômetro'), n, s), () => {
      const ms = st().swElapsed(), seg = Math.floor(ms / 1000);
      n.text = `${dois(Math.floor(seg / 3600))}:${dois(Math.floor(seg / 60) % 60)}:${dois(seg % 60)}`;
      n.visible = inteiro || ms > 0;
      s.botao('Iniciar').child.text = st().sw.running ? 'Pausar' : ms > 0 ? 'Continuar' : 'Iniciar';
    }];
  };
  const duas = (caixa, painelBarra, tudo) => {
    // calendario e lista de notificacoes proprios, com as mesmas pecas do GNOME: nada sai do menu original
    const cal = new Calendar.Calendar(), msgs = new Calendar.CalendarMessageList();
    cal.add_style_class_name('em-cal');
    if (eventos()) cal.setEventSource(eventos());
    cal.setDate(new Date());
    msgs.add_style_class_name(tudo ? 'em-msgs em-msgs-largo' : 'em-msgs');
    msgs._placeholder.hide();
    msgs._placeholder.connect('notify::visible', () => msgs._placeholder.hide());
    const vazio = p.texto('Nenhuma notificação', 'em-vazio');
    const esq = p.coluna('', cal), dir = p.coluna('');
    esq.x_expand = false;
    esq.set_width(320);
    const fs = [];
    const poe = (onde, x) => {
      const [a, f] = Array.isArray(x) ? x : [x];
      onde.add_child(a);
      if (f) fs.push(f);
    };
    if (tudo) {
      poe(esq, p.subtitulo('Clima'));
      const c = clima();
      poe(esq, c ? p.lista([c]) : p.texto('Sem cidade definida', 'em-vazio'));
      poe(esq, p.seletor(['Escolher cidade'], null, () => {
        painelBarra.fecha(true);
        ext.abreClima();
      }));
    }
    for (const x of [p.subtitulo('Notificações'), vazio, msgs]) poe(dir, x);
    if (tudo) {
      // a lista fica com a coluna inteira; timer e cronometro dividem a linha de baixo
      const embaixo = p.linha('em-duas');
      embaixo.layout_manager.homogeneous = true;
      poe(embaixo, tempo([5, 10, 15, 25, 60]));
      poe(embaixo, cron(false));
      dir.add_child(embaixo);
    } else {
      poe(dir, tempo([5, 10, 15, 25]));
      poe(dir, cron(false));
    }
    caixa.add_child(p.linha('em-duas', esq, dir));
    const lista = () => msgs._messageView.empty;
    fs.push(() => {
      vazio.visible = lista();
      msgs.visible = !lista();
    });
    if (tudo) {
      const fora = fn => () => {
        painelBarra.fecha(true);
        fn();
      };
      const acs = p.acoes([['copy', 'Copiar hora', () => ext._acoes.copyTime()], ['pen', 'Presets', fora(() => ext.abrePagina('presets'))],
        ['image', 'Estilo', fora(() => ext.abrePagina('widgets'))], ['gear', 'Ajustes', fora(() => ext._acoes.openPrefs())],
        ['info', 'Sobre', fora(() => ext._acoes.openAbout())]]);
      acs.style = 'margin-top: 20px;';
      caixa.add_child(acs);
    }
    const solta = st().connectChange(() => painelBarra.atualiza());
    return { atualiza: () => fs.forEach(f => f()), fecha: solta };
  };

  return {
    larguras: [400, 760, 920],
    expandido: true,        // o clique ja abre com tudo
    rola: 'semana',
    altura: 121,
    ativo,
    original: () => dm.menu,
    ilha(caixa) {
      const h = p.texto('', 'em-hora', { x_align: 2 }), m = p.texto('', 'em-hora em-ocre', { x_align: 2 });
      const s = p.texto('', 'em-rotulo', { x_align: 2 }), d = p.texto('', 'em-rotulo', { x_align: 2 });
      const horas = p.coluna('em-ilha-junta', h, m);
      h.height = m.height = 27;
      for (const a of [horas, s, d]) caixa.add_child(a);
      return () => {
        const a = new Date(), t = st();
        h.text = dois(a.getHours());
        m.text = dois(a.getMinutes());
        // timer ou cronometro ligado ocupa a linha do dia, para nao sumir de vista
        s.text = t.tm.state !== 'idle' ? formatDuration(t.tmRemainingShown()) : t.sw.running ? formatDuration(t.swElapsed()) : DIAS[a.getDay()].slice(0, 3);
        s.style_class = t.anything ? 'em-rotulo em-ocre' : 'em-rotulo';
        d.text = `${a.getDate()} ${MESES[a.getMonth()].slice(0, 3)}`;
      };
    },
    resumo(caixa) {
      const l = p.coluna('');
      caixa.add_child(l);
      let visto = null;
      ext._client?.update();
      return () => {
        const evs = compromissos(), c = clima(), chave = JSON.stringify([semana, new Date().getDate(), evs.map(e => [e.summary, falta(e.date)]), c]);
        if (chave === visto) return;
        visto = chave;
        l.destroy_all_children();
        l.add_child(faixa());
        l.add_child(p.lista([...evs.map(e => [`${dois(e.date.getHours())}:${dois(e.date.getMinutes())}`, e.summary, falta(e.date)]),
          ...(evs.length ? [] : [['Agenda', 'Nada nos próximos dias', '']]), c ?? ['Clima', 'Escolher cidade', '']]));
      };
    },
    menu: (caixa, b) => duas(caixa, b, false),
    tudo: (caixa, b) => duas(caixa, b, true),
    rolar(d) {
      semana += d;
    },
    aoFechar() {
      semana = 0;
    },
    relogioGrande: () => relogioGrande(p),
    /** A barra desenha o relogio grande; o widget de sempre se recolhe enquanto isso. */
    cobre: on => ext._desk?.setCovered(on),
  };
}
