// SPDX-License-Identifier: MIT
// Regras puras do modo de painel vertical (barra na lateral, ex.: Dash to Panel). Sem imports do GNOME
// (testavel com node). Nada e encurtado: o texto so ganha quebras de linha.

/** Maior pedaco que ainda cabe numa linha do painel estreito ("setembro", "13:00:05"). */
export const MAX_LINE_CHARS = 8;

export function isVerticalPanel(width, height) {
  return width > 0 && height > width;
}

// Pedaco largo demais: primeiro nos separadores ':' (que somem, viram a quebra), depois depois de '/' e '-'
// (que ficam), e so em ultimo caso no meio da palavra.
function fit(word, max) {
  if ([...word].length <= max) return [word];
  const timeParts = word.split(/[:∶]/).filter(Boolean);
  if (timeParts.length > 1) return timeParts.flatMap(p => fit(p, max));
  const pieces = word.split(/(?<=[/-])/);
  if (pieces.length > 1) return pieces.flatMap(p => fit(p, max));
  const chars = [...word];
  const out = [];
  for (let i = 0; i < chars.length; i += max) out.push(chars.slice(i, i + max).join(''));
  return out;
}

/** "ter 9 dez · 13:00" -> "ter\n9\ndez\n13:00". Espacos e '·' viram quebra de linha. */
export function stackText(text, max = MAX_LINE_CHARS) {
  const lines = String(text ?? '').split(/[\s·]+/).filter(Boolean).flatMap(w => fit(w, max));
  return lines.length > 0 ? lines.join('\n') : String(text ?? '');
}

/** Relogio grande do painel lateral: [hora, minuto, data?, segundos?], na ordem em que aparecem.
 *  `null` quando o formato nao tem hora e minuto (o texto so e empilhado). */
export function bigClockFormats(format) {
  const hour = /%-?[HIkl]/.exec(format)?.[0];
  if (!hour || !format.includes('%M')) return null;
  const date = (format.match(/%-?[aAbBdemyYj]/g) ?? []).join(' ');
  const rest = [format.includes('%S') ? '%S' : '', /%[pP]/.exec(format)?.[0] ?? ''].join(' ').trim();
  return [hour, '%M', date, rest];
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Linhas pequenas abaixo da hora: segundos/AM-PM primeiro, depois a data ("sex" / "11 dez").
function smallLines(date, rest) {
  const words = date.split(/\s+/).filter(Boolean);
  const lines = words.length === 3 ? [words[0], `${words[1]} ${words[2]}`] : words;
  return [...rest.split(/\s+/).filter(Boolean), ...lines]
    .map(w => `<span weight="bold" foreground="#a5adcb">${esc(w)}</span>`);
}

/** Marcacao Pango do relogio grande: hora e minuto enormes, o resto pequeno embaixo. */
export function bigClockMarkup([hour, minute, date = '', rest = ''], accent = '#8aadf4') {
  return [
    `<span size="230%" weight="800">${esc(hour)}</span>`,
    `<span size="230%" weight="800" foreground="${accent}">${esc(minute)}</span>`,
    ...smallLines(date, rest),
  ].join('\n');
}

/** Relogio em anel: hora e minuto cabem dentro do anel (`center`); data e resto ficam embaixo (`below`). */
export function ringClockMarkup([hour, minute, date = '', rest = ''], accent = '#8aadf4') {
  return {
    center: [
      `<span size="115%" weight="800">${esc(hour)}</span>`,
      `<span size="115%" weight="800" foreground="${accent}">${esc(minute)}</span>`,
    ].join('\n'),
    below: smallLines(date, rest).join('\n'),
  };
}

/** Quanto da volta o anel ja deu: segundos do minuto atual, de 0 a 1. */
export function secondsFraction(second, microsecond = 0) {
  const s = Number(second) + Number(microsecond) / 1e6;
  return Math.min(1, Math.max(0, s / 60));
}
