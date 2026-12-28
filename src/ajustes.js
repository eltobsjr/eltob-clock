// Janela de configurações das extensões Eltob: páginas à esquerda, prévia no topo, grupos em cartões. Toda extensão usa esta.
// As cores são as do tema da extensão (ou do geral). Arquivo compartilhado: a origem é ~/dev/linux/eltob-ui/ui.
import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';
import {coresDe, escolhaTema, abreCentral, aoTrocarTema} from './tema-prefs.js';

const V = Gtk.Orientation.VERTICAL, MEIO = Gtk.Align.CENTER;
const CSS = c => `
.ej { background: ${c.mantle}; color: ${c.text}; font-size: 16px; }
.ej headerbar { background: transparent; box-shadow: none; border: none; }
.ej windowcontrols button, .ej windowcontrols button:hover { background: transparent; padding: 0; min-height: 0; }
.ej .ej-nav { background: ${c.crust}; }
.ej .ej-quem { padding: 4px 10px 16px 10px; }
.ej .ej-emblema { background: alpha(${c.veu}, .12); color: ${c.accent}; border-radius: 14px; min-width: 42px; min-height: 42px; }
.ej .ej-nome, .ej .ej-titulo { font-weight: 700; }
.ej .ej-titulo { font-size: 22px; margin-bottom: 10px; }
.ej .ej-sub { color: ${c.subtext0}; font-size: 14px; }
.ej .ej-secao { color: ${c.subtext0}; font-size: 15px; margin: 18px 0 8px 4px; }
.ej button { background: alpha(${c.veu}, .09); color: ${c.text}; border: none; box-shadow: none; border-radius: 14px; min-height: 36px;
    padding: 0 14px; font-weight: 400; }
.ej button:hover { background: alpha(${c.veu}, .17); }
.ej button:checked, .ej button.ej-principal { background: ${c.accent}; color: ${c.accent_ink}; font-weight: 700; }
.ej button.ej-principal:hover { background: mix(${c.accent}, ${c.text}, .18); }
.ej button.ej-perigo { background: alpha(${c.red}, .24); }
.ej button.ej-perigo:hover { background: alpha(${c.red}, .38); }
.ej button:focus-visible, .ej switch:focus-visible, .ej entry:focus-within, .ej .ej-bloco:focus-visible { outline: 2px solid ${c.text};
    outline-offset: 1px; }
.ej .ej-pagina { min-height: 44px; background: transparent; }
.ej .ej-pagina:hover { background: alpha(${c.veu}, .12); }
.ej .ej-pagina:checked { background: ${c.accent}; }
.ej .ej-grupo { background: alpha(${c.veu}, .07); border-radius: 18px; padding: 4px; }
.ej .ej-linha { min-height: 44px; padding: 6px 12px; border-radius: 14px; }
.ej .ej-seg { background: alpha(${c.veu}, .07); border-radius: 14px; padding: 4px; }
.ej .ej-seg button { background: transparent; border-radius: 11px; }
.ej .ej-seg button:hover { background: alpha(${c.veu}, .12); }
.ej .ej-seg button:checked { background: ${c.accent}; }
.ej .ej-num { font-family: "JetBrains Mono", monospace; min-width: 72px; }
.ej .ej-redondo { min-width: 36px; padding: 0; border-radius: 11px; }
.ej switch { background: alpha(${c.veu}, .17); border-radius: 14px; }
.ej switch:checked { background: ${c.accent}; }
.ej switch > slider { background: ${c.text}; }
.ej switch:checked > slider { background: ${c.accent_ink}; }
.ej entry, .ej dropdown > button { background: ${c.crust}; color: ${c.text}; border-radius: 12px; min-height: 36px; box-shadow: none;
    border: none; }
.ej .ej-previa { background: ${c.crust}; border-radius: 18px; padding: 22px; min-height: 104px; }
.ej .ej-valor { font-family: "JetBrains Mono", monospace; font-weight: 700; font-size: 20px; }
.ej .ej-ilha { background: ${c.mantle}; border-radius: 18px; padding: 12px 6px; }
.ej .ej-hora { font-family: "JetBrains Mono", monospace; font-weight: 700; font-size: 26px; }
.ej .ej-minuto { color: ${c.accent}; }
.ej .ej-tela { background: ${c.crust}; border-radius: 18px; padding: 14px; }
.ej .ej-bloco { background: alpha(${c.veu}, .10); border-radius: 14px; padding: 6px 12px; }
.ej .ej-bloco trough, .ej .ej-bloco progress { min-width: 0; }
.ej .ej-bloco:hover { background: alpha(${c.veu}, .17); }
.ej .ej-bloco.ej-eleito { outline: 2px solid ${c.accent}; outline-offset: 0; }
.ej .ej-bloco.ej-vaga { background: alpha(${c.accent}, .18); outline: 2px dashed ${c.accent}; }
.ej .ej-bloco label { font-size: 13px; }
.ej .ej-bloco .ej-valor { font-size: 16px; }
.ej .ej-bloco .ej-falso { background: alpha(${c.veu}, .13); border-radius: 9px; padding: 5px 8px; }
.ej .ej-bloco .ej-falso.ej-on { background: ${c.accent}; color: ${c.accent_ink}; }
.ej .ej-tela fixed:drop(active), .ej .ej-gaveta:drop(active) { box-shadow: none; outline: none; }
.ej .ej-gaveta:drop(active) { background: alpha(${c.accent}, .18); }
.ej .ej-gaveta { border-radius: 18px; background: alpha(${c.veu}, .07); padding: 8px; }
.ej .ej-certo { color: ${c.green}; } .ej .ej-atencao { color: ${c.yellow}; }
`;

const poe = (caixa, filhos) => {
    filhos.flat().forEach(f => f && caixa.append(f));
    return caixa;
};
export const coluna = (vao, cls, ...f) => poe(new Gtk.Box({orientation: V, spacing: vao, css_classes: cls.split(' ').filter(Boolean)}), f);
export const linhaDe = (vao, cls, ...f) => poe(new Gtk.Box({spacing: vao, css_classes: cls.split(' ').filter(Boolean)}), f);
export const texto = (t, cls = '', props = {}) => new Gtk.Label({label: t, xalign: 0, wrap: true,
    css_classes: cls.split(' ').filter(Boolean), ...props});
export function botao(nome, aoClicar, cls = '', props = {}) {
    const b = new Gtk.Button({label: nome, valign: MEIO, css_classes: cls.split(' ').filter(Boolean), ...props});
    b.connect('clicked', () => aoClicar(b));
    return b;
}
const nomeia = (w, nome) => w.update_property([Gtk.AccessibleProperty.LABEL], [nome]);

/** Título e linhas num cartão. */
export const grupo = (titulo, ...linhas) => coluna(0, '', titulo ? texto(titulo, 'ej-secao') : null, coluna(0, 'ej-grupo', ...linhas));

/** Nome e explicação à esquerda, controle à direita. */
export function linha(nome, sub, controle) {
    if (controle) {
        controle.valign = MEIO;
        nomeia(controle, nome);
    }
    const dizeres = coluna(0, '', texto(nome), sub ? texto(sub, 'ej-sub') : null);
    dizeres.set({hexpand: true, valign: MEIO});
    return linhaDe(14, 'ej-linha', dizeres, controle);
}

export function interruptor(s, chave, nome, sub = '') {
    const w = new Gtk.Switch();
    s.bind(chave, w, 'active', Gio.SettingsBindFlags.DEFAULT);
    return linha(nome, sub, w);
}

/** Fileira de opções: [[valor, nome], …]. */
export function segmentos(opcoes, atual, aoMudar) {
    const caixa = linhaDe(2, 'ej-seg'), bs = new Map();
    let calado = true;
    for (const [v, nome] of opcoes) {
        const b = new Gtk.ToggleButton({label: nome, group: bs.values().next().value ?? null});
        b.connect('toggled', () => b.active && !calado && aoMudar(v));
        bs.set(v, b);
        caixa.append(b);
    }
    caixa.marca = v => {
        calado = true;
        bs.forEach((b, k) => (b.active = k === v));
        calado = false;
    };
    caixa.marca(atual);
    return caixa;
}
export function opcoes(s, chave, nome, lista, sub = '') {
    const w = segmentos(lista, s.get_string(chave), v => s.set_string(chave, v)), id = s.connect(`changed::${chave}`,
        () => w.marca(s.get_string(chave)));
    w.connect('destroy', () => s.disconnect(id));
    return linha(nome, sub, w);
}

/** Menos, valor e mais. */
export function numero(valor, {min, max, passo = 1, escreve = String}, nome, aoMudar) {
    const l = new Gtk.Label({css_classes: ['ej-num']});
    const muda = d => {
        const n = Math.max(min, Math.min(max, valor + d));
        if (n !== valor)
            aoMudar(n);
        w.poe(n);
    };
    const w = linhaDe(4, '', botao('−', () => muda(-passo), 'ej-redondo'), l, botao('+', () => muda(passo), 'ej-redondo'));
    nomeia(w.get_first_child(), `Diminuir: ${nome}`);
    nomeia(w.get_last_child(), `Aumentar: ${nome}`);
    w.poe = n => {
        valor = n;
        l.label = escreve(n);
        w.get_first_child().sensitive = n > min;
        w.get_last_child().sensitive = n < max;
    };
    w.poe(valor);
    return w;
}
export function inteiro(s, chave, nome, limites, sub = '') {
    const w = numero(s.get_int(chave), limites, nome, n => s.set_int(chave, n)), id = s.connect(`changed::${chave}`,
        () => w.poe(s.get_int(chave)));
    w.connect('destroy', () => s.disconnect(id));
    return linha(nome, sub, w);
}

/** Medida com barrinha, como no painel. */
export function medida(nome, valor, frac, largura = 150) {
    const b = new Gtk.ProgressBar({fraction: frac});
    const c = coluna(4, '', texto(nome, 'ej-sub'), texto(valor, 'ej-valor'), b);
    c.width_request = largura;
    return c;
}
export function previa(...filhos) {
    const l = linhaDe(28, 'ej-previa', ...filhos);
    l.halign = Gtk.Align.FILL;
    l.homogeneous = filhos.length > 1;
    return l;
}
/** Linha com o tema de uma extensão. Sem a Central Eltob só existe a Moldura, e não há o que escolher. */
export const tema = (id, nome = 'Tema desta extensão', sub = 'Igual ao geral, ou um só dela') => {
    const w = escolhaTema(id);
    return w && linha(nome, sub, w);
};
/** Grupo "Aparência": o tema só desta extensão. */
export const aparencia = id => abreCentral && grupo('Aparência', tema(id),
    linha('Todos os temas', 'Criar, trocar o geral ou o de outra extensão', botao('Abrir a Central', abreCentral)));

/** Campo de texto que grava ao confirmar ou ao sair dele. `confere(texto)` devolve o texto a gravar, ou null para recusar. */
export function entrada(valor, aoGravar, confere = t => t, props = {}) {
    const w = new Gtk.Entry({text: valor, width_chars: 18, ...props});
    let gravado = valor;
    const fim = () => {
        const t = confere(w.text.trim());
        if (t !== null && t !== gravado)
            aoGravar(gravado = t);
        w.text = gravado;
    };
    w.connect('activate', fim);
    const foco = new Gtk.EventControllerFocus();
    foco.connect('leave', fim);
    w.add_controller(foco);
    return w;
}

/** Situação de alguma coisa: uma marca, o nome e o que se sabe dela. */
export function situacao(nome, bem, dito) {
    return linha(nome, '', texto(dito, bem === null ? 'ej-sub' : bem ? 'ej-certo' : 'ej-atencao', {xalign: 1,
        natural_wrap_mode: Gtk.NaturalWrapMode.NONE}));
}

/** Troca tudo o que há numa caixa. */
export function troca(caixa, ...filhos) {
    for (let f; (f = caixa.get_first_child());)
        caixa.remove(f);
    poe(caixa, filhos);
}

/** Pergunta antes de algo que não volta. */
export function pergunta(de, titulo, dizeres, botaoSim, sim) {
    const d = new Adw.AlertDialog({heading: titulo, body: dizeres});
    d.add_response('nao', 'Cancelar');
    d.add_response('sim', botaoSim);
    d.set_response_appearance('sim', Adw.ResponseAppearance.DESTRUCTIVE);
    d.connect('response', (_d, r) => r === 'sim' && sim());
    d.present(de.get_root());
}

/**
 * Monta a janela. `paginas`: [{id, nome, monta: () => [widgets]}]; cada uma só é montada quando aberta.
 * A chave `ajustes-pagina`, se existir, diz em qual página abrir (o painel usa para ir direto ao laboratório).
 */
export function janela(window, {id, nome, icone, versao, paginas, ajustes}) {
    const estilo = new Gtk.CssProvider();
    const veste = () => estilo.load_from_string(CSS(coresDe(id)));
    veste();
    const solta = aoTrocarTema(veste);
    Gtk.StyleContext.add_provider_for_display(window.get_display(), estilo, Gtk.STYLE_PROVIDER_PRIORITY_USER + 1);
    window.connect('close-request', () => {
        solta();
        Gtk.StyleContext.remove_provider_for_display(window.get_display(), estilo);
        return false;
    });

    const pilha = new Gtk.Stack({transition_type: Gtk.StackTransitionType.CROSSFADE, transition_duration: 140, hhomogeneous: false,
        vhomogeneous: false});
    const conteudo = new Adw.NavigationPage({title: nome}), prontas = new Set(), bs = new Map();
    const vai = pid => {
        const p = paginas.find(x => x.id === pid) ?? paginas[0];
        if (!prontas.has(p.id)) {
            prontas.add(p.id);
            const c = coluna(0, '', texto(p.nome, 'ej-titulo'), ...p.monta());
            c.set({margin_start: 28, margin_end: 28, margin_bottom: 28});
            pilha.add_named(new Gtk.ScrolledWindow({child: c, hscrollbar_policy: Gtk.PolicyType.NEVER, vexpand: true}), p.id);
        }
        pilha.visible_child_name = p.id;
        if (!bs.get(p.id).active)
            bs.get(p.id).active = true;
    };
    const menu = coluna(2, '', linhaDe(12, 'ej-quem', new Gtk.Image({...typeof icone === 'string' ? {icon_name: icone} : {gicon: icone},
        pixel_size: 20, css_classes: ['ej-emblema']}),
        texto(nome, 'ej-nome', {valign: MEIO})));
    menu.set({margin_start: 12, margin_end: 12, vexpand: true});
    for (const p of paginas) {
        const b = new Gtk.ToggleButton({child: texto(p.nome), css_classes: ['ej-pagina'], group: bs.values().next().value ?? null});
        b.connect('toggled', () => {
            if (b.active) {
                vai(p.id);
                partes.show_content = true;
            } else if (paginas.length === 1) {
                b.active = true;        // sozinho no grupo, um clique o apagaria
            }
        });
        bs.set(p.id, b);
        menu.append(b);
    }
    menu.append(new Gtk.Box({vexpand: true}));
    menu.append(texto(`${nome} ${versao ?? ''}`.trim(), 'ej-sub', {margin_start: 10, margin_bottom: 14}));

    const quadro = filho => {
        const v = new Adw.ToolbarView({content: filho});
        v.add_top_bar(new Adw.HeaderBar({show_title: false}));
        return v;
    };
    const lado = quadro(menu);
    lado.add_css_class('ej-nav');
    conteudo.child = quadro(pilha);
    const partes = new Adw.NavigationSplitView({sidebar: new Adw.NavigationPage({title: nome, child: lado}), content: conteudo,
        min_sidebar_width: 232, max_sidebar_width: 232});
    partes.add_css_class('ej');

    // a janela de preferências exige uma página própria antes de aceitar outro conteúdo
    window.add(new Adw.PreferencesPage());
    window.set_content(partes);
    window.set_default_size(1000, 760);
    window.set_size_request(360, 320);
    const estreita = Adw.Breakpoint.new(Adw.BreakpointCondition.parse('max-width: 720sp'));
    estreita.add_setter(partes, 'collapsed', true);
    window.add_breakpoint(estreita);

    const pedida = () => {
        const p = ajustes.get_string('ajustes-pagina');
        if (p) {
            ajustes.set_string('ajustes-pagina', '');
            vai(p);
        }
    };
    vai(paginas[0].id);
    if (ajustes?.settings_schema.has_key('ajustes-pagina')) {
        pedida();
        const sinal = ajustes.connect('changed::ajustes-pagina', pedida);
        window.connect('close-request', () => {
            ajustes.disconnect(sinal);
            return false;
        });
    }
    return {vai};
}

export const icone = caminho => Gio.FileIcon.new(Gio.File.new_for_path(caminho));
export const depois = (ms, fn) => GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
    fn();
    return GLib.SOURCE_REMOVE;
});
