// SPDX-License-Identifier: MIT
// Hora e data por escrito. Sem gi://: usado pelo painel, pelas configurações, pelos widgets e pelos testes.
export const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro',
    'dezembro'];
export const dois = n => String(n).padStart(2, '0');

/** Horas, minutos e segundos de um instante, em 24 ou em 12 horas. */
export function partes(d, h24 = true) {
    const h = d.getHours();
    return {h: h24 ? dois(h) : String(h % 12 || 12), m: dois(d.getMinutes()), s: dois(d.getSeconds()),
        lado: h24 ? '' : h < 12 ? 'AM' : 'PM'};
}
export const horaCurta = (d, h24) => {
    const {h, m, lado} = partes(d, h24);
    return `${h}:${m}${lado ? ` ${lado}` : ''}`;
};
export const diaCurto = d => DIAS[d.getDay()].slice(0, 3);
export const dataCurta = d => `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
export const dataLonga = d => `${d.getDate()} de ${MESES[d.getMonth()]}`;

/** O texto do relógio na barra do GNOME: "seg 28 dez, 13:05". */
export function naBarra(d, {h24 = true, dia = true, data = true} = {}) {
    const antes = [dia ? diaCurto(d) : '', data ? dataCurta(d) : ''].filter(Boolean).join(' ');
    return [antes, horaCurta(d, h24)].filter(Boolean).join(', ');
}

/** Quanto falta para um instante: "agora", "20 min", "3 h", "2 d". */
export function falta(d, agora = Date.now()) {
    const min = Math.round((d - agora) / 60000);
    return min <= 0 ? 'agora' : min < 60 ? `${min} min` : min < 1440 ? `${Math.round(min / 60)} h` : `${Math.round(min / 1440)} d`;
}

// matriz 5 x 7 de cada algarismo: as mesmas células do quadro do GitHub
const ALGARISMOS = {
    0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
    3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
    6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
    9: '01110100011000101111000010001001100',
};
export const PASSO = 16;        // de uma célula à outra, em px; cada uma tem 13

/** Células do texto "21:09": {x, y, acesa}, e a largura total. */
export function celulas(texto) {
    const out = [];
    let x = 0;
    for (const c of texto) {
        const w = c === ':' ? 1 : 5;
        for (let r = 0; r < 7; r++) {
            for (let k = 0; k < w; k++)
                out.push({x: x + k * PASSO, y: r * PASSO, acesa: c === ':' ? r === 2 || r === 4 : ALGARISMOS[c]?.[r * 5 + k] === '1'});
        }
        x += (w + 1) * PASSO;
    }
    return {out, largura: x - PASSO - 3};
}

/** Os segundos do mostrador: metade do tamanho, à direita, apoiados na mesma linha de baixo. `x` e `y` são o canto deles. */
export const ALTO = 6 * PASSO + 13;
export const SEGUNDOS = {x: celulas('00:00').largura + 20, y: ALTO - 6.5 - 6 * PASSO / 2, escala: .5, largura: celulas('00').largura / 2};
export const LARGO = SEGUNDOS.x + SEGUNDOS.largura;     // o mostrador inteiro, "04:15" e os segundos
