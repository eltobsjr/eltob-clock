// SPDX-License-Identifier: MIT
// Regras puras dos widgets da area de trabalho (sem GNOME): tipos, estilos, cores e a lista guardada em JSON.
// Os 5 estilos e as 12 cores de destaque vem do desenho do widget feito antes pelo Codex.

export const WIDGET_KINDS = {
  panel: 'Hora, data e clima',
  clock: 'Relógio',
  date: 'Data',
  timer: 'Timer',
  stopwatch: 'Cronômetro',
  weather: 'Clima',
};
export const KIND_ORDER = ['panel', 'clock', 'date', 'timer', 'stopwatch', 'weather'];

export const WIDGET_STYLES = {
  ascii: 'ASCII',
  minimal: 'Minimalista',
  glass: 'Vidro',
  editorial: 'Editorial',
  sketch: 'Contorno',
  stack: 'Destaque',
};

export const ACCENTS = {
  blue: 'Azul', lavender: 'Lavanda', green: 'Verde', yellow: 'Amarelo', red: 'Vermelho', peach: 'Pêssego',
  pink: 'Rosa', mauve: 'Malva', teal: 'Verde-água', sky: 'Céu', sapphire: 'Safira', rosewater: 'Rosé',
};

export const MAX_WIDGETS = 8;
export const SIZE_MIN = 24;
export const SIZE_MAX = 96;
export const DEFAULT_CLOCK_FORMAT = '%H:%M';
export const MAX_FORMAT_LENGTH = 64;

export const DEFAULT_WIDGETS = [{
  id: 'w1', kind: 'panel', style: 'ascii', accent: 'green', size: 48, x: 50, y: 35, format: DEFAULT_CLOCK_FORMAT, showDate: true,
}];

const clamp = (v, lo, hi, dflt) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : dflt);

/** Normaliza um widget qualquer; devolve null quando o tipo e invalido. */
export function cleanWidget(w, fallbackId) {
  if (!w || typeof w !== 'object' || !(w.kind in WIDGET_KINDS)) return null;
  const format = typeof w.format === 'string' && w.format.includes('%') ? w.format.slice(0, MAX_FORMAT_LENGTH) : DEFAULT_CLOCK_FORMAT;
  return {
    id: typeof w.id === 'string' && /^[\w-]{1,16}$/.test(w.id) ? w.id : fallbackId,
    kind: w.kind,
    style: w.style in WIDGET_STYLES ? w.style : 'minimal',
    accent: w.accent in ACCENTS ? w.accent : 'blue',
    size: clamp(w.size, SIZE_MIN, SIZE_MAX, 48),
    x: clamp(w.x, 0, 100, 50),
    y: clamp(w.y, 0, 100, 35),
    format,
    showDate: w.showDate !== false,
  };
}

/** Texto JSON -> lista valida (ids unicos, no maximo MAX_WIDGETS). JSON quebrado vira o padrao; lista vazia fica vazia. */
export function parseWidgets(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return DEFAULT_WIDGETS.map(w => ({ ...w })); }
  if (!Array.isArray(raw)) return DEFAULT_WIDGETS.map(w => ({ ...w }));
  const out = [];
  const used = new Set();
  for (const item of raw) {
    if (out.length === MAX_WIDGETS) break;
    const w = cleanWidget(item, '');
    if (!w) continue;
    if (!w.id || used.has(w.id)) w.id = freshId(used);
    used.add(w.id);
    out.push(w);
  }
  return out;
}

export function serializeWidgets(list) {
  return JSON.stringify(list);
}

function freshId(used) {
  let n = used.size + 1;
  while (used.has(`w${n}`)) n++;
  return `w${n}`;
}

/** Posicao inicial escalonada, para widgets novos nao nascerem um em cima do outro. */
export function addWidget(list, kind) {
  if (list.length >= MAX_WIDGETS || !(kind in WIDGET_KINDS)) return list;
  const used = new Set(list.map(w => w.id));
  const step = list.length % 5;
  const w = cleanWidget({
    kind, style: 'glass', accent: 'blue', size: kind === 'clock' || kind === 'panel' ? 48 : 36,
    x: 20 + step * 12, y: 15 + step * 14,
  }, freshId(used));
  w.id = freshId(used);
  return [...list, w];
}

export function removeWidget(list, id) {
  return list.filter(w => w.id !== id);
}

export function updateWidget(list, id, patch) {
  return list.map(w => (w.id === id ? cleanWidget({ ...w, ...patch, id: w.id }, w.id) : w));
}

/** Chave que ignora x e y: mudou so a posicao (arrastar) nao precisa reconstruir os widgets. */
export function layoutKey(list) {
  return JSON.stringify(list.map(({ x, y, ...rest }) => rest));
}

// ── Fonte ASCII: digitos de 5 linhas em blocos, no clima do fundo de tela (dither em duotom) ──
// '#' = ponto aceso, '.' = fundo. Glifos sem desenho viram espaco.
const GLYPHS = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '..#', '..#', '..#'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  ':': ['.', '#', '.', '#', '.'],
  '.': ['.', '.', '.', '.', '#'],
  '-': ['...', '...', '###', '...', '...'],
  '/': ['..#', '..#', '.#.', '#..', '#..'],
  '°': ['##', '##', '..', '..', '..'],
  ' ': ['.', '.', '.', '.', '.'],
};
GLYPHS['—'] = GLYPHS['-'];
export const ASCII_ROWS = 5;

/** Texto -> 5 linhas de '#' e '.', com uma coluna de espaco entre os glifos. */
export function asciiRows(text) {
  const rows = ['', '', '', '', ''];
  const chars = [...String(text)];
  chars.forEach((ch, i) => {
    const g = GLYPHS[ch] ?? GLYPHS[' '];
    for (let r = 0; r < ASCII_ROWS; r++)
      rows[r] += g[r] + (i < chars.length - 1 ? '.' : '');
  });
  return rows;
}
