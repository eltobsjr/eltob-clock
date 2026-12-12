// Testes das regras do popup de blocos de vidro. Uso: node tools/tests/sparkline.test.mjs
import assert from 'node:assert/strict';
import { formatHasDate, normalizeY, smoothSegments } from '../../src/sparkline.js';

let n = 0;
function t(name, fn) { fn(); n++; console.log(`PASS ${name}`); }

t('o maior valor fica no topo e o menor embaixo, com folga', () => {
  const ys = normalizeY([22, 31, 28], 56, 8);
  assert.equal(ys[1], 8, 'maximo no topo');
  assert.equal(ys[0], 48, 'minimo embaixo');
  assert.ok(ys[2] > 8 && ys[2] < 48);
});

t('valores iguais ou lista vazia nao quebram', () => {
  assert.deepEqual(normalizeY([30, 30, 30], 56), [28, 28, 28]);
  assert.deepEqual(normalizeY([], 56), []);
  assert.deepEqual(normalizeY([27], 56), [28]);
});

t('a curva passa por todos os pontos, um segmento entre cada par', () => {
  const pts = [[10, 30], [50, 10], [90, 20], [130, 40]];
  const segs = smoothSegments(pts);
  assert.equal(segs.length, 3);
  assert.deepEqual(segs.map(s => s.p), pts.slice(1));
  for (const s of segs) for (const v of [...s.c1, ...s.c2]) assert.ok(Number.isFinite(v));
  assert.deepEqual(smoothSegments([[0, 0]]), []);
});

t('as pontas da curva nao saem do intervalo dos pontos em x', () => {
  const segs = smoothSegments([[10, 30], [50, 10], [90, 20]]);
  for (const s of segs) {
    assert.ok(s.c1[0] >= 10 && s.c1[0] <= 90);
    assert.ok(s.c2[0] >= 10 && s.c2[0] <= 90);
  }
});

t('detecta formato que ja tem data', () => {
  assert.equal(formatHasDate('%H:%M'), false);
  assert.equal(formatHasDate('%H:%M:%S'), false);
  assert.equal(formatHasDate('%a %-d %b · %H:%M'), true);
  assert.equal(formatHasDate('%d/%m/%Y %H:%M'), true);
  assert.equal(formatHasDate('{hora:extenso}'), false);
  assert.equal(formatHasDate('{dia:ordinal} de %B'), true);
});

console.log(`${n} testes ok`);
