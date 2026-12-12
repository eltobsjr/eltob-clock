// SPDX-License-Identifier: MIT
// Regras puras do popup "blocos de vidro" (sem imports do GNOME, testavel com node): a curva de temperatura
// do cartao de clima e a decisao de mostrar uma linha de data sob a hora grande.

/** Posicoes y (0 = topo) para os valores, com `pad` de folga em cima e embaixo; valores iguais ficam no meio. */
export function normalizeY(values, height, pad = 8) {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = height - 2 * pad;
  if (max === min) return values.map(() => height / 2);
  return values.map(v => pad + (1 - (v - min) / (max - min)) * span);
}

/** Curva suave (Catmull-Rom convertida em Bezier) por todos os pontos: [{ c1, c2, p }] para cada segmento. */
export function smoothSegments(points) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    out.push({
      c1: [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6],
      c2: [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6],
      p: p2,
    });
  }
  return out;
}

/** O formato ja mostra dia, mes ou ano? Entao a hora grande nao precisa de uma linha de data embaixo. */
export function formatHasDate(format) {
  return /%-?[aAbBdemyYjDFx]|\{(dia|data|mes)/.test(String(format ?? ''));
}
