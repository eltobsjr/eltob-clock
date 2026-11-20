// Testes das regras dos widgets da area de trabalho. Uso: node tools/tests/widgetlogic.test.mjs
import assert from 'node:assert/strict';
import * as W from '../../src/widgetlogic.js';

let n = 0;
function t(name, fn) { fn(); n++; console.log(`PASS ${name}`); }

t('parseWidgets: JSON quebrado ou nao-lista vira o padrao (relogio ASCII)', () => {
  for (const bad of ['', 'xx', '{}', 'null']) {
    const l = W.parseWidgets(bad);
    assert.equal(l.length, 1);
    assert.equal(l[0].kind, 'clock');
    assert.equal(l[0].style, 'ascii');
  }
});

t('parseWidgets: lista vazia fica vazia e tipo invalido e descartado', () => {
  assert.deepEqual(W.parseWidgets('[]'), []);
  assert.equal(W.parseWidgets('[{"kind":"foo"},{"kind":"date"}]').length, 1);
});

t('cleanWidget normaliza estilo, cor, tamanho e posicao', () => {
  const w = W.cleanWidget({ kind: 'clock', style: 'x', accent: 'y', size: 9999, x: -5, y: 500, format: 'semporcento' }, 'a');
  assert.equal(w.style, 'minimal');
  assert.equal(w.accent, 'blue');
  assert.equal(w.size, W.SIZE_MAX);
  assert.equal(w.x, 0);
  assert.equal(w.y, 100);
  assert.equal(w.format, W.DEFAULT_CLOCK_FORMAT);
});

t('ids duplicados ganham id novo; maximo de widgets', () => {
  const l = W.parseWidgets(JSON.stringify([{ kind: 'date', id: 'a' }, { kind: 'timer', id: 'a' }]));
  assert.notEqual(l[0].id, l[1].id);
  const many = Array.from({ length: 20 }, () => ({ kind: 'date' }));
  assert.equal(W.parseWidgets(JSON.stringify(many)).length, W.MAX_WIDGETS);
});

t('add, update e remove', () => {
  let l = W.parseWidgets('[]');
  l = W.addWidget(l, 'weather');
  l = W.addWidget(l, 'weather');
  assert.equal(l.length, 2);
  assert.notEqual(l[0].id, l[1].id);
  assert.notEqual(`${l[0].x}${l[0].y}`, `${l[1].x}${l[1].y}`, 'posicoes escalonadas');
  assert.equal(W.addWidget(l, 'nada').length, 2);
  l = W.updateWidget(l, l[0].id, { style: 'glass', size: 10 });
  assert.equal(l[0].style, 'glass');
  assert.equal(l[0].size, W.SIZE_MIN);
  l = W.removeWidget(l, l[0].id);
  assert.equal(l.length, 1);
});

t('layoutKey ignora so x e y', () => {
  const a = W.parseWidgets(W.serializeWidgets(W.DEFAULT_WIDGETS));
  const b = W.updateWidget(a, a[0].id, { x: 10, y: 90 });
  assert.equal(W.layoutKey(a), W.layoutKey(b));
  assert.notEqual(W.layoutKey(a), W.layoutKey(W.updateWidget(a, a[0].id, { style: 'glass' })));
});

t('asciiRows desenha 5 linhas de largura igual', () => {
  const rows = W.asciiRows('12:34');
  assert.equal(rows.length, 5);
  assert.equal(new Set(rows.map(r => r.length)).size, 1);
  assert.equal(W.asciiRows('0')[0], '###');
  assert.equal(W.asciiRows('0')[2], '#.#');
  assert.deepEqual(W.asciiRows('q'), W.asciiRows(' '), 'glifo desconhecido vira espaco');
});

console.log(`\n${n} testes ok`);
