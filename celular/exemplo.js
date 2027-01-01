'use strict';
// Dados inventados, para conhecer a página sem ter o programa.
const EXEMPLO = (() => {
  const h = Date.now(), H = (b, z = 0) => Array.from({ length: 24 }, (_, i) => (i < z ? 0 : Math.round(b * (0.75 + 0.35 * Math.sin(i * 1.7) ** 2) * 1e6)));
  const c = (id, n, nv, pc, ca, pk, bo, po, xh, x) => ({ id, n, st: 'farmando', nv, pc, ca, pk, bo, po, rv: 240, ou: 8.4e6, rep: 'ligada', xh: xh * 1e6, px: 0.1, hr: H(xh, 6), hj: { xp: xh * 5.2e6, ouro: 1.3e6, min: 312, niveis: 48, drops: 1, quedas: 0 }, pd: { 'Fire Stone': 3, 'Earth Stone': 2 }, rk: { liga: 'OURO II', pr: 812 }, ...x });
  return { h, s: 'x', v: '0.10.0', cmd: true, ev: { ev: 250, farm: 40, fim: h + 9 * 36e5 }, contas: [c('a', 'Conta 1', 612, 38, 'Numel', 'Blastoise', 4210, 2980, 402, { mm: { n: 'Numel', x: 402e6, g: 0 } }), c('b', 'Conta 2', 588, 71, 'Nincada', 'Charizard', 9120, 0, 231, { mm: { n: 'Numel', x: 318e6, g: 0.38 } }), c('c', 'Conta 3', 540, 12, 'Larvitar', 'Flygon', 760, 1410, 288, {}), { ...c('d', 'Conta 4', 497, 55, 'Pupitar', 'Blastoise', 2300, 640, 0, {}), st: 'pausada', de: h - 7 * 6e4 }],
    dias: [5.1, 6.4, 4.2, 6.9, 7.3, 7.0, 4.8].map((x, i) => ({ d: new Date(h - (6 - i) * 864e5).toISOString().slice(0, 10), xp: x * 1e9 })),
    drops: [[22, 'Conta 1', 'drop', 'Boss Token'], [95, 'Conta 3', 'shiny', 'capturou um Shiny Abra'], [310, 'Conta 2', 'captura', 'capturou Larvitar P4, qualidade 1,71'], [1500, 'Conta 1', 'drop', 'Boss Token']].map(([m, c, t, x]) => ({ h: h - m * 6e4, c, t, x })),
    hist: [[7, 'Conta 4', 'pausada, aberta em outro aparelho'], [64, 'Conta 2', 'voltou a farmar'], [66, 'Conta 2', 'caiu, reabrindo']].map(([m, c, t]) => ({ h: h - m * 6e4, c, t })) };
})();
