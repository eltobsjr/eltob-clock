// Regras dos widgets da área de trabalho. Uso: node tools/tests/widgetlogic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../../src/widgetlogic.js';

test('JSON estragado vira o padrão; lista vazia fica vazia', () => {
    for (const ruim of ['', 'xx', '{}', 'null'])
        assert.deepEqual(W.le(ruim), W.PADRAO);
    assert.deepEqual(W.le('[]'), []);
});
test('uma lista gravada por versão antiga continua valendo', () => {
    const velha = '[{"id":"w1","kind":"panel","style":"ascii","accent":"green","size":48,"x":97,"y":8,"format":"%H:%M","showDate":true}]';
    assert.deepEqual(W.le(velha), [{kind: 'panel', accent: 'green', size: 48, x: 97, y: 8}]);
});
test('valores fora da faixa são acertados e tipos desconhecidos saem', () => {
    assert.deepEqual(W.le('[{"kind":"clock","accent":"mauve","size":9999,"x":-5,"y":500},{"kind":"nada"},{"kind":"toString"}]'),
        [{kind: 'clock', accent: 'accent', size: W.TAMANHO.max, x: 0, y: 100}]);
});
test('um de cada tipo: pôr, mudar e tirar', () => {
    let l = W.poe(W.poe(W.poe([], 'clock'), 'timer'), 'clock');
    assert.deepEqual(l.map(w => w.kind), ['clock', 'timer']);
    const antes = W.chave(l);
    l = W.muda(l, 'timer', {x: 3, y: 4});
    assert.equal(W.chave(l), antes);
    assert.notEqual(W.chave(W.muda(l, 'timer', {accent: 'red'})), antes);
    assert.deepEqual(W.le(W.escreve(l)), l);
    assert.deepEqual(W.tira(l, 'clock').map(w => w.kind), ['timer']);
});
test('algarismos em blocos: 5 linhas da mesma largura', () => {
    for (const t of ['00:00', '12/03', '-5°', 'a']) {
        const l = W.linhas(t);
        assert.equal(l.length, 5);
        assert.equal(new Set(l.map(x => x.length)).size, 1, t);
    }
});
