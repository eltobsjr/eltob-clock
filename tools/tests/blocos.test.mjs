import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as lab from '../../src/blocos.js';

const ler = f => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8');

test('layouts prontos só usam blocos e larguras que existem', () => {
    for (const p of lab.PRONTOS)
        assert.deepEqual(lab.G.escreve(lab.G.le(p.itens)), p.itens, p.nome);
});
test('todo bloco é desenhado pelo painel e tem altura para cada largura', () => {
    const painel = ler('painel.js');
    for (const [id, b] of Object.entries(lab.BLOCOS)) {
        assert(new RegExp(`\\b${id}\\b`).test(painel.slice(painel.indexOf('const BLOCO = {'), painel.indexOf('const monta ='))), id);
        assert(b.larguras.every(w => (typeof b.alto === 'number' ? b.alto : b.alto[w]) > 0), id);
    }
});
test('o padrão do schema é o primeiro layout pronto', () => {
    const xml = ler('schemas/org.gnome.shell.extensions.eltob-clock.gschema.xml');
    const v = /name="painel-blocos"[^]*?<default>(.*?)<\/default>/.exec(xml)[1];
    assert.deepEqual(JSON.parse(v.replaceAll("'", '"')), lab.PRONTOS[0].itens);
});
test('lista vazia ou estragada volta ao padrão', () => {
    for (const l of [[], ['nada:0:4'], ['']])
        assert.deepEqual(lab.G.escreve(lab.layout(l)), lab.PRONTOS[0].itens);
});
