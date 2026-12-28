// Contas do laboratório: o painel é um mosaico de colunas. Sem St nem Gtk: usado pelo painel, pelas configurações e pelos testes.
// O layout é uma lista em ordem de {id, c, w}: coluna e largura. Cada bloco desce até encostar no de cima, então não há
// buracos nem lugar inválido. No GSettings cada um é "id:coluna:largura".
// Arquivo compartilhado: a origem é ~/dev/linux/eltob-ui/ui (copiado por `eltob sincroniza`).

/** `catalogo`: {id: {larguras: [n, …]}}. Devolve as contas para aquele conjunto de blocos. */
export function grade(catalogo, colunas) {
    const limite = (n, a, b) => Math.max(a, Math.min(b, n));
    const largura = (id, w) => {
        const ls = catalogo[id].larguras;
        return ls.includes(w) ? w : ls[0];
    };
    // um bloco de meia largura só para na metade esquerda ou na direita: nada fica torto
    const passoDe = l => (colunas % l ? 1 : l);
    const acerta = ({id, c, w}) => {
        const l = largura(id, w), passo = passoDe(l);
        return {id, c: limite(Math.round((Number.isFinite(c) ? c : 0) / passo) * passo, 0, colunas - l), w: l};
    };

    /** Só blocos conhecidos, sem repetição e dentro das colunas. */
    const le = textos => {
        const vistos = new Set(), out = [];
        for (const t of textos) {
            const [id, c, w] = String(t).split(':');
            if (!Object.hasOwn(catalogo, id) || vistos.has(id))
                continue;
            vistos.add(id);
            out.push(acerta({id, c: parseInt(c, 10), w: parseInt(w, 10)}));
        }
        return out;
    };
    const escreve = itens => itens.map(i => `${i.id}:${i.c}:${i.w}`);
    const iguais = (a, b) => escreve(a).join() === escreve(b).join();

    /** Posição de cada bloco. `altura(item, larguraEmPx)` é a altura natural dele. */
    const mede = (itens, total, vao, altura) => {
        const cel = (total - vao * (colunas - 1)) / colunas, fundo = new Array(colunas).fill(0);
        const caixas = itens.map(i => {
            const w = i.w * cel + (i.w - 1) * vao, y = Math.max(...fundo.slice(i.c, i.c + i.w)), h = altura(i, w);
            fundo.fill(y + h + (h ? vao : 0), i.c, i.c + i.w);
            return {id: i.id, x: i.c * (cel + vao), y, w, h};
        });
        return {caixas, cel, altura: Math.max(0, Math.max(...fundo) - vao)};
    };

    /** Solta `item` com o ponteiro em (x, y): cai antes do primeiro bloco das mesmas colunas cujo meio está abaixo de y. */
    const solta = (itens, item, x, y, total, vao, altura) => {
        const novo = acerta({...item, c: x / ((total + vao) / colunas)});
        const resto = itens.filter(i => i.id !== item.id), {caixas} = mede(resto, total, vao, altura);
        const antes = resto.findIndex((i, n) => i.c < novo.c + novo.w && novo.c < i.c + i.w && caixas[n].y + caixas[n].h / 2 > y);
        resto.splice(antes < 0 ? resto.length : antes, 0, novo);
        return resto;
    };

    /** Teclado: `dc` muda a coluna; `d` troca de lugar com o vizinho de cima ou de baixo. */
    const move = (itens, id, dc, d) => {
        const n = itens.findIndex(i => i.id === id);
        if (n < 0)
            return itens;
        const eu = acerta({...itens[n], c: itens[n].c + dc * passoDe(itens[n].w)}), out = itens.with(n, eu);
        if (!d)
            return out;
        const divide = i => i.c < eu.c + eu.w && eu.c < i.c + i.w;
        let m = n + d;
        while (out[m] && !divide(out[m]))
            m += d;
        if (!out[m])
            return out;
        out.splice(n, 1);
        out.splice(m, 0, eu);
        return out;
    };
    const estica = (itens, id, w) => itens.map(i => (i.id === id ? acerta({...i, w}) : i));
    const tira = (itens, id) => itens.filter(i => i.id !== id);
    const poe = (itens, id) => (itens.some(i => i.id === id) ? itens : [...itens, acerta({id, c: 0})]);

    // ---- layouts salvos com nome: [{nome, itens}] em JSON ----
    const limpo = nome => (typeof nome === 'string' ? nome.trim().slice(0, 40) : '');
    const mesmo = (a, b) => a.toLowerCase() === b.toLowerCase();
    const leSalvos = json => {
        let d;
        try {
            d = JSON.parse(json);
        } catch {
            return [];
        }
        const out = [];
        for (const l of Array.isArray(d) ? d : []) {
            const nome = limpo(l?.nome), itens = le(Array.isArray(l?.itens) ? l.itens : []);
            if (nome && itens.length && !out.some(o => mesmo(o.nome, nome)))
                out.push({nome, itens});
        }
        return out;
    };
    const escreveSalvos = lista => JSON.stringify(lista.map(l => ({nome: l.nome, itens: escreve(l.itens)})));
    /** Salva; se o nome já existe, substitui no mesmo lugar. */
    const salva = (lista, nome, itens) => {
        nome = limpo(nome);
        if (!nome || !itens.length)
            return lista;
        const n = lista.findIndex(l => mesmo(l.nome, nome));
        return n < 0 ? [...lista, {nome, itens}] : lista.with(n, {nome: lista[n].nome, itens});
    };

    return {colunas, le, escreve, iguais, mede, solta, move, estica, tira, poe, leSalvos, escreveSalvos, salva};
}
