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
      if (typeof data === 'string') { const j = JSON.parse(data); if ('pc' in j) { tenta = 0; rede = j.pc ? 'vivo' : 'semPc'; fora = num(j.ha); foraEm = Date.now(); if (j.idade) idade = j.idade; mostra(); } return; }
      const o = await cofre.abre(data).catch(() => null); if (!o || v !== vez) return;
      if (o.contas) { desvio = Date.now() - o.h - (idade || 0); idade = 0; E = o; guarda.poe('rota-ult', JSON.stringify({ q: Date.now(), E })); mostra(); } else responde(o);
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

// ---------- telas ----------
const sobra = (t) => tempo(t - agora()), barra = (p) => el('div', { class: 'prog' }, el('i', { w: Math.max(0, Math.min(100, num(p))) + '%' }));
const itens = (c) => { const t = [], f = (v, um, varios, pouco) => { if (v == null) return; t.push(t.length ? ', ' : '', v === 0 ? el('span', { class: 'mau' }, 'sem ' + varios) : v < pouco ? el('span', { class: 'med' }, `${nf(v)} ${v === 1 ? um : varios}`) : `${nf(v)} ${varios}`); }; f(c.bo, 'bola', 'bolas', 300); f(c.po, 'poção', 'poções', 100); return t; };
function cartao(c) {
  return el('button', { class: 'conta ' + (c.st in ROT ? c.st : ''), on: () => { aberta = c.id; mostra(); scrollTo(0, 0); } },
    el('div', { class: 'lin' }, el('span', { class: 'nm' }, el('i'), c.n), c.xh ? el('span', { class: 'xh' }, `${curto(c.xh)}/h`) : null),
    c.st !== 'farmando' ? el('p', { class: c.st === 'carregando' ? 'soft' : 'med' }, ROT[c.st] || c.st, c.de ? `, há ${tempo(agora() - c.de)}` : '') : null,
    c.nv ? [el('div', { class: 'lin' }, el('p', { class: 'g' }, `Nível ${nf(c.nv)}`), el('span', { class: 'soft' }, c.px != null && c.st === 'farmando' ? `próximo em ${tempo(c.px * 36e5)}` : '')), barra(c.pc), el('div', { class: 'lin soft' }, el('span', {}, c.ca ? `Caçando ${c.ca}` : ''), el('span', {}, itens(c)))] : null, c.lv ? el('p', { class: 'soft' }, 'Você está jogando. O programa não reabre sozinho.') : null);
}
const evento = () => (E.ev && E.ev.fim > agora() ? el('div', { class: 'faixa' }, el('b', {}, `Evento +${E.ev.ev}% XP${E.ev.farm ? `, +${E.ev.farm}% farm` : ''}`), el('span', {}, `acaba em ${sobra(E.ev.fim)}`)) : null);
const soma = (k) => E.contas.reduce((a, c) => a + num(c.hj?.[k]), 0);
const caixa = (t, v) => el('div', {}, el('b', {}, v), el('span', {}, t));
const hoje = () => el('section', { class: 'jan' }, el('h2', {}, 'Hoje'), el('div', { class: 'hoje' }, caixa('XP', curto(soma('xp'))), caixa('Ouro', curto(soma('ouro'))), caixa('Níveis', nf(soma('niveis'))), caixa('Horas de farm', nf(soma('min') / 60, 1)), caixa('Drops raros', nf(soma('drops'))), caixa('Quedas', nf(soma('quedas')))));
function horas(l, t) { const mx = Math.max(1, ...l), h0 = new Date(agora()).getHours(); return l.some(Boolean) ? el('section', { class: 'jan' }, el('h2', {}, t), el('p', { class: 'soft' }, `Últimas 24 horas. Melhor hora: ${curto(mx)}.`), el('div', { class: 'bar', role: 'img', 'aria-label': `${t}, últimas 24 horas. Maior: ${curto(mx)}.` }, l.map((v, i) => el('i', { class: v ? (i === 23 ? 'ag' : '') : 'zero', al: Math.max(1, v / mx * 100) + '%' }))), el('div', { class: 'eixo' }, el('span', {}, `${(h0 + 1) % 24}h`), el('span', {}, `${(h0 + 13) % 24}h`), el('span', {}, 'agora'))) : null; }
function semana() { const mx = Math.max(1, ...E.dias.map((d) => d.xp)); return el('section', { class: 'jan' }, el('h2', {}, 'XP na semana'), el('div', { class: 'sem' }, E.dias.map((d) => el('div', {}, d.xp ? curto(d.xp) : '', el('i', { class: d.xp ? '' : 'zero', al: Math.max(3, d.xp / mx * 84) + 'px' }), new Date(d.d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''))))); }
function comparo() { const l = E.contas.filter((c) => c.hj?.xp).sort((a, b) => b.hj.xp - a.hj.xp), mx = Math.max(1, ...l.map((c) => c.hj.xp)); return l.length > 1 ? el('section', { class: 'jan comp' }, el('h2', {}, 'XP de cada conta hoje'), l.map((c) => el('div', {}, el('div', { class: 'lin' }, el('span', {}, c.n), el('b', {}, curto(c.hj.xp))), barra(c.hj.xp / mx * 100)))) : null; }
function detalhe(c) {
  const h = c.hj || {}, rep = /^ligada/i.test(c.rep || ''), d = (v) => (v != null && !rep ? `, dá para ${tempo(v * 36e5)}` : '');
  const L = [['Situação', ROT[c.st] || c.st], ['Caçando', c.ca], ['Pokémon em uso', c.pk], ['Próximo nível', c.px != null ? tempo(c.px * 36e5) : null], c.me ? [`Meta ${nf(c.me)}`, c.nv >= c.me ? 'batida' : c.mh != null ? tempo(c.mh * 36e5) : 'calculando'] : [], ['XP por hora', c.xh ? curto(c.xh) : null], ['XP hoje', h.xp ? curto(h.xp) : null], ['Níveis hoje', h.niveis || null], ['Ouro', c.ou != null ? `${curto(c.ou)}${h.ouro ? ` (${h.ouro > 0 ? '+' : ''}${curto(h.ouro)} hoje)` : ''}` : null], ['Bolas', c.bo != null ? nf(c.bo) + d(c.pb) : null], ['Poções', c.po != null ? nf(c.po) + d(c.pp) : null], ['Repor itens', c.rep ? (rep ? 'ligado' : c.rep) : null], ['Revives', c.rv != null ? nf(c.rv) : null], ['PvP', c.rk ? `${c.rk.liga}, ${nf(c.rk.pr)} PR` : null], ...Object.entries(c.pd || {}).map(([a, b]) => [a, nf(b)])];
  const f = foto[c.id], vivo = rede === 'vivo' || exemplo;
  return [el('div', { class: 'topo' }, el('button', { class: 'fraco', on: () => { aberta = null; mostra(); } }, 'Voltar'), el('h2', {}, c.n)),
    c.st !== 'farmando' ? el('p', { class: 'faixa mal' }, el('b', {}, ROT[c.st] || c.st), c.de ? ` há ${tempo(agora() - c.de)}.` : '.', c.st === 'pausada' ? ' Ela está aberta em outro lugar. Se for você jogando, está tudo certo.' : '') : null,
    f ? el('div', { class: 'fv' + (f.zoom ? ' zoom' : ''), on: () => { f.zoom = !f.zoom; mostra(); } }, el('img', { class: 'foto', src: f.u, alt: `Tela de ${c.n}` })) : null, f ? el('p', { class: 'soft' }, `Foto de ${new Date(f.h).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Toque nela para ampliar.`) : null,
    el('div', { class: 'bts' }, el('button', { class: 'pri tudo', disabled: !vivo || !!pedindo, on: () => pegaFoto(c) }, pedindo === 'foto' ? 'Buscando a tela...' : f ? 'Ver a tela de novo' : 'Ver a tela da conta'),
      E.cmd ? [el('button', { disabled: !vivo || !!pedindo, on: () => manda('reabrir', { c: c.id }, `Reabrindo ${c.n}.`) }, pedindo === 'reabrir' ? 'Reabrindo...' : 'Reabrir'), el('button', { disabled: !vivo || !!pedindo, on: () => manda('livre', { c: c.id, v: !c.lv }, c.lv ? 'O programa volta a cuidar dela.' : 'Bom jogo! Não vou reabrir sozinha.') }, c.lv ? 'Parei de jogar' : 'Vou jogar')] : null),
    c.mm && c.mm.g >= 0.05 ? el('p', { class: 'faixa' }, el('span', {}, `Renderia mais no ${c.mm.n}: `, el('span', { class: 'bem' }, `${curto(c.mm.x)} de XP por hora, ${nf(c.mm.g * 100)}% a mais`))) : null,
    el('section', { class: 'jan' }, c.nv ? [el('p', { class: 'g conta-nv' }, `Nível ${nf(c.nv)}`), barra(c.pc)] : null, el('dl', {}, L.filter((x) => x[1] != null && x[1] !== '').map(([a, b]) => [el('dt', {}, a), el('dd', {}, String(b))]))), horas(c.hr || [], 'XP hora a hora')];
}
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
let inscrito = false; async function vePush() { try { inscrito = temPush() && Notification.permission === 'granted' && !!(await (await navigator.serviceWorker.ready).pushManager.getSubscription()) && guarda.le('rota-push') === E?.vp; } catch { inscrito = false; } }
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
let instalar = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalar = e; if (pag === 'avisos') mostra(); });
function avisos() {
  return [APP ? null : el('section', { class: 'jan' }, el('h2', {}, 'Pôr na tela inicial'), instalar ? [el('p', {}, 'Abre como um aplicativo, sem passar por loja.'), el('button', { class: 'pri', on: async () => { instalar.prompt(); instalar = null; mostra(); } }, 'Instalar')] : IOS ? el('p', {}, 'No Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. No iPhone, os avisos só funcionam abrindo por lá.') : el('p', {}, 'No menu do navegador (os três pontinhos), toque em “Adicionar à tela inicial”.')),
    el('section', { class: 'jan' }, el('h2', {}, 'Avisos neste celular'), !temPush() ? el('p', {}, IOS && !APP ? 'Primeiro ponha a página na tela inicial e abra por lá.' : 'Este navegador não recebe avisos. Tente pelo Chrome.') : inscrito ? [el('p', {}, 'Ligados. Chegam mesmo com a página fechada: conta parada, drop raro, bolas e poções acabando. O que avisar você escolhe no programa, em Ajustes, Avisos.'), el('div', { class: 'bts' }, el('button', { on: () => manda('teste', {}, 'Mandei um aviso de teste.') }, 'Testar'), el('button', { class: 'fraco', on: desligaPush }, 'Desligar'))] : [el('p', {}, 'Conta parada, drop raro, bolas e poções acabando. Chegam mesmo com a página fechada.'), el('button', { class: 'pri', on: ligaPush }, 'Ligar os avisos')]),
    el('section', { class: 'jan' }, el('h2', {}, 'O que aconteceu'), E.hist?.length ? linhas(E.hist, (d) => el('li', {}, el('b', {}, d.c || 'Programa'), ` ${d.t}`, el('small', {}, hm(d.h)))) : el('p', {}, 'Nada por enquanto.')),
    el('section', { class: 'jan' }, el('h2', {}, 'Este celular'), el('p', { class: 'soft' }, `Programa na versão ${E.v}. Os dados viajam cifrados: só este celular e o seu computador conseguem ler.`), el('button', { class: 'fraco', on: () => sai(true) }, exemplo ? 'Sair do exemplo' : 'Desconectar este celular'))];
}
async function sai(tira) { if (!exemplo && tira && inscrito) await desligaPush(); vez++; try { ws?.close(); } catch {} ws = null; chave = cofre = E = null; exemplo = false; aberta = null; foto = {}; pag = 'contas'; guarda.poe('rota-chave', null); guarda.poe('rota-ult', null); history.replaceState(null, '', location.pathname); mostra(); }
function entrada() {
  const i = el('input', { id: 'cod', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'https://...' });
  return el('div', { class: 'boas' }, el('div', { class: 'bichos' }, ['bra', 'nev', 'esp', 'umb'].map((k) => el('img', { src: CRI[k], alt: '' }))), el('h2', {}, 'Suas contas no celular'), el('ol', {}, el('li', {}, 'No computador, abra a Rota do Farm.'), el('li', {}, 'Vá em Ajustes, Celular, e toque em “Ligar”.'), el('li', {}, 'Aponte a câmera do celular para o código que aparece.')), el('button', { class: 'pri', on: () => { exemplo = true; E = EXEMPLO; desvio = 0; rede = 'vivo'; pag = 'contas'; mostra(); } }, 'Ver um exemplo'),
    el('form', { class: 'cola', id: 'cola' }, el('label', {}, 'Ou cole aqui o endereço copiado do programa', i), el('button', { type: 'submit' }, 'Conectar')));
}
function estado() {
  const S = $('sinal'); S.className = exemplo ? 'fora' : rede === 'vivo' && E ? 'vivo' : chave ? 'fora' : ''; if (!chave && !exemplo) { S.textContent = ''; return null; }
  const t = fora + Date.now() - foraEm; S.textContent = exemplo ? 'Exemplo' : rede === 'vivo' ? (E ? 'Ao vivo' : 'Buscando...') : rede === 'semPc' ? 'Computador fora' : rede === 'semNet' ? 'Sem conexão' : rede === 'abrindo' ? 'Conectando...' : 'Desconectado';
  return rede === 'semPc' ? el('p', { class: 'faixa mal' }, el('b', {}, 'O programa não está conectado. '), t > 9e4 ? `Última notícia há ${tempo(t)}. ` : '', 'O computador pode estar desligado, sem internet, ou com a Rota do Farm fechada. Abaixo está o que ela viu por último.') : rede === 'trocou' ? el('p', { class: 'faixa mal' }, el('b', {}, 'O código foi trocado no programa. '), 'Leia o novo em Ajustes, Celular.') : rede === 'semSala' ? el('p', { class: 'faixa mal' }, 'Ainda não achei o seu programa. Confira se o Celular está ligado nele.') : null;
}
let marca = '';
function mostra() {
  if (!chave && !exemplo) { $('nav').hidden = true; estado(); if (marca !== 'entrada') { marca = 'entrada'; $('tela').replaceChildren(entrada()); } return; }
  const al = estado(); $('nav').hidden = !E; for (const b of $('nav').children) b.dataset.p === pag ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if (!E) { $('tela').replaceChildren(el('div', { class: 'boas' }, el('div', { class: 'bichos' }, el('img', { src: CRI.esp, alt: '' })), al || el('p', {}, 'Buscando suas contas...'), rede === 'trocou' || rede === 'semSala' ? el('button', { class: 'fraco', on: () => sai(false) }, 'Usar outro código') : null)); marca = ''; return; }
  const c = aberta && E.contas.find((x) => x.id === aberta), n = E.contas.filter((x) => x.st === 'farmando').length;
  const t = pag === 'contas' ? (c ? detalhe(c) : [evento(), el('p', { class: 'lin' }, el('b', {}, `${n} de ${E.contas.length} farmando`), el('span', { class: 'xh' }, `${curto(E.contas.reduce((a, x) => a + num(x.xh), 0))} de XP/h`)), el('div', { id: 'lista' }, E.contas.map(cartao)), E.contas.length ? null : el('p', {}, 'Nenhuma conta no programa ainda.')]) : pag === 'painel' ? [evento(), hoje(), horas(E.contas.reduce((a, x) => a.map((v, i) => v + num(x.hr?.[i])), Array(24).fill(0)), 'XP de todas as contas'), comparo(), semana()] : pag === 'drops' ? drops() : avisos();
  // Só mexe na tela se algo mudou: a rolagem e o toque não engasgam.
  const novo = el('div', {}, [al, t]), m = pag + aberta + novo.innerHTML; if (m === marca) return; marca = m; const sx = document.querySelector('.fv')?.scrollLeft; $('tela').replaceChildren(...novo.childNodes); if (sx && $('tela').querySelector('.fv')) $('tela').querySelector('.fv').scrollLeft = sx;
}
document.addEventListener('submit', (e) => { e.preventDefault(); const k = leChave($('cod').value); if (!k) return recado('Esse endereço não parece certo. Copie ele inteiro do programa.'); entra(k); });
$('nav').addEventListener('click', async (e) => { const p = e.target.closest('button')?.dataset.p; if (!p) return; pag = p; aberta = null; if (p === 'avisos') await vePush(); mostra(); scrollTo(0, 0); });
function entra(k) { vez++; chave = k; cofre = null; E = null; exemplo = false; rede = 'abrindo'; guarda.poe('rota-chave', k); if (IOS && !APP) history.replaceState(null, '', '#' + k); else history.replaceState(null, '', location.pathname); mostra(); conecta(); }
addEventListener('hashchange', () => { const k = leChave(location.hash); if (k && k !== chave) entra(k); });
setInterval(() => { if (!document.hidden && E) mostra(); }, 15000);
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
{
  // O endereço da tela inicial do iPhone guarda o código antigo para sempre: ele só vale na primeira vez.
  const hs = leChave(location.hash), k = hs && !(APP && guarda.le('rota-ini') === hs && guarda.le('rota-chave')) ? hs : guarda.le('rota-chave'); if (hs) guarda.poe('rota-ini', hs);
  if (location.hash === '#exemplo') { exemplo = true; E = EXEMPLO; rede = 'vivo'; mostra(); }
  else if (k) { const igual = k === guarda.le('rota-chave'), u = igual && guarda.le('rota-ult'); entra(k); if (u) try { const j = JSON.parse(u); if (!E) { E = j.E; desvio = j.q - j.E.h; mostra(); } } catch {} } else mostra();
}
