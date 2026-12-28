// Laboratório: monta o painel de uma extensão arrastando blocos. A página das configurações, igual em todas.
// Arrastar da gaveta ou dentro da tela, clicar para escolher o tamanho; no teclado: setas movem, + e − trocam o tamanho,
// Delete tira. Grava na hora em `painel-blocos`; layouts com nome ficam em `painel-salvos`. As contas estão em grade.js.
// Arquivo compartilhado: a origem é ~/dev/linux/eltob-ui/ui (copiado por `eltob sincroniza`).
import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import GObject from 'gi://GObject';
import Gtk from 'gi://Gtk';
import {coresDe} from './tema-prefs.js';
import {coluna, linhaDe, texto, botao, grupo, linha, numero, segmentos} from './ajustes.js';

const limpa = w => {
    for (let f; (f = w.get_first_child());)
        w.remove(f);
};
const nomeLargura = (w, colunas) => (w === colunas ? 'Inteiro' : w * 2 === colunas ? 'Metade' : w * 4 === colunas ? 'Um quarto' :
    w * 3 === colunas ? 'Um terço'
    : w * 3 === colunas * 2 ? 'Dois terços' : `${w} de ${colunas}`);

/** Desenho de exemplo de um bloco: o painel de verdade mostra os valores ao vivo. */
function amostra(b, cor) {
    const c = coluna(2, 'ej-bloco'), [tipo, ...d] = b.amostra;
    c.overflow = Gtk.Overflow.HIDDEN;
    c.append(texto(b.nome, 'ej-sub', {wrap: false, ellipsize: 3}));
    if (tipo === 'medida') {
        c.append(texto(d[0], 'ej-valor', {wrap: false, ellipsize: 3}));
        c.append(new Gtk.ProgressBar({fraction: d[1]}));
    } else if (tipo === 'botoes') {
        const l = linhaDe(4, '', ...d[0].map((n, i) => texto(n, i === d[1] ? 'ej-falso ej-on' : 'ej-falso', {xalign: .5, wrap: false,
            ellipsize: 3, hexpand: true})));
        l.homogeneous = true;
        c.append(l);
    } else if (tipo === 'lista') {
        d[0].forEach(([a, v]) => c.append(linhaDe(8, '', texto(a, '', {hexpand: true, wrap: false, ellipsize: 3}), texto(v, 'ej-sub',
            {wrap: false}))));
    } else if (tipo === 'grafico') {
        const a = new Gtk.DrawingArea({hexpand: true, vexpand: true});
        a.set_draw_func((_a, cr, w, h) => {
            d[0].forEach(([k, pontos]) => {
                cr.setSourceRGBA(...[1, 3, 5].map(i => parseInt(cor[k].slice(i, i + 2), 16) / 255), 1);
                cr.setLineWidth(2);
                pontos.forEach((y, i) => cr[i ? 'lineTo' : 'moveTo'](2 + i / (pontos.length - 1) * (w - 4), h - 3 - y * (h - 6)));
                cr.stroke();
            });
            cr.$dispose();
        });
        c.append(a);
    } else {
        c.append(texto(d[0], '', {ellipsize: 3, lines: 3}));
    }
    return c;
}

/** `lab`: o que o blocos.js da extensão exporta: {id, G, BLOCOS, PRONTOS, LARGURA}. */
export function laboratorio(s, {id: ext, G, BLOCOS, PRONTOS, LARGURA}) {
    // painel largo pede miniatura larga: a gaveta passa para baixo dela
    const largo = LARGURA > 600, TELA = largo ? 656 : 412;
    const cor = coresDe(ext), escala = TELA / LARGURA, padrao = G.le(PRONTOS[0].itens);
    const vao = () => s.get_int('painel-vao'), itens = () => {
        const l = G.le(s.get_strv('painel-blocos'));
        return l.length ? l : padrao;
    };
    const altoDe = i => (typeof BLOCOS[i.id].alto === 'number' ? BLOCOS[i.id].alto : BLOCOS[i.id].alto[i.w]);
    const alto = i => altoDe(i) * escala, salvos = () => G.leSalvos(s.get_string('painel-salvos'));
    const antes = [];
    let eleito = null, leva = null, previsto = null;
    const grava = novos => {
        if (!novos.length || G.iguais(novos, itens()))
            return arruma(itens());
        antes.push(itens());
        s.set_strv('painel-blocos', G.escreve(novos));
    };

    // ---- a tela ----
    const tela = new Gtk.Fixed({width_request: TELA, overflow: Gtk.Overflow.HIDDEN}), pecas = new Map();
    const peca = id => {
        if (pecas.has(id))
            return pecas.get(id);
        const w = amostra(BLOCOS[id], cor);
        w.focusable = true;
        w.update_property([Gtk.AccessibleProperty.LABEL], [`Bloco ${BLOCOS[id].nome}`]);
        const clique = new Gtk.GestureClick();
        clique.connect('released', () => w.grab_focus());
        w.add_controller(clique);
        const foco = new Gtk.EventControllerFocus();
        foco.connect('enter', () => elege(id));
        w.add_controller(foco);
        const teclas = new Gtk.EventControllerKey();
        teclas.connect('key-pressed', (_c, k) => tecla(id, k));
        w.add_controller(teclas);
        arrastavel(w, (x, y) => ({id, w: itens().find(i => i.id === id).w, dx: x, dy: y}));
        const p = {w, x: 0, y: 0, novo: true};
        pecas.set(id, p);
        tela.put(w, 0, 0);
        return p;
    };
    const arruma = lista => {
        const {caixas, altura} = G.mede(lista, TELA, vao() * escala, alto);
        for (const [id, p] of pecas) {
            if (!lista.some(i => i.id === id)) {
                p.anda?.skip();
                tela.remove(p.w);
                pecas.delete(id);
            }
        }
        for (const c of caixas) {
            const p = peca(c.id), {x, y} = p;
            p.w.set_size_request(Math.floor(c.w), Math.floor(c.h));
            p.w[leva?.id === c.id ? 'add_css_class' : 'remove_css_class']('ej-vaga');
            p.w[!leva && eleito === c.id ? 'add_css_class' : 'remove_css_class']('ej-eleito');
            p.anda?.pause();
            if (p.novo) {
                p.novo = false;
                [p.x, p.y] = [c.x, c.y];
                tela.move(p.w, c.x, c.y);
            } else if (x !== c.x || y !== c.y) {
                p.anda = new Adw.TimedAnimation({widget: tela, value_from: 0, value_to: 1, duration: 160,
                    target: Adw.CallbackAnimationTarget.new(v => {
                    [p.x, p.y] = [x + (c.x - x) * v, y + (c.y - y) * v];
                    tela.move(p.w, p.x, p.y);
                })});
                p.anda.play();
            }
        }
        // sobra embaixo para soltar no fim
        tela.height_request = Math.ceil(altura) + 64;
    };

    // ---- arrastar ----
    const arrastavel = (w, info) => {
        const f = new Gtk.DragSource({actions: Gdk.DragAction.MOVE});
        f.connect('prepare', (_f, x, y) => {
            leva = info(x, y);
            return Gdk.ContentProvider.new_for_value(leva.id);
        });
        f.connect('drag-begin', () => f.set_icon(new Gtk.WidgetPaintable({widget: w}).get_current_image(), leva.dx, leva.dy));
        f.connect('drag-end', () => {
            leva = previsto = null;
            arruma(itens());
        });
        w.add_controller(f);
    };
    const alvo = Gtk.DropTarget.new(GObject.TYPE_STRING, Gdk.DragAction.MOVE);
    const preve = (x, y) => {
        if (!leva)
            return 0;
        const novo = G.solta(itens(), leva, x - (leva.gaveta ? TELA / G.colunas / 2 : leva.dx), y, TELA, vao() * escala, alto);
        if (!previsto || !G.iguais(novo, previsto))
            arruma(previsto = novo);
        return Gdk.DragAction.MOVE;
    };
    alvo.connect('enter', (_t, x, y) => preve(x, y));
    alvo.connect('motion', (_t, x, y) => preve(x, y));
    alvo.connect('leave', () => {
        previsto = null;
        arruma(itens());
    });
    alvo.connect('drop', (_t, _v, x, y) => {
        if (!preve(x, y))
            return false;
        const novo = previsto;
        eleito = leva.id;
        leva = previsto = null;
        grava(novo);
        pecas.get(eleito)?.w.grab_focus();      // dali em diante, as setas movem
        return true;
    });
    tela.add_controller(alvo);

    // ---- o bloco escolhido ----
    const barra = linhaDe(10, 'ej-linha');
    barra.height_request = 52;      // altura fixa: escolher um bloco não empurra a tela
    const mostraBarra = () => {
        limpa(barra);
        const i = itens().find(x => x.id === eleito);
        if (!i) {
            barra.append(texto('Arraste os blocos. Clique em um para mudar o tamanho ou tirar', 'ej-sub', {hexpand: true}));
            return;
        }
        const ls = [...BLOCOS[i.id].larguras].sort((a, b) => a - b);
        barra.append(texto(BLOCOS[i.id].nome, 'ej-nome', {hexpand: true}));
        if (ls.length > 1)
            barra.append(segmentos(ls.map(w => [w, nomeLargura(w, G.colunas)]), i.w, w => grava(G.estica(itens(), i.id, w))));
        barra.append(botao('Tirar', () => tira(i.id), 'ej-perigo'));
    };
    const elege = id => {
        if (eleito === id)
            return;
        eleito = id;
        pecas.forEach((p, k) => p.w[k === id ? 'add_css_class' : 'remove_css_class']('ej-eleito'));
        mostraBarra();
    };
    const tira = id => {
        const novos = G.tira(itens(), id);
        if (!novos.length)
            return;
        eleito = null;
        grava(novos);
    };
    const tecla = (id, k) => {
        const l = itens(), i = l.find(x => x.id === id), ls = [...BLOCOS[id].larguras].sort((a, b) => a - b);
        const passo = {[Gdk.KEY_Left]: [-1, 0], [Gdk.KEY_Right]: [1, 0], [Gdk.KEY_Up]: [0, -1], [Gdk.KEY_Down]: [0, 1]}[k];
        const tam = {[Gdk.KEY_plus]: 1, [Gdk.KEY_KP_Add]: 1, [Gdk.KEY_equal]: 1, [Gdk.KEY_minus]: -1, [Gdk.KEY_KP_Subtract]: -1}[k];
        if (passo)
            grava(G.move(l, id, ...passo));
        else if (tam)
            grava(G.estica(l, id, ls[ls.indexOf(i.w) + tam] ?? i.w));
        else if (k === Gdk.KEY_Delete || k === Gdk.KEY_BackSpace)
            tira(id);
        else
            return false;
        return true;
    };

    // ---- gaveta ----
    const gaveta = coluna(4, 'ej-gaveta');
    const mostraGaveta = () => {
        limpa(gaveta);
        const usados = new Set(itens().map(i => i.id)), grupos = Map.groupBy(Object.entries(BLOCOS).filter(([id]) => !usados.has(id)), ([,
            b]) => b.grupo);
        for (const [nome, lista] of grupos) {
            gaveta.append(texto(nome, 'ej-sub', {margin_start: 6, margin_top: 4}));
            const fila = largo ? new Adw.WrapBox({child_spacing: 6, line_spacing: 6}) : gaveta;
            if (largo)
                gaveta.append(fila);
            for (const [id, b] of lista) {
                const w = botao(b.nome, () => {
                    eleito = id;
                    grava(G.poe(itens(), id));
                }, '', {tooltip_text: 'Arraste para a tela, ou clique para pôr no fim', halign: Gtk.Align.FILL});
                w.child.xalign = 0;
                arrastavel(w, (x, y) => ({id, w: b.larguras[0], dx: x, dy: y, gaveta: true}));
                fila.append(w);
            }
        }
        if (!grupos.size)
            gaveta.append(texto('Todos os blocos estão no painel', 'ej-sub'));
    };
    const volta = Gtk.DropTarget.new(GObject.TYPE_STRING, Gdk.DragAction.MOVE);
    volta.connect('drop', () => {
        const id = leva?.gaveta ? null : leva?.id;
        leva = previsto = null;
        if (id)
            tira(id);
        return !!id;
    });
    gaveta.add_controller(volta);

    // ---- layouts ----
    const prontos = linhaDe(6, ''), meus = coluna(4, '');
    const nome = new Gtk.Entry({placeholder_text: 'Nome do layout', max_length: 40, hexpand: true});
    const salvar = botao('Salvar', () => {
        s.set_string('painel-salvos', G.escreveSalvos(G.salva(salvos(), nome.text, itens())));
        nome.text = '';
    }, 'ej-principal');
    const acerta = () => {
        const t = nome.text.trim().toLowerCase();
        salvar.sensitive = !!t;
        salvar.label = salvos().some(l => l.nome.toLowerCase() === t) ? 'Substituir' : 'Salvar';
    };
    nome.connect('changed', acerta);
    nome.connect('activate', () => salvar.sensitive && salvar.emit('clicked'));
    const cartao = (dito, lista) => {
        const b = botao(dito, () => grava(lista));
        if (G.iguais(lista, itens()))
            b.add_css_class('ej-principal');
        return b;
    };
    const mostraLayouts = () => {
        limpa(prontos);
        limpa(meus);
        PRONTOS.forEach(p => prontos.append(cartao(p.nome, G.le(p.itens))));
        for (const l of salvos()) {
            const b = cartao(l.nome, l.itens);
            b.hexpand = true;
            let certeza = false;
            meus.append(linhaDe(6, '', b, botao('Apagar', x => {
                if (!certeza) {
                    certeza = true;
                    x.label = 'Apagar mesmo';
                    x.add_css_class('ej-perigo');
                    return;
                }
                s.set_string('painel-salvos', G.escreveSalvos(salvos().filter(k => k.nome !== l.nome)));
            })));
        }
        acerta();
    };

    // ---- altura ----
    const medidor = texto('', 'ej-sub'), desfaz = botao('Desfazer', () => {
        const l = antes.pop();
        if (l)
            s.set_strv('painel-blocos', G.escreve(l));
    });
    const mostraAltura = () => {
        const mons = Gdk.Display.get_default().get_monitors();
        let tela_ = Infinity;
        for (let i = 0; i < mons.get_n_items(); i++)
            tela_ = Math.min(tela_, mons.get_item(i).get_geometry().height);
        const h = Math.round((G.mede(itens(), LARGURA, vao(), altoDe).altura + 80) / 10) * 10, cabe = h <= tela_ - 28;
        medidor.label = `Cerca de ${h} px de altura. ${cabe ? 'Cabe na sua menor tela.' : 'Passa da sua menor tela: o painel vai rolar.'}`;
        medidor.css_classes = [cabe ? 'ej-certo' : 'ej-atencao'];
        desfaz.sensitive = antes.length > 0;
    };

    const tudo = () => {
        arruma(itens());
        mostraBarra();
        mostraGaveta();
        mostraLayouts();
        mostraAltura();
    };
    const sinais = ['painel-blocos', 'painel-salvos', 'painel-vao'].map(k => s.connect(`changed::${k}`, tudo));
    tela.connect('destroy', () => sinais.forEach(i => s.disconnect(i)));
    tudo();

    const quadro = coluna(8, '', barra, coluna(0, 'ej-tela', tela), medidor);
    quadro.valign = Gtk.Align.START;
    const lado = coluna(8, '', texto('Blocos fora do painel', 'ej-sub'), gaveta, texto('Solte aqui para tirar', 'ej-sub'));
    lado.set({hexpand: true, valign: Gtk.Align.START, width_request: 180});
    const espaco = numero(vao(), {min: 0, max: 24, passo: 2, escreve: n => `${n} px`}, 'Espaço entre os blocos',
        n => s.set_int('painel-vao', n));
    return [(largo ? coluna : linhaDe)(18, '', quadro, lado),
        grupo('Layouts prontos', linha('Partir de um destes', 'Troca o painel inteiro. Desfazer volta ao de antes', prontos)),
        grupo('Meus layouts', meus, linhaDe(8, 'ej-linha', nome, salvar)),
        grupo('Ajustes', linha('Espaço entre os blocos', '', espaco), linha('Última mudança', '', desfaz))];
}
