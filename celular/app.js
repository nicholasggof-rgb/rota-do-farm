'use strict';
const PONTE = 'wss://rota-ponte.nicholasggof.workers.dev', $ = (i) => document.getElementById(i);
const el = (t, a = {}, ...f) => { const n = document.createElement(t); for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; if (k === 'on') n.addEventListener('click', v); else if (k === 'w') n.style.width = v; else if (k === 'al') n.style.height = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...f.flat(9).filter((x) => x != null && x !== false)); return n; };
const nf = (n, c = 0) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: c }), num = (v) => (Number.isFinite(v) ? v : 0);
const curto = (v) => { const a = Math.abs(v); return a >= 1e9 ? nf(v / 1e9, 2) + ' bi' : a >= 1e6 ? nf(v / 1e6, a < 1e7 ? 1 : 0) + ' mi' : a >= 1e3 ? nf(v / 1e3) + ' mil' : nf(v); };
const tempo = (ms) => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 1 ? 'menos de 1 min' : m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h${m % 60 && m < 600 ? ` ${m % 60} min` : ''}` : `${Math.round(m / 1440)} dias`; };
const ROT = { carregando: 'Carregando', login: 'Precisa entrar de novo, no computador', farmando: 'Farmando', pausada: 'Aberta em outro aparelho', caiu: 'Reconectando', desligada: 'Desligada no programa' };
const guarda = { le: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, poe: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), APP = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let E = null, pag = 'contas', aberta = null, filtro = '', desvio = 0, chave = null, cofre = null, ws = null, rede = 'abrindo', fora = 0, foraEm = 0, exemplo = false, foto = {}, pedindo = null;
// No iPhone o aplicativo da tela inicial não enxerga o que o navegador guardou: o código precisa ir junto no endereço.
if (IOS) $('man').href = 'ios.json';
if (window.top !== window) document.documentElement.classList.add('esc'); // dentro do site, acompanha o fundo escuro dele

const recado = (t) => { clearTimeout(recado.t); $('recado').textContent = t; $('recado').hidden = false; recado.t = setTimeout(() => { $('recado').hidden = true; }, 4200); };
const leChave = (t) => (/(?:^|#|=)([\w-]{43})$/.exec(String(t || '').trim()) || [])[1] || null;
const agora = () => Date.now() - desvio;

// ---------- conexão ----------
let tenta = 0, tRe = null, vez = 0, voltaPing = 0;
function religa(ms) { clearTimeout(tRe); tRe = setTimeout(conecta, ms); }
async function conecta() {
  clearTimeout(tRe); if (!chave || exemplo) return; const v = ++vez; try { ws?.close(); } catch {} ws = null;
  try { cofre ||= await abreCofre(chave); } catch { sai(false); return recado('Esse código não abriu. Leia de novo no programa.'); }
  if (v !== vez) return; const w = ws = new WebSocket(`${window.PONTE_TESTE || PONTE}/s/${cofre.sala}`, ['rota', 'cel.' + cofre.leitor]); w.binaryType = 'arraybuffer';
  let fila = Promise.resolve();
  w.onopen = () => { voltaPing = Date.now(); };
  w.onmessage = ({ data }) => {
    if (v !== vez) return; voltaPing = Date.now(); if (data === 'o') return;
    fila = fila.then(async () => {
      if (typeof data === 'string') { const j = JSON.parse(data); if ('pc' in j) { tenta = 0; rede = j.pc ? 'vivo' : 'semPc'; fora = num(j.ha); foraEm = Date.now(); if (j.idade) idade = j.idade; mostraJa(); } return; }
      const o = await cofre.abre(data).catch(() => null); if (!o || v !== vez) return;
      if (o.contas) { desvio = Date.now() - o.h - (idade || 0); idade = 0; E = o; visita(); guarda.poe('rota-ult', JSON.stringify({ q: Date.now(), E })); mostraJa(); } else responde(o);
    }).catch(() => {});
  };
  w.onclose = (e) => { if (v !== vez) return; ws = null; if (e.code === 4403 || e.code === 4404) { rede = e.code === 4403 ? 'trocou' : 'semSala'; mostra(); if (e.code === 4404) religa(15000); return; } rede = 'semNet'; mostra(); if (!document.hidden) religa(Math.min(20000, 1000 * 2 ** tenta++)); };
}
let idade = 0;
setInterval(() => { if (ws?.readyState === 1) { if (Date.now() - voltaPing > 50000) return conecta(); ws.send('p'); } }, 20000);
// Tela apagada não gasta internet nem bateria. Ao voltar, conecta na hora.
let tDorme = null;
document.addEventListener('visibilitychange', () => { clearTimeout(tDorme); if (document.hidden) tDorme = setTimeout(() => { vez++; try { ws?.close(); } catch {} ws = null; }, 15000); else if (!ws && rede !== 'trocou') { rede = 'abrindo'; mostra(); conecta(); } });
addEventListener('online', () => { if (chave && !ws) conecta(); });

const espera = new Map(); let nPed = 0;
async function pede(q, d = {}, ms = 25000) {
  if (exemplo) { recado('Isto é só um exemplo.'); return null; }
  if (ws?.readyState !== 1 || rede !== 'vivo' || !E?.s) { recado('O computador não está conectado agora.'); return null; }
  const r = `${Date.now().toString(36)}${(nPed++).toString(36)}`, b = await cofre.fecha({ q, r, s: E.s, ...d });
  return new Promise((ok) => { const t = setTimeout(() => { espera.delete(r); recado('O computador não respondeu. Tente de novo.'); ok(null); }, ms); espera.set(r, (o) => { clearTimeout(t); espera.delete(r); ok(o); }); ws.send(b); });
}
function responde(o) { espera.get(o.r)?.(o); }
async function manda(q, d, certo) { if (pedindo) return; pedindo = q; mostra(); const o = await pede(q, d); pedindo = null; if (o) recado(o.erro || o.ok || certo); mostra(); }

// ---------- controle de longe ----------
// Jogar no celular sem o computador tomar a conta de volta, e com hora marcada para ela voltar.
let certo = '', tCerto = null; const duas = (k, f) => () => { if (certo !== k) { certo = k; clearTimeout(tCerto); tCerto = setTimeout(() => { certo = ''; mostra(); }, 4000); return mostra(); } certo = ''; f(); };
function controle(c, vivo) {
  const off = !vivo || !!pedindo || !!vivoDe, b = (t, f, cls) => el('button', { class: cls || '', disabled: off, on: f }, t), joga = (min) => manda('livre', { c: c.id, v: true, min });
  if (c.st === 'desligada') return el('section', { class: 'jan' }, el('h2', {}, 'Conta desligada'), el('p', {}, 'Ela não está farmando no computador.'), el('div', { class: 'bts' }, b('Ligar no computador', () => manda('ligar', { c: c.id }), 'pri tudo')));
  return el('section', { class: 'jan' }, el('h2', {}, c.lv ? 'Você está jogando' : 'Vou jogar no celular'), el('p', { class: 'soft' }, c.lv ? (c.la ? `Ela volta sozinha para o computador às ${hm(c.la)}.` : 'O computador não vai tomar a conta de volta.') : 'Escolha por quanto tempo. Depois, a conta volta sozinha para o computador.'),
    c.lv ? el('div', { class: 'bts' }, b(pedindo === 'livre' ? 'Devolvendo...' : 'Devolver agora', () => manda('livre', { c: c.id, v: false, volta: true }), 'pri tudo')) : el('div', { class: 'bts tres' }, b('30 min', () => joga(30)), b('1 hora', () => joga(60)), b('2 horas', () => joga(120)), b('Até eu devolver', () => joga(0), 'tudo')),
    el('div', { class: 'bts' }, b(pedindo === 'reabrir' ? 'Reabrindo...' : 'Reabrir', () => manda('reabrir', { c: c.id })), b(certo === 'off' + c.id ? 'Desligar mesmo?' : 'Desligar', duas('off' + c.id, () => manda('desligar', { c: c.id })), 'fraco')));
}
// ---------- telas ----------
const sobra = (t) => tempo(t - agora()), barra = (p) => el('div', { class: 'prog' }, el('i', { w: Math.max(0, Math.min(100, num(p))) + '%' }));
const itens = (c) => { const t = [], f = (v, um, varios, pouco) => { if (v == null) return; t.push(t.length ? ', ' : '', v === 0 ? el('span', { class: 'mau' }, 'sem ' + varios) : v < pouco ? el('span', { class: 'med' }, `${nf(v)} ${v === 1 ? um : varios}`) : `${nf(v)} ${varios}`); }; f(c.bo, 'bola', 'bolas', 300); f(c.po, 'poção', 'poções', 100); return t; };
function cartao(c) {
  return el('button', { class: 'conta ' + (c.st in ROT ? c.st : ''), on: () => { aberta = c.id; metaV = null; mostra(); scrollTo(0, 0); } },
    el('div', { class: 'lin' }, el('span', { class: 'nm' }, el('i'), c.n), c.xh ? el('span', { class: 'xh' }, `${curto(c.xh)}/h`) : null),
    c.st !== 'farmando' ? el('p', { class: c.st === 'carregando' ? 'soft' : 'med' }, ROT[c.st] || c.st, c.de ? `, há ${tempo(agora() - c.de)}` : '') : null,
    c.nv ? [el('div', { class: 'lin' }, el('p', { class: 'g' }, `Nível ${nf(c.nv)}`), el('span', { class: 'soft' }, c.px != null && c.st === 'farmando' ? `próximo em ${tempo(c.px * 36e5)}` : '')), barra(c.pc), el('div', { class: 'lin soft' }, el('span', {}, c.ca ? `Caçando ${c.ca}` : ''), el('span', {}, itens(c)))] : null, c.lv ? el('p', { class: 'soft' }, c.la ? `Você está jogando. Volta sozinha às ${hm(c.la)}.` : 'Você está jogando.') : null);
}
const evento = () => (E.ev && E.ev.fim > agora() ? el('div', { class: 'faixa' }, el('b', {}, `Evento +${E.ev.ev}% XP${E.ev.farm ? `, +${E.ev.farm}% farm` : ''}`), el('span', {}, `acaba em ${sobra(E.ev.fim)}`)) : null);
const soma = (k) => E.contas.reduce((a, c) => a + num(c.hj?.[k]), 0);
const caixa = (t, v) => el('div', {}, el('b', {}, v), el('span', {}, t));
const hoje = () => el('section', { class: 'jan' }, el('h2', {}, 'Hoje'), el('div', { class: 'hoje' }, caixa('XP', curto(soma('xp'))), caixa('Ouro', curto(soma('ouro'))), caixa('Níveis', nf(soma('niveis'))), caixa('Horas de farm', nf(soma('min') / 60, 1)), caixa('Drops raros', nf(soma('drops'))), caixa('Quedas', nf(soma('quedas')))));
function horas(l, t) { const mx = Math.max(1, ...l), h0 = new Date(agora()).getHours(); return l.some(Boolean) ? el('section', { class: 'jan' }, el('h2', {}, t), el('p', { class: 'soft' }, `Últimas 24 horas. Melhor hora: ${curto(mx)}.`), el('div', { class: 'bar', role: 'img', 'aria-label': `${t}, últimas 24 horas. Maior: ${curto(mx)}.` }, l.map((v, i) => el('i', { class: v ? (i === 23 ? 'ag' : '') : 'zero', al: Math.max(1, v / mx * 100) + '%' }))), el('div', { class: 'eixo' }, el('span', {}, `${(h0 + 1) % 24}h`), el('span', {}, `${(h0 + 13) % 24}h`), el('span', {}, 'agora'))) : null; }
function semana() { const mx = Math.max(1, ...E.dias.map((d) => d.xp)); return el('section', { class: 'jan' }, el('h2', {}, 'XP na semana'), el('div', { class: 'sem' }, E.dias.map((d) => el('div', {}, d.xp ? curto(d.xp) : '', el('i', { class: d.xp ? '' : 'zero', al: Math.max(3, d.xp / mx * 84) + 'px' }), new Date(d.d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''))))); }
function mes() { const l = E.mes || [], mx = Math.max(1, ...l); return l.filter(Boolean).length > 7 ? el('section', { class: 'jan' }, el('h2', {}, 'Últimos 30 dias'), el('p', { class: 'soft' }, `${curto(l.reduce((a, v) => a + v, 0))} de XP. Melhor dia: ${curto(mx)}.`), el('div', { class: 'bar', role: 'img', 'aria-label': `XP nos últimos 30 dias. Melhor dia: ${curto(mx)}.` }, l.map((v, i) => el('i', { class: v ? (i === 29 ? 'ag' : '') : 'zero', al: Math.max(1, v / mx * 100) + '%' }))), el('div', { class: 'eixo' }, el('span', {}, '30 dias atrás'), el('span', {}, 'hoje'))) : null; }
function comparo() { const l = E.contas.filter((c) => c.hj?.xp).sort((a, b) => b.hj.xp - a.hj.xp), mx = Math.max(1, ...l.map((c) => c.hj.xp)); return l.length > 1 ? el('section', { class: 'jan comp' }, el('h2', {}, 'XP de cada conta hoje'), l.map((c) => el('div', {}, el('div', { class: 'lin' }, el('span', {}, c.n), el('b', {}, curto(c.hj.xp))), barra(c.hj.xp / mx * 100)))) : null; }
function detalhe(c) {
  const h = c.hj || {}, rep = /^ligada/i.test(c.rep || ''), d = (v) => (v != null && !rep ? `, dá para ${tempo(v * 36e5)}` : '');
  const L = [['Situação', ROT[c.st] || c.st], ['Caçando', c.ca], ['Pokémon em uso', c.pk], ['Próximo nível', c.px != null ? tempo(c.px * 36e5) : null], ['XP por hora', c.xh ? curto(c.xh) : null], ['XP hoje', h.xp ? curto(h.xp) : null], ['Níveis hoje', h.niveis || null], ['Ouro', c.ou != null ? `${curto(c.ou)}${h.ouro ? ` (${h.ouro > 0 ? '+' : ''}${curto(h.ouro)} hoje)` : ''}` : null], ['Bolas', c.bo != null ? nf(c.bo) + d(c.pb) : null], ['Poções', c.po != null ? nf(c.po) + d(c.pp) : null], ['Repor itens', c.rep ? (rep ? 'ligado' : c.rep) : null], ['Revives', c.rv != null ? nf(c.rv) : null], ['PvP', c.rk ? `${c.rk.liga}, ${nf(c.rk.pr)} PR` : null], ...Object.entries(c.pd || {}).map(([a, b]) => [a, nf(b)])];
  const f = foto[c.id], vivo = rede === 'vivo' || exemplo;
  return [el('div', { class: 'topo' }, el('button', { class: 'fraco', on: () => { aberta = null; vivoDe = null; mostra(); } }, 'Voltar'), el('h2', {}, c.n)),
    c.st !== 'farmando' ? el('p', { class: 'faixa mal' }, el('b', {}, ROT[c.st] || c.st), c.de ? ` há ${tempo(agora() - c.de)}.` : '.', c.st === 'pausada' ? ' Ela está aberta em outro lugar. Se for você jogando, está tudo certo.' : '') : null,
    exemplo && vivoDe === c.id && cenas ? cenas[c.id] : f ? el('div', { class: 'fv' + (f.zoom ? ' zoom' : ''), on: () => { f.zoom = !f.zoom; mostra(); } }, el('img', { class: 'foto', src: f.u, alt: `Tela de ${c.n}` })) : null, f ? el('p', { class: 'soft' }, vivoDe === c.id ? 'Ao vivo, com alguns segundos de atraso. Toque na tela para ampliar.' : `Foto de ${new Date(f.h).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Toque nela para ampliar.`) : null,
    el('div', { class: 'bts' }, c.st === 'desligada' ? null : [el('button', { class: 'pri', disabled: !vivo || (!!pedindo && !vivoDe), on: () => aoVivo(c) }, vivoDe === c.id ? 'Parar' : 'Ver ao vivo'), el('button', { disabled: !vivo || !!pedindo || !!vivoDe, on: () => pegaFoto(c) }, pedindo === 'foto' ? 'Buscando...' : 'Só uma foto')],
      null),
    E.cmd ? controle(c, vivo) : null,
    rota(c),
    !c.me && c.mm && c.mm.g >= 0.05 ? el('p', { class: 'faixa' }, el('span', {}, `Renderia mais no ${c.mm.n}: `, el('span', { class: 'bem' }, `${curto(c.mm.x)} de XP por hora, ${nf(c.mm.g * 100)}% a mais`))) : null,
    el('section', { class: 'jan' }, c.nv ? [el('p', { class: 'g conta-nv' }, `Nível ${nf(c.nv)}`), barra(c.pc)] : null, el('dl', {}, L.filter((x) => x[1] != null && x[1] !== '').map(([a, b]) => [el('dt', {}, a), el('dd', {}, String(b))]))), horas(c.hr || [], 'XP hora a hora')];
}
let vivoDe = null;
async function aoVivo(c) {
  if (vivoDe === c.id) { vivoDe = null; mostra(); return; } vivoDe = c.id; if (exemplo) { await ligaCenas(); marca = ''; return mostra(); } mostra(); let ruim = 0;
  while (vivoDe === c.id && aberta === c.id && pag === 'contas' && !document.hidden && ruim < 3) { const t = Date.now(), o = await pede('foto', { c: c.id }); if (vivoDe !== c.id) break; if (o?.jpg) { foto[c.id] = { ...foto[c.id], u: 'data:image/jpeg;base64,' + o.jpg, h: Date.now() }; ruim = 0; const i = document.querySelector('.foto'); if (i) i.src = foto[c.id].u; else mostra(); } else ruim++; if (exemplo) break; await new Promise((r) => setTimeout(r, Math.max(300, 2600 - (Date.now() - t)))); }
  if (vivoDe === c.id) { vivoDe = null; mostra(); }
}
// As telas de todas as contas juntas. Para sozinha depois de 10 minutos, para não gastar internet à toa.
let mosaico = false, mosaicoAte = 0, telas = {}, cenas = null, tCena = null, luz = null;
const ligaCenas = async () => { // no exemplo, cenas desenhadas no lugar das telas
  if (!self.Cenas) await new Promise((ok) => { const s = document.createElement('script'); s.src = '../cenas.js'; s.onload = s.onerror = ok; document.head.append(s); }); if (!self.Cenas || cenas) return; await Cenas.pronto;
  cenas = Object.fromEntries(E.contas.map((c, i) => { const k = el('canvas', { class: 'foto', width: Cenas.LW, height: Cenas.LH, role: 'img', 'aria-label': `Tela de ${c.n}` }); Cenas.pinta(Cenas.N[i], i, k); return [c.id, k]; }));
  clearInterval(tCena); tCena = setInterval(() => { if (document.hidden || !(mosaico || vivoDe)) return; E.contas.forEach((c, i) => { if (c.st !== 'farmando') return; Cenas.passo(Cenas.N[i]); Cenas.pinta(Cenas.N[i], i, cenas[c.id]); }); }, 85);
};
async function verTodas() {
  mosaico = true; mosaicoAte = Date.now() + 6e5; mostra(); scrollTo(0, 0); if (exemplo) { await ligaCenas(); marca = ''; return mostra(); } try { luz = await navigator.wakeLock?.request('screen'); } catch {} let ruim = 0;
  while (mosaico && pag === 'contas' && !aberta && !document.hidden && ruim < 3 && Date.now() < mosaicoAte) {
    const t = Date.now(), o = await pede('telas'); if (!mosaico) break; if (o?.t) { ruim = 0; for (const [id, j] of Object.entries(o.t)) { const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(j), (x) => x.charCodeAt(0))], { type: 'image/jpeg' })), v = telas[id]; telas[id] = u; const i = document.querySelector(`[data-tela="${id}"]`); if (i) { i.src = u; i.hidden = false; } if (v) setTimeout(() => URL.revokeObjectURL(v), 3000); } mostra(); } else ruim++;
    await new Promise((r) => setTimeout(r, Math.max(400, 3000 - (Date.now() - t))));
  }
  paraTodas();
}
function paraTodas() { mosaico = false; luz?.release?.().catch(() => {}); luz = null; if (!aberta) mostra(); }
const grade = () => [el('div', { class: 'topo' }, el('button', { class: 'fraco', on: paraTodas }, 'Voltar'), el('h2', {}, 'Ao vivo')), el('div', { class: 'mos' }, E.contas.map((c) => el('button', { class: 'mo ' + (c.st in ROT ? c.st : ''), on: () => { mosaico = false; aberta = c.id; mostra(); scrollTo(0, 0); if (c.st === 'farmando') aoVivo(c); } }, el('span', { class: 'lin' }, el('span', { class: 'nm' }, el('i'), c.n), el('span', { class: 'soft' }, c.nv ? `Nível ${nf(c.nv)}` : '')), cenas?.[c.id] || el('img', { class: 'foto', 'data-tela': c.id, src: telas[c.id], hidden: !telas[c.id], alt: `Tela de ${c.n}` }), !cenas && !telas[c.id] ? el('span', { class: 'esperaT' }, c.st === 'desligada' ? 'Desligada' : 'Abrindo a tela...') : null, c.st !== 'farmando' ? el('span', { class: 'med' }, ROT[c.st] || c.st) : null))), el('p', { class: 'soft' }, 'Atualiza a cada 3 segundos. Toque em uma tela para ver maior. Para sozinho depois de 10 minutos.')];
async function pegaFoto(c) { if (pedindo) return; pedindo = 'foto'; mostra(); const o = await pede('foto', { c: c.id }); pedindo = null; if (o?.jpg) foto[c.id] = { u: 'data:image/jpeg;base64,' + o.jpg, h: Date.now() }; else if (o) recado(o.erro || 'Não consegui a foto agora.'); mostra(); }
const hm = (h) => new Date(h + desvio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const nomeDia = (h) => { const a = new Date(h + desvio).toDateString(); return a === new Date().toDateString() ? 'Hoje' : a === new Date(Date.now() - 864e5).toDateString() ? 'Ontem' : new Date(h + desvio).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }); };
function linhas(l, f) { let u = ''; return el('ul', { class: 'ev' }, l.flatMap((d) => { const n = nomeDia(d.h), r = n !== u ? [el('li', { class: 'dia' }, n)] : []; u = n; return [...r, f(d)]; })); }
function drops() {
  const nomes = [...new Set(E.drops.map((d) => d.c))], l = E.drops.filter((d) => !filtro || d.c === filtro);
  return [el('h2', { class: 'g tit' }, 'Drops raros'), nomes.length > 1 ? el('div', { class: 'fil' }, ['', ...nomes].map((n) => el('button', { 'aria-pressed': String(filtro === n), on: () => { filtro = n; mostra(); } }, n || 'Todas'))) : null,
    el('section', { class: 'jan' }, l.length ? linhas(l, (d) => el('li', { class: d.t }, el('b', {}, d.x), d.v ? ' (vendido)' : '', el('small', {}, `${d.c}, ${hm(d.h)}`))) : el('p', {}, 'Nada raro ainda. Quando cair um shiny, Boss Token, fragmento ou captura boa, aparece aqui.'))];
}
const temPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// Desde a última vez que a pessoa olhou: compara com o que ficou guardado neste celular.
let antes = null; const resumoDe = () => ({ h: agora(), c: Object.fromEntries(E.contas.map((c) => [c.id, c.nv])) });
function visita() { if (antes || exemplo || !E) return; try { antes = JSON.parse(guarda.le('rota-visto')) || {}; } catch { antes = {}; } setInterval(() => { if (!document.hidden && E && rede === 'vivo') guarda.poe('rota-visto', JSON.stringify(resumoDe())); }, 20000); }
function desde() {
  const a = exemplo ? { h: agora() - 5.2 * 36e5, c: { a: 590, b: 571, c: 522, d: 497 } } : antes; if (!a?.h || agora() - a.h < 20 * 6e4) return null;
  const l = E.contas.filter((c) => c.nv && a.c[c.id] && c.nv > a.c[c.id]).map((c) => `${c.n} +${nf(c.nv - a.c[c.id])}`), d = E.drops.filter((x) => x.h > a.h), q = (E.hist || []).filter((x) => x.h > a.h && /^caiu/.test(x.t)).length;
  return el('section', { class: 'jan desde' }, el('h2', {}, 'Desde a última vez'), el('p', { class: 'soft' }, `Você olhou há ${tempo(agora() - a.h)}.`), el('p', {}, el('b', {}, l.length ? `Níveis: ${l.join(', ')}.` : 'Nenhum nível novo.')), el('p', {}, `${d.length ? `Drops: ${d.slice(0, 4).map((x) => `${x.x} (${x.c})`).join(', ')}${d.length > 4 ? ` e mais ${d.length - 4}` : ''}.` : 'Nenhum drop raro.'} ${q ? `${q} ${q === 1 ? 'queda' : 'quedas'}.` : 'Nenhuma queda.'}`), el('button', { class: 'fraco', on: () => { antes = {}; if (exemplo) visto = true; guarda.poe('rota-visto', JSON.stringify(resumoDe())); mostra(); } }, 'Certo'));
}
let visto = false, inscrito = false; async function vePush() { try { inscrito = temPush() && Notification.permission === 'granted' && !!(await (await navigator.serviceWorker.ready).pushManager.getSubscription()) && guarda.le('rota-push') === E?.vp; } catch { inscrito = false; } }
async function ligaPush() {
  if (exemplo) return recado('Isto é só um exemplo.');
  try {
    if ((await Notification.requestPermission()) !== 'granted') return recado('Os avisos estão bloqueados para esta página, nas configurações do celular.');
    if (!E?.vp) return recado('O computador não está conectado agora.');
    const r = await navigator.serviceWorker.ready; const a = await r.pushManager.getSubscription(); if (a) await a.unsubscribe();
    const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64.de(E.vp) }); const o = await pede('push', { sub: s.toJSON() }); if (!o || o.erro) { await s.unsubscribe(); return o && recado(o.erro); }
    guarda.poe('rota-push', E.vp); recado('Pronto! Mandei um aviso de teste.');
  } catch { recado('Este navegador não deixou ligar os avisos.'); } finally { await vePush(); mostra(); }
}
async function desligaPush() { try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { await pede('push-tira', { fim: s.endpoint }); await s.unsubscribe(); } } catch {} guarda.poe('rota-push', null); await vePush(); mostra(); }
let instalar = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalar = e; if (pag === 'mais') mostra(); });
const QUE = { xph: ['ganhar menos XP por hora que', 'Milhões por hora', (v) => `ganhar menos de ${nf(v, 1)} mi de XP por hora`], nivel: ['chegar ao nível', 'Nível', (v) => `chegar ao nível ${nf(v)}`], poc: ['tiver poções para menos de', 'Horas', (v) => `tiver poções para menos de ${nf(v, 1)} h`], bola: ['tiver bolas para menos de', 'Horas', (v) => `tiver bolas para menos de ${nf(v, 1)} h`], ouro: ['passar de quanto ouro', 'Milhões de ouro', (v) => `passar de ${nf(v, 1)} mi de ouro`], caca: ['mudar de caça', '', () => 'mudar de caça'], ouroMin: ['ficar com menos ouro que', 'Milhões de ouro', (v) => `ficar com menos de ${nf(v, 1)} mi de ouro`] };
let fr = { conta: '*', que: 'xph', v: '' };
const campo = (t, n) => el('label', {}, t, n), lista = (l, v, f) => { const s = el('select', {}, l.map(([a, b]) => el('option', { value: a, selected: a === v }, b))); s.addEventListener('change', () => { f(s.value); mostra(); }); return s; };
function regras() {
  const i = el('input', { id: 'rv', type: 'number', inputmode: 'decimal', min: 0, step: 'any', value: fr.v }); i.addEventListener('input', () => { fr.v = i.value; });
  return el('section', { class: 'jan' }, el('h2', {}, 'Avisos do seu jeito'), el('div', { class: 'cola' }, campo('Conta', lista([['*', 'Qualquer conta'], ...E.contas.map((c) => [c.id, c.n])], fr.conta, (v) => { fr.conta = v; })), campo('Me avise quando ela', lista(Object.entries(QUE).map(([k, v]) => [k, v[0]]), fr.que, (v) => { fr.que = v; })), fr.que === 'caca' ? null : campo(QUE[fr.que][1], i), el('button', { disabled: rede !== 'vivo' || !!pedindo, on: async () => { await manda('regra', { conta: fr.conta, que: fr.que, v: Number(String(fr.v).replace(',', '.')) }); fr.v = ''; marca = ''; mostra(); } }, 'Criar aviso')),
    E.rg?.length ? el('ul', { class: 'ev' }, E.rg.map((r) => el('li', { class: 'lin' }, el('span', { class: 'quebra' }, el('b', {}, r.nome), ` ${QUE[r.que]?.[2](r.v) || ''}${r.ativo ? '' : ' (pausado)'}`), el('button', { class: 'fraco', disabled: rede !== 'vivo' || !!pedindo, on: () => manda('regra-tira', { id: r.id }) }, 'Apagar')))) : null);
}
let sono = null, hs = Number(guarda.le('rota-horas')) || 8;
const SONO = () => ({ horas: hs, geral: [{ n: 1, t: 'O evento de +250% de XP acaba antes de você voltar. A conta do nível já considera isso.' }], contas: E.contas.map((c) => ({ nome: c.n, nivel: c.nv, itens: [c.po === 0 ? { n: 1, t: 'Está sem poções. Repor itens está ligado: confira se o ouro dá.' } : c.st !== 'farmando' ? { n: 2, t: 'Está aberta em outro aparelho.' } : { n: 0, t: 'Tudo certo.' }], acorda: { nivel: c.nv + 41 } })) });
function dormir() {
  const i = el('input', { id: 'hs', type: 'number', inputmode: 'numeric', min: 1, max: 48, value: hs }); i.addEventListener('input', () => { hs = Math.max(1, Math.min(48, +i.value || 8)); guarda.poe('rota-horas', hs); });
  return el('section', { class: 'jan' }, el('h2', {}, 'Vou dormir'), el('p', { class: 'soft' }, 'Confere se as contas aguentam até você voltar.'), el('div', { class: 'cola' }, campo('Volto daqui a quantas horas', i), el('button', { disabled: rede !== 'vivo' || !!pedindo, on: async () => { if (exemplo) { sono = SONO(); return mostra(); } pedindo = 'noite'; mostra(); const o = await pede('noite', { h: hs }); pedindo = null; if (o?.noite) sono = o.noite; else if (o?.erro) recado(o.erro); mostra(); } }, pedindo === 'noite' ? 'Conferindo...' : 'Conferir')),
    sono ? [sono.geral.length ? el('ul', { class: 'pts' }, sono.geral.map((x) => el('li', {}, x.t))) : null, el('ul', { class: 'ev' }, sono.contas.map((c) => el('li', {}, el('div', { class: 'lin' }, el('b', {}, c.nome), el('span', { class: 'soft' }, c.acorda && c.itens[0].n < 2 ? `nível ${nf(c.nivel)} → ${nf(c.acorda.nivel)}` : '')), c.itens.map((x) => el('p', { class: ['bem', 'med', 'mau'][x.n] }, x.t)))))] : null);
}
const falta = (p) => { const f = p.fim - agora(); return p.u === 'd' ? `${Math.max(1, Math.round(f / 864e5))} ${Math.round(f / 864e5) <= 1 ? 'dia' : 'dias'}` : tempo(f); };
function prazos() { const l = (E.pz || []).filter((p) => p.fim > agora()).slice(0, 8); return l.length ? el('section', { class: 'jan' }, el('h2', {}, 'Prazos'), el('dl', {}, l.map((p) => [el('dt', {}, `${p.n}, ${p.c}`), el('dd', { class: p.fim - agora() < 108e5 ? 'med' : '' }, falta(p))]))) : null; }
function tarefas() {
  const t = E.tf; if (!t?.contas.length) return null; const f = t.l.reduce((a, x) => a + x.f.filter(Boolean).length, 0), tot = t.l.length * t.contas.length;
  return el('section', { class: 'jan' }, el('h2', {}, 'Tarefas do dia'), el('p', { class: 'soft' }, f === tot ? 'Tudo feito por hoje.' : `${f} de ${tot} feitas. Os números são as contas, na ordem da primeira tela.`), el('div', { class: 'tar' }, t.l.map((x) => el('div', {}, el('span', {}, x.t), t.contas.map((c, i) => el('button', { class: 'cx', role: 'checkbox', 'aria-checked': String(x.f[i]), 'aria-label': `${x.t}, ${c.n}`, disabled: rede !== 'vivo', on: async () => { x.f[i] = !x.f[i]; mostra(); if (!exemplo) await pede('tarefa', { a: 'marca', t: x.id, c: c.id }); } }, String(i + 1)))))));
}
const quandoE = (x) => { const d = new Date(x + desvio), n = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return `${n === 0 ? 'hoje' : n === 1 ? 'amanhã' : d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'numeric' })} às ${hm(x)}`; };
let metaV = null;
function rota(c) {
  const r = E.rt?.[c.id], i = el('input', { id: 'mv', type: 'number', inputmode: 'numeric', min: 2, max: 2500, placeholder: 'Nível que você quer', value: metaV ?? c.me ?? '' }); i.addEventListener('input', () => { metaV = i.value; });
  return el('section', { class: 'jan' }, el('h2', {}, 'Rota guiada'), r && !r.sem ? (r.chegou ? el('p', {}, 'Meta batida! Ponha uma nova.') : [el('p', { class: 'g conta-nv' }, tempo(r.h * 36e5)), el('p', { class: 'soft' }, `Chega ${quandoE(r.t)}.`), el('ol', { class: 'rota' }, r.l.map((p, k) => el('li', { class: k ? '' : 'ja' }, el('b', {}, p.n), el('span', {}, k ? `do ${nf(p.de)} ao ${nf(p.ate)}, ${tempo(p.ms)}` : p.n === r.agora ? `você está aqui, até o ${nf(p.ate)}` : r.g != null && r.g < 0.05 ? `quase igual ao ${r.agora}, pode ficar. Até o ${nf(p.ate)}` : `troque agora, até o ${nf(p.ate)}`))), el('li', { class: 'fim' }, el('b', {}, `Nível ${nf(r.meta)}`)))]) : el('p', { class: 'soft' }, c.me ? 'Calculando o caminho...' : 'Ponha uma meta e veja onde caçar em cada nível.'),
    E.cmd ? el('div', { class: 'cola' }, i, el('button', { disabled: rede !== 'vivo' || !!pedindo, on: async () => { await manda('meta', { c: c.id, v: Number(metaV) || 0 }); metaV = null; } }, c.me ? 'Mudar a meta' : 'Traçar a rota')) : null);
}
const instala = () => APP ? null : el('section', { class: 'jan' }, el('h2', {}, 'Pôr na tela inicial'), instalar ? [el('p', {}, 'Abre como um aplicativo, sem passar por loja.'), el('button', { class: 'pri', on: async () => { instalar.prompt(); instalar = null; mostra(); } }, 'Instalar')] : IOS ? el('p', {}, 'No Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. No iPhone, os avisos só funcionam abrindo por lá.') : el('p', {}, 'No menu do navegador (os três pontinhos), toque em “Adicionar à tela inicial”.'));
const celular = () => el('section', { class: 'jan' }, el('h2', {}, 'Este celular'), el('p', { class: 'soft' }, `Programa na versão ${E.v}. Os dados viajam cifrados: só este celular e o seu computador conseguem ler.`), E.cmd ? el('div', { class: 'bts' }, el('button', { class: 'tudo', disabled: rede !== 'vivo' || !!pedindo, on: duas('rei', () => manda('reiniciar')) }, certo === 'rei' ? 'Reiniciar mesmo? As contas param por 1 minuto' : 'Reiniciar o programa no computador')) : null, el('button', { class: 'fraco', on: () => sai(true) }, exemplo ? 'Sair do exemplo' : 'Desconectar este celular'));
const PAG = { hoje: () => [prazos(), tarefas(), dormir()], mais: () => [instala(), celular()] };
function avisos() {
  return [el('section', { class: 'jan' }, el('h2', {}, 'Avisos neste celular'), !temPush() ? el('p', {}, IOS && !APP ? 'Primeiro ponha a página na tela inicial e abra por lá.' : 'Este navegador não recebe avisos. Tente pelo Chrome.') : inscrito ? [el('p', {}, 'Ligados. Chegam mesmo com a página fechada: conta parada, drop raro, itens acabando e computador fora do ar. O que avisar você escolhe no programa, em Ajustes, Avisos.'), el('div', { class: 'bts' }, el('button', { on: () => manda('teste', {}, 'Mandei um aviso de teste.') }, 'Testar'), el('button', { class: 'fraco', on: desligaPush }, 'Desligar'))] : [el('p', {}, 'Conta parada, drop raro, itens acabando e computador fora do ar. Chegam mesmo com a página fechada.'), el('button', { class: 'pri', on: ligaPush }, 'Ligar os avisos')]),
    regras(), el('section', { class: 'jan' }, el('h2', {}, 'O que aconteceu'), E.hist?.length ? linhas(E.hist, (d) => el('li', {}, el('b', {}, d.c || 'Programa'), ` ${d.t}`, el('small', {}, hm(d.h)))) : el('p', {}, 'Nada por enquanto.'))];
}
async function sai(tira) { if (!exemplo && tira && inscrito) await desligaPush(); vez++; try { ws?.close(); } catch {} ws = null; chave = cofre = E = null; exemplo = false; aberta = null; foto = {}; pag = 'contas'; guarda.poe('rota-chave', null); guarda.poe('rota-ult', null); history.replaceState(null, '', location.pathname); mostra(); }
function entrada() {
  const i = el('input', { id: 'cod', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'https://...' });
  return el('div', { class: 'boas' }, el('div', { class: 'bichos' }, ['bra', 'nev', 'esp', 'umb'].map((k) => el('img', { src: CRI[k], alt: '' }))), el('h2', {}, 'Suas contas no celular'), el('ol', {}, el('li', {}, 'No computador, abra a Rota do Farm.'), el('li', {}, 'Na aba VIP, clique em “Ligar”.'), el('li', {}, 'Aponte a câmera do celular para o código que aparece.')), el('button', { class: 'pri', on: () => { exemplo = true; E = EXEMPLO; desvio = 0; rede = 'vivo'; pag = 'contas'; mostra(); } }, 'Ver um exemplo'),
    el('form', { class: 'cola', id: 'cola' }, el('label', {}, 'Ou cole aqui o endereço copiado do programa', i), el('button', { type: 'submit' }, 'Conectar')));
}
function estado() {
  const S = $('sinal'); S.className = exemplo ? 'fora' : rede === 'vivo' && E ? 'vivo' : chave ? 'fora' : ''; if (!chave && !exemplo) { S.textContent = ''; return null; }
  const t = fora + Date.now() - foraEm; S.textContent = exemplo ? 'Exemplo' : rede === 'vivo' ? (E ? 'Ao vivo' : 'Buscando...') : rede === 'semPc' ? 'Computador fora' : rede === 'semNet' ? 'Sem conexão' : rede === 'abrindo' ? 'Conectando...' : 'Desconectado';
  return rede === 'semPc' ? el('p', { class: 'faixa mal' }, el('b', {}, 'O programa não está conectado. '), t > 9e4 ? `Última notícia há ${tempo(t)}. ` : '', 'O computador pode estar desligado, sem internet, ou com a Rota do Farm fechada. Abaixo está o que ela viu por último.') : rede === 'trocou' ? el('p', { class: 'faixa mal' }, el('b', {}, 'O código foi trocado no programa. '), 'Leia o novo na aba VIP.') : rede === 'semSala' ? el('p', { class: 'faixa mal' }, 'Ainda não achei o seu programa. Confira se o Celular está ligado nele.') : null;
}
let marca = '';
// O que chega sozinho não atrapalha quem está escrevendo.
const mostraJa = () => { const f = document.activeElement; if (E && f && /^(INPUT|SELECT)$/.test(f.tagName) && $('tela').contains(f)) return estado(); mostra(); };
function mostra() {
  if (!chave && !exemplo) { $('nav').hidden = $('eng').hidden = true; estado(); if (marca !== 'entrada') { marca = 'entrada'; $('tela').replaceChildren(entrada()); } return; }
  const al = estado(); $('nav').hidden = !E; $('eng').hidden = !E; $('eng').setAttribute('aria-pressed', String(pag === 'mais')); for (const b of $('nav').children) b.dataset.p === pag ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if (!E) { $('tela').replaceChildren(el('div', { class: 'boas' }, el('div', { class: 'bichos' }, el('img', { src: CRI.esp, alt: '' })), al || el('p', {}, 'Buscando suas contas...'), rede === 'trocou' || rede === 'semSala' ? el('button', { class: 'fraco', on: () => sai(false) }, 'Usar outro código') : null)); marca = ''; return; }
  const c = aberta && E.contas.find((x) => x.id === aberta), n = E.contas.filter((x) => x.st === 'farmando').length;
  const fora1 = E.contas.filter((x) => x.st !== 'farmando' && !x.lv).length, t = pag === 'contas' ? (c ? detalhe(c) : mosaico ? grade() : [evento(), visto ? null : desde(), el('p', { class: 'lin' }, el('b', {}, `${n} de ${E.contas.length} farmando`), el('span', { class: 'xh' }, `${curto(E.contas.reduce((a, x) => a + num(x.xh), 0))} de XP/h`)), fora1 && E.cmd ? el('button', { class: 'pri', disabled: rede !== 'vivo' || !!pedindo, on: () => manda('todas') }, pedindo === 'todas' ? 'Reabrindo...' : fora1 === 1 ? 'Reabrir a que parou' : `Reabrir as ${fora1} que pararam`) : null, E.contas.length && rede === 'vivo' ? el('button', { class: 'vivoT', on: verTodas }, el('i'), E.contas.length > 1 ? `Ver as ${E.contas.length} telas ao vivo` : 'Ver a tela ao vivo') : null, el('div', { id: 'lista' }, E.contas.map(cartao)), E.contas.length ? null : el('p', {}, 'Nenhuma conta no programa ainda.')]) : pag === 'painel' ? [evento(), hoje(), horas(E.contas.reduce((a, x) => a.map((v, i) => v + num(x.hr?.[i])), Array(24).fill(0)), 'XP de todas as contas'), comparo(), semana(), mes(), ...drops()] : PAG[pag] ? PAG[pag]() : avisos();
  // Só mexe na tela se algo mudou: a rolagem e o toque não engasgam.
  const novo = el('div', {}, [al, t]), m = pag + aberta + novo.innerHTML; if (m === marca) return; marca = m; const sx = document.querySelector('.fv')?.scrollLeft; $('tela').replaceChildren(...novo.childNodes); if (sx && $('tela').querySelector('.fv')) $('tela').querySelector('.fv').scrollLeft = sx;
}
document.addEventListener('submit', (e) => { e.preventDefault(); const k = leChave($('cod').value); if (!k) return recado('Esse endereço não parece certo. Copie ele inteiro do programa.'); entra(k); });
$('eng').addEventListener('click', () => { pag = pag === 'mais' ? 'contas' : 'mais'; aberta = null; mostra(); scrollTo(0, 0); });
$('nav').addEventListener('click', async (e) => { const p = e.target.closest('button')?.dataset.p; if (!p) return; pag = p; aberta = null; if (p === 'avisos') await vePush(); mostra(); scrollTo(0, 0); });
function entra(k) { vez++; chave = k; cofre = null; E = null; exemplo = false; rede = 'abrindo'; guarda.poe('rota-chave', k); if (IOS && !APP) history.replaceState(null, '', '#' + k); else history.replaceState(null, '', location.pathname); mostra(); conecta(); }
addEventListener('hashchange', () => { const k = leChave(location.hash); if (k && k !== chave) entra(k); });
setInterval(() => { if (!document.hidden && E) mostraJa(); }, 15000);
// Versão nova: procura ao abrir, ao voltar para a página e a cada 15 minutos. Achou, recarrega sozinha, sem interromper quem está digitando.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const S = navigator.serviceWorker, tinha = !!S.controller; let nova = false, reg = null; const ocupado = () => /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || ''), troca = () => { if (nova && !ocupado()) location.reload(); };
  S.addEventListener('controllerchange', () => { if (!tinha || nova) return; nova = true; troca(); }); document.addEventListener('focusout', () => setTimeout(troca, 400));
  S.register('sw.js').then((r) => { reg = r; r.update().catch(() => {}); }).catch(() => {}); const ve = () => { if (!document.hidden) { troca(); reg?.update().catch(() => {}); } }; document.addEventListener('visibilitychange', ve); setInterval(ve, 9e5);
}
{
  // O endereço da tela inicial do iPhone guarda o código antigo para sempre: ele só vale na primeira vez.
  const hs = leChave(location.hash), k = hs && !(APP && guarda.le('rota-ini') === hs && guarda.le('rota-chave')) ? hs : guarda.le('rota-chave'); if (hs) guarda.poe('rota-ini', hs);
  if (/^#exemplo(-vivo)?$/.test(location.hash)) { exemplo = true; E = EXEMPLO; rede = 'vivo'; mostra(); if (location.hash === '#exemplo-vivo') verTodas(); }
  else if (k) { const igual = k === guarda.le('rota-chave'), u = igual && guarda.le('rota-ult'); entra(k); if (u) try { const j = JSON.parse(u); if (!E) { E = j.E; desvio = j.q - j.E.h; mostra(); } } catch {} } else mostra();
}
