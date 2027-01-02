// Parceiros: quem divulga recebe uma parte de cada assinatura que vier pelo código dele.
// O pagamento ao parceiro é feito à mão, por Pix. Aqui só se conta o que foi vendido e o que já foi acertado.
const DONO = 'caace893dc7f19946fec109672b9cf2d153181b34e53c56171678a7693b83ca5'; // resumo da chave do dono; a chave em si nunca fica no código
const DIA = 864e5; let ESPERA = 7 * DIA; // a comissão libera depois do prazo de desistência
const SITE = 'https://nicholasggof-rgb.github.io';
export const limpaCriador = (t) => { const c = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length >= 3 && c.length <= 16 ? c : null; };
const resumo = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const resp = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': SITE, vary: 'origin' } }), erro = (t, s = 400) => resp({ erro: t }, s);
const madura = (x) => Date.now() - x.h >= ESPERA;

// Chamado dentro da mesma transação que liga o VIP: a venda entra uma vez só.
export async function registra(t, licAtual, criador, ref, valor) {
  const c = licAtual.soc?.c || criador; if (!c) return null; const s = await t.get('soc:' + c); if (!s || !s.on) return null;
  if (!licAtual.soc) { if (licAtual.ult || licAtual.casa) return null; licAtual.soc = { c, ate: Date.now() + s.meses * 30.5 * DIA }; } else if (licAtual.soc.ate < Date.now()) return null;
  const k = `ven:${c}:${String(Date.now()).padStart(14, '0')}:${ref}`; await t.put(k, { h: Date.now(), v: Math.round(valor * 100), com: Math.round(valor * s.pct), st: 'nova', nova: !licAtual.ult, mp: null }); return k;
}
async function vendas(g, c) { return [...(await g.list({ prefix: `ven:${c}:` }))].map(([k, x]) => ({ k, ...x })); }
const soma = (l) => l.reduce((a, x) => a + x.com, 0);
function conta(l) { const ok = l.filter((x) => x.st !== 'devolvida'), novas = ok.filter((x) => x.st === 'nova'); return { vendas: ok.length, novas: ok.filter((x) => x.nova).length, ganho: soma(ok), livre: soma(novas.filter(madura)), espera: soma(novas.filter((x) => !madura(x))), pago: soma(ok.filter((x) => x.st === 'paga')), devolvidas: l.length - ok.length }; }
const ficha = (s, l) => ({ nome: s.nome, cod: s.cod, pct: s.pct, meses: s.meses, on: s.on, desde: s.desde, vip: s.vip, ...conta(l), ultimas: l.slice(-30).reverse().map((x) => ({ h: x.h, com: x.com, st: x.st === 'nova' ? (madura(x) ? 'livre' : 'espera') : x.st, nova: x.nova })), acertos: (s.acertos || []).slice(-12).reverse() });

export async function socios(caixa, q, req, ip, sorteia) {
  if (caixa.env.ESPERA) ESPERA = Number(caixa.env.ESPERA); // só nos testes
  if (req.method !== 'POST' || Number(req.headers.get('content-length') || 0) > 2000) return erro('Pedido inválido.'); if (caixa.freio('s' + ip, 300)) return erro('Muitos pedidos. Tente de novo daqui a pouco.', 429);
  const d = await req.json().catch(() => null), g = caixa.ctx.storage; if (!d || typeof d.k !== 'string' || d.k.length > 80) return erro('Pedido inválido.');
  if (q === 'socio') { const c = await g.get('chs:' + d.k), s = c && (await g.get('soc:' + c)); if (!s) { caixa.freio('s' + ip, 300); return erro('Esse link de parceiro não vale mais. Peça outro.', 404); } return resp({ socio: ficha(s, await vendas(g, c)) }); }
  if ((await resumo(d.k)) !== (caixa.env.DONO_TESTE || DONO)) return erro('Chave errada.', 403);
  const um = async (c) => { const s = await g.get('soc:' + c); return s ? { ...ficha(s, await vendas(g, c)), chave: s.chave } : null; };
  if (d.a === 'novo') {
    const cod = limpaCriador(d.cod), nome = String(d.nome || '').trim().slice(0, 40), pct = Math.round(Number(d.pct)), meses = Math.round(Number(d.meses)); if (!cod) return erro('O código precisa ter de 3 a 16 letras ou números.'); if (!nome) return erro('Escreva o nome do parceiro.'); if (!(pct >= 1 && pct <= 90)) return erro('A parte dele vai de 1 a 90%.'); if (!(meses >= 1 && meses <= 60)) return erro('Escolha de 1 a 60 meses.');
    if (await g.get('soc:' + cod)) return erro('Já existe um parceiro com esse código.'); const chave = 'socio-' + sorteia(20), vip = `ROTA-${sorteia(4)}-${sorteia(4)}-${sorteia(4)}`;
    await g.transaction(async (t) => { await t.put('soc:' + cod, { nome, cod, pct, meses, chave, vip, on: true, desde: Date.now(), acertos: [] }); await t.put('chs:' + chave, cod); await t.put('lic:' + vip, { ate: Date.now() + 365 * DIA, maq: [], trocas: [], email: null, desde: Date.now(), casa: cod }); });
  } else if (d.a === 'muda') {
    const c = limpaCriador(d.cod), s = c && (await g.get('soc:' + c)); if (!s) return erro('Não achei esse parceiro.', 404);
    if (typeof d.on === 'boolean' && d.on !== s.on) { s.on = d.on; const l = await g.get('lic:' + s.vip); if (l) { l.ate = d.on ? Date.now() + 365 * DIA : Date.now(); await g.put('lic:' + s.vip, l); } }
    if (d.pct !== undefined) { const p = Math.round(Number(d.pct)); if (!(p >= 1 && p <= 90)) return erro('A parte dele vai de 1 a 90%.'); s.pct = p; } await g.put('soc:' + c, s); // vendas antigas ficam com a parte combinada na época
  } else if (d.a === 'pago') {
    // Só entra no acerto o que o dono viu na tela: o valor precisa bater com o que ele acabou de pagar.
    const c = limpaCriador(d.cod), s = c && (await g.get('soc:' + c)); if (!s) return erro('Não achei esse parceiro.', 404);
    const r = await g.transaction(async (t) => { const l = [...(await t.list({ prefix: `ven:${c}:` }))].filter(([, x]) => x.st === 'nova' && madura(x)), v = soma(l.map(([, x]) => x)); if (!v || v !== Number(d.valor)) return false; for (const [k, x] of l) await t.put(k, { ...x, st: 'paga', pagaEm: Date.now() }); const z = await t.get('soc:' + c); z.acertos = [...(z.acertos || []), { h: Date.now(), v }]; await t.put('soc:' + c, z); return true; }); if (!r) return erro('O valor mudou. Atualize a página e confira de novo.');
  } else if (d.a !== 'lista') return erro('Pedido inválido.');
  // Antes de mostrar o que há para pagar, confere se algum comprador recebeu o dinheiro de volta.
  const cods = [...(await g.list({ prefix: 'soc:' })).keys()].map((k) => k.slice(4)); let n = 0, falhou = false;
  if (caixa.aberto()) for (const c of cods) for (const x of await vendas(g, c)) { if (x.st !== 'nova' || !madura(x) || Date.now() - (x.viu || 0) < DIA / 2 || !x.mp) continue; if (n++ >= 35) { falhou = true; break; } const p = await caixa.mp('/v1/payments/' + x.mp).catch(() => null); if (!p) { falhou = true; continue; } const { k, ...y } = x; await g.put(k, { ...y, viu: Date.now(), st: ['refunded', 'charged_back', 'cancelled'].includes(p.status) ? 'devolvida' : 'nova' }); }
  return resp({ dono: (await Promise.all(cods.map(um))).sort((a, b) => b.desde - a.desde), falta: falhou });
}
