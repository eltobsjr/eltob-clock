// Testes do modo de painel vertical. Uso: node tools/tests/vertical.test.mjs
import assert from 'node:assert/strict';
import * as V from '../../src/vertical.js';

let n = 0;
function t(name, fn) { fn(); n++; console.log(`PASS ${name}`); }

t('painel vertical e o que e mais alto que largo', () => {
  assert.equal(V.isVerticalPanel(64, 1080), true);
  assert.equal(V.isVerticalPanel(1920, 32), false);
  assert.equal(V.isVerticalPanel(0, 0), false, 'ainda sem alocacao');
});

t('espacos e ponto medio viram quebra de linha, sem perder nada', () => {
  assert.equal(V.stackText('ter 9 dez · 13:00'), 'ter\n9\ndez\n13:00');
  assert.equal(V.stackText('⏳ 05:00 ⏸'), '⏳\n05:00\n⏸');
  assert.equal(V.stackText('⏱ 1:02:05'), '⏱\n1:02:05');
  assert.equal(V.stackText('24°'), '24°');
});

t('texto so com separador continua visivel', () => {
  assert.equal(V.stackText('·'), '·');
  assert.equal(V.stackText(''), '');
  assert.equal(V.stackText('•'), '•');
});

t('pedacos largos quebram sem cortar caracteres', () => {
  assert.equal(V.stackText('13:00:05'), '13:00:05');
  assert.equal(V.stackText('101:00:05'), '101\n00\n05');
  assert.equal(V.stackText('09/12/2026'), '09/\n12/\n2026');
  assert.equal(V.stackText('quarta-feira'), 'quarta-\nfeira');
  assert.equal(V.stackText('Parcialmente nublado'), 'Parcialm\nente\nnublado');
  const long = 'abcdefghijklmnopqrstuvwx';
  assert.equal(V.stackText(long).replaceAll('\n', ''), long);
});

t('relogio grande: separa hora, minuto, data e segundos', () => {
  assert.deepEqual(V.bigClockFormats('%a %-d %b · %H:%M'), ['%H', '%M', '%a %-d %b', '']);
  assert.deepEqual(V.bigClockFormats('%I:%M:%S %p')[3], '%S %p');
  assert.equal(V.bigClockFormats('%a %-d'), null);
  const m = V.bigClockMarkup(['16', '48', 'qua 9 dez', '']);
  assert.match(m, /16<\/span>\n.*48<\/span>\n.*qua<\/span>\n.*9 dez</);
});

console.log(`${n} testes ok`);
