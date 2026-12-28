// Hora e data por escrito. Uso: node tools/tests/hora.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../../src/hora.js';

const d = new Date(2026, 11, 28, 13, 5), noite = new Date(2026, 11, 27, 0, 9);
test('24 e 12 horas', () => {
    assert.equal(H.horaCurta(d, true), '13:05');
    assert.equal(H.horaCurta(d, false), '1:05 PM');
    assert.equal(H.horaCurta(noite, false), '12:09 AM');
});
test('texto da barra do GNOME', () => {
    assert.equal(H.naBarra(d), 'seg 28 dez, 13:05');
    assert.equal(H.naBarra(d, {dia: false}), '28 dez, 13:05');
    assert.equal(H.naBarra(d, {dia: false, data: false, h24: false}), '1:05 PM');
});
test('quanto falta', () => {
    for (const [min, dito] of [[-3, 'agora'], [20, '20 min'], [180, '3 h'], [2880, '2 d']])
        assert.equal(H.falta(new Date(d.getTime() + min * 60000), d.getTime()), dito);
});
test('relógio grande: a largura não muda com a hora, e o espaço da hora de um algarismo só fica apagado', () => {
    const L = H.celulas('00:00');
    for (const t of ['11:11', ' 1:05', '23:59']) {
        assert.equal(H.celulas(t).largura, L.largura);
        assert.equal(H.celulas(t).out.length, L.out.length);
    }
    assert(H.celulas(' 1:05').out.filter(c => c.x < 5 * H.PASSO).every(c => !c.acesa));
});
test('segundos: dois algarismos, apoiados na linha de baixo e dentro da largura', () => {
    assert.equal(H.partes(new Date(2026, 11, 28, 13, 5, 7)).s, '07');
    const {x, y, escala, largura} = H.SEGUNDOS;
    assert(x > H.celulas('00:00').largura);
    assert.equal(y + (6 * H.PASSO + 13) * escala, H.ALTO);
    assert.equal(x + largura, H.LARGO);
});
