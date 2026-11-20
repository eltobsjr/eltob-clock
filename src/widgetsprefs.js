// SPDX-License-Identifier: MIT
// Pagina "Widgets" das preferencias: adicionar, remover e desenhar os widgets da area de trabalho.
// Mover tambem pode ser feito arrastando o widget na propria area de trabalho.
import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import * as W from './widgetlogic.js';

function combo(title, table, current, onChange, _) {
  const keys = Object.keys(table);
  const row = new Adw.ComboRow({ title, model: Gtk.StringList.new(keys.map(k => _(table[k]))) });
  row.selected = Math.max(0, keys.indexOf(current));
  row.connect('notify::selected', () => onChange(keys[row.selected]));
  return row;
}

function spin(title, subtitle, value, lo, hi, onChange) {
  const row = new Adw.SpinRow({
    title, subtitle,
    adjustment: new Gtk.Adjustment({ lower: lo, upper: hi, step_increment: 1, page_increment: 10, value }),
    numeric: true,
  });
  row.connect('notify::value', () => onChange(Math.round(row.value)));
  return row;
}

/** Devolve { page, dispose }. `_` e o gettext do prefs.js. */
export function buildWidgetsPage(settings, _) {
  const page = new Adw.PreferencesPage({ title: _('Widgets'), icon_name: 'view-grid-symbolic' });

  const read = () => W.parseWidgets(settings.get_string('desktop-widgets'));
  const write = list => settings.set_string('desktop-widgets', W.serializeWidgets(list));
  const patch = (id, p) => write(W.updateWidget(read(), id, p));

  // ── Adicionar ───────────────────────────────────────────────────
  const groupAdd = new Adw.PreferencesGroup({
    title: _('Adicionar'),
    description: _('Os widgets ficam na área de trabalho, atrás das janelas. Arraste para mover.'),
  });
  let newKind = W.KIND_ORDER[0];
  const kindRow = combo(_('Tipo de widget'), W.WIDGET_KINDS, newKind, k => { newKind = k; }, _);
  const addBtn = new Gtk.Button({ label: _('Adicionar'), valign: Gtk.Align.CENTER, css_classes: ['suggested-action'] });
  addBtn.connect('clicked', () => write(W.addWidget(read(), newKind)));
  kindRow.add_suffix(addBtn);
  groupAdd.add(kindRow);
  page.add(groupAdd);

  // ── Lista ───────────────────────────────────────────────────────
  const groupList = new Adw.PreferencesGroup({ title: _('Seus widgets') });
  page.add(groupList);
  const emptyRow = new Adw.ActionRow({ title: _('Nenhum widget'), subtitle: _('Escolha um tipo acima e toque em Adicionar.') });
  let rows = [];
  let posRows = new Map();   // id -> { x, y } para acompanhar o arrasto
  let syncing = false;
  let shownIds = '';

  const rebuild = () => {
    for (const r of rows) groupList.remove(r);
    rows = [];
    posRows = new Map();
    const list = read();
    shownIds = list.map(w => w.id).join(',');
    if (list.length === 0) {
      groupList.add(emptyRow);
      rows.push(emptyRow);
      return;
    }
    for (const w of list) {
      const exp = new Adw.ExpanderRow({
        title: _(W.WIDGET_KINDS[w.kind]),
        subtitle: `${_(W.WIDGET_STYLES[w.style])} · ${_(W.ACCENTS[w.accent])}`,
      });
      const trash = new Gtk.Button({ icon_name: 'user-trash-symbolic', valign: Gtk.Align.CENTER, css_classes: ['flat'], tooltip_text: _('Remover') });
      trash.connect('clicked', () => write(W.removeWidget(read(), w.id)));
      exp.add_suffix(trash);

      exp.add_row(combo(_('Estilo'), W.WIDGET_STYLES, w.style, s => patch(w.id, { style: s }), _));
      exp.add_row(combo(_('Cor de destaque'), W.ACCENTS, w.accent, a => patch(w.id, { accent: a }), _));
      exp.add_row(spin(_('Tamanho'), _('Em pixels'), w.size, W.SIZE_MIN, W.SIZE_MAX, v => patch(w.id, { size: v })));
      const px = spin(_('Posição horizontal'), _('% da tela'), w.x, 0, 100, v => { if (!syncing) patch(w.id, { x: v }); });
      const py = spin(_('Posição vertical'), _('% da tela'), w.y, 0, 100, v => { if (!syncing) patch(w.id, { y: v }); });
      exp.add_row(px);
      exp.add_row(py);
      posRows.set(w.id, { px, py });

      if (w.kind === 'clock') {
        const fmt = new Adw.EntryRow({ title: _('Formato da hora (strftime)'), text: w.format });
        fmt.show_apply_button = true;
        fmt.connect('apply', () => patch(w.id, { format: fmt.text.trim() }));
        exp.add_row(fmt);
        const sw = new Adw.SwitchRow({ title: _('Mostrar a data'), active: w.showDate });
        sw.connect('notify::active', () => patch(w.id, { showDate: sw.active }));
        exp.add_row(sw);
      }
      if (w.kind === 'timer' || w.kind === 'stopwatch') {
        exp.add_row(new Adw.ActionRow({
          title: _('Como usar'),
          subtitle: w.kind === 'timer'
            ? _('Clique: inicia 5 min, pausa ou retoma. Botão do meio: cancela.')
            : _('Clique: inicia ou pausa. Botão do meio: zera.'),
        }));
      }
      groupList.add(exp);
      rows.push(exp);
    }
  };
  rebuild();

  const id = settings.connect('changed::desktop-widgets', () => {
    const list = read();
    if (list.map(w => w.id).join(',') !== shownIds) {
      rebuild();
      return;
    }
    // Mesmos widgets: so acompanha a posicao quando o widget foi arrastado na area de trabalho.
    syncing = true;
    for (const w of list) {
      const r = posRows.get(w.id);
      if (r && Math.round(r.px.value) !== w.x) r.px.value = w.x;
      if (r && Math.round(r.py.value) !== w.y) r.py.value = w.y;
    }
    syncing = false;
  });

  return { page, dispose: () => settings.disconnect(id) };
}
