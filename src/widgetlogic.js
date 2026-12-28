// SPDX-License-Identifier: MIT
// Regras dos widgets da área de trabalho: os tipos, as cores e a lista guardada em JSON. Sem gi://. Um de cada tipo.
export const TIPOS = {
    panel: 'Hora, data e clima',
    clock: 'Relógio',
    date: 'Data',
    timer: 'Timer',
    stopwatch: 'Cronômetro',
    weather: 'Clima',
};
export const CORES = {accent: 'Destaque', green: 'Verde', yellow: 'Amarelo', red: 'Vermelho', sky: 'Azul', text: 'Claro'};
export const TAMANHO = {min: 24, max: 96, passo: 6};
export const PADRAO = [{kind: 'panel', accent: 'green', size: 48, x: 3, y: 6}];

const entre = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d);

/** Um widget qualquer em um válido, ou null quando o tipo não existe. */
function limpo(w) {
    if (!w || typeof w !== 'object' || !Object.hasOwn(TIPOS, w.kind))
        return null;
    return {kind: w.kind, accent: Object.hasOwn(CORES, w.accent) ? w.accent : 'accent', size: entre(w.size, TAMANHO.min, TAMANHO.max, 48),
        x: entre(w.x, 0, 100, 50), y: entre(w.y, 0, 100, 35)};
}

/** JSON em lista válida. Estragado vira o padrão; lista vazia continua vazia. */
export function le(json) {
    let l = null;
    try {
        l = JSON.parse(json);
    } catch { /* estragado */ }
    if (!Array.isArray(l))
        return PADRAO.map(w => ({...w}));
    const out = new Map();
    for (const w of l.map(limpo)) {
        if (w && !out.has(w.kind))
            out.set(w.kind, w);
    }
    return [...out.values()];
}
export const escreve = l => JSON.stringify(l);

/** Põe um tipo que falta, em um canto que não cai em cima dos outros. */
export function poe(l, kind) {
    const w = limpo({kind, accent: 'green', size: kind === 'clock' || kind === 'panel' ? 48 : 36, x: 20 + l.length * 12,
        y: 15 + l.length * 14});
    return !w || l.some(x => x.kind === kind) ? l : [...l, w];
}
export const tira = (l, kind) => l.filter(w => w.kind !== kind);
export const muda = (l, kind, novo) => l.map(w => (w.kind === kind ? limpo({...w, ...novo, kind}) : w));

/** Muda quando é preciso refazer os widgets; mudar só de lugar não refaz. */
export const chave = l => JSON.stringify(l.map(({kind, accent, size}) => [kind, accent, size]));

// algarismos de 5 linhas em blocos; '#' é ponto aceso. O que não tem desenho vira espaço.
const LETRAS = {
    0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'],
    3: ['###', '..#', '###', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'],
    6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '..#', '..#', '..#'], 8: ['###', '#.#', '###', '#.#', '###'],
    9: ['###', '#.#', '###', '..#', '###'], ':': ['.', '#', '.', '#', '.'], '-': ['...', '...', '###', '...', '...'],
    '/': ['..#', '..#', '.#.', '#..', '#..'], '°': ['##', '##', '..', '..', '..'], ' ': ['.', '.', '.', '.', '.'],
};
/** Texto em 5 linhas de '#' e '.', com uma coluna de espaço entre os algarismos. */
export const linhas = texto => [0, 1, 2, 3, 4].map(r => [...texto].map(c => (LETRAS[c] ?? LETRAS[' '])[r]).join('.'));
