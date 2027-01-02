// Caixa do VIP: cria o Pix ou a página de cartão do Mercado Pago, confere se foi pago e assina a licença. Um lugar só, para nada ser contado duas vezes.
// O token do Mercado Pago fica no cofre da Cloudflare (MP_TOKEN). Sem ele as vendas ficam fechadas.
import { DurableObject } from 'cloudflare:workers';
import { socios, registra, limpaCriador } from './socios.js';
export const PRECO = 7.99, DIAS = 30;
const SITE = 'https://nicholasggof-rgb.github.io/rota-do-farm/', DIA = 864e5, b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), txt = new TextEncoder();
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }), erro = (t, s = 400) => json({ erro: t }, s);
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', sorteia = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => LETRAS[x % 32]).join('');
const limpaCodigo = (t) => { const m = /^(?:ROTA)?([A-HJ-NP-Z2-9]{12})$/.exec(String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '')); return m ? `ROTA-${m[1].match(/.{4}/g).join('-')}` : null; };

export class Caixa extends DurableObject {
  // Código de quem indicou. Vazio vale; escrito errado, avisa.
  async criador(t) { if (!String(t || '').trim()) return null; const c = limpaCriador(t), s = c && (await this.ctx.storage.get('soc:' + c)); return s?.on ? c : false; }
  aberto() { return !!this.env.MP_TOKEN; }
  async chave() {
    if (this.par) return this.par; const g = this.ctx.storage; let k = await g.get('chave');
    if (!k) { const p = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']); k = { pri: await crypto.subtle.exportKey('jwk', p.privateKey), pub: (await crypto.subtle.exportKey('jwk', p.publicKey)).x }; await g.put('chave', k); }
    return (this.par = { pub: k.pub, pri: await crypto.subtle.importKey('jwk', k.pri, { name: 'Ed25519' }, false, ['sign']) });
  }
  async assina(o) { const c = b64(txt.encode(JSON.stringify({ ...o, em: Date.now() }))), { pri } = await this.chave(); return `${c}.${b64(await crypto.subtle.sign('Ed25519', pri, txt.encode(c)))}`; }
  // Freio simples por endereço e por computador, guardado só na memória.
  freio(k, max) { const q = Math.floor(Date.now() / 36e5); if (this.fq !== q) { this.fq = q; this.fm = new Map(); } const n = (this.fm.get(k) || 0) + 1; this.fm.set(k, n); return n > max; }
  async mp(caminho, op = {}) {
    const r = await fetch((this.env.MP_URL || 'https://api.mercadopago.com') + caminho, { ...op, headers: { Authorization: `Bearer ${this.env.MP_TOKEN}`, 'content-type': 'application/json', accept: 'application/json', ...op.headers } }), j = await r.json().catch(() => null);
    if (!r.ok || !j) { console.log('mercado pago', r.status); throw new Error('mp'); } return j;
  }
  async fetch(req) {
    const u = new URL(req.url), q = u.pathname.slice(5), g = this.ctx.storage, ip = req.headers.get('CF-Connecting-IP') || '-';
    if (q === 'plano') { const r = json({ aberto: this.aberto(), preco: PRECO, dias: DIAS, teste: 0 }); r.headers.set('access-control-allow-origin', '*'); return r; }
    if (q === 'chave') return json({ x: (await this.chave()).pub });
    if (q === 'socio' || q === 'dono') return socios(this, q, req, ip, sorteia);
    if (req.method !== 'POST' || Number(req.headers.get('content-length') || 0) > 2000) return erro('Pedido inválido.'); const d = await req.json().catch(() => null);
    if (!d || !/^[0-9a-f]{32}$/.test(d.m || '')) return erro('Pedido inválido.'); if (this.freio('i' + ip, 400) || this.freio('m' + d.m, 400)) return erro('Muitos pedidos. Tente de novo daqui a pouco.', 429);
    try {
      if (q === 'teste') return erro('O VIP não tem teste grátis. Assine na aba VIP.');
      if (q === 'pix') {
        if (!this.aberto()) return erro('As vendas ainda não abriram.'); const email = String(d.email || '').trim().toLowerCase(); if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(email)) return erro('Confira o e-mail.'); if (this.freio('p' + d.m, 12) || this.freio('q' + ip, 20)) return erro('Muitos códigos Pix gerados. Use o último ou espere um pouco.', 429);
        const codigo = d.codigo ? limpaCodigo(d.codigo) : null; if (d.codigo && !(codigo && (await g.get('lic:' + codigo)))) return erro('Não achei esse código de VIP.'); const cri = codigo ? null : await this.criador(d.criador); if (cri === false) return erro('Não achei esse código de criador. Confira ou deixe em branco.');
        const ref = crypto.randomUUID(), p = await this.mp('/v1/payments', { method: 'POST', headers: { 'X-Idempotency-Key': ref }, body: JSON.stringify({ transaction_amount: PRECO, description: `Rota do Farm VIP, ${DIAS} dias`, payment_method_id: 'pix', external_reference: ref, payer: { email }, date_of_expiration: new Date(Date.now() + 36e5).toISOString().replace('Z', '+00:00') }) }), t = p.point_of_interaction?.transaction_data;
        if (!p.id || !t?.qr_code) throw new Error('mp'); await g.put('pg:' + ref, { mp: String(p.id), m: d.m, email, codigo, cri, h: Date.now(), st: 'esperando' }); return json({ id: ref, copia: t.qr_code, ate: Date.now() + 36e5, preco: PRECO });
      }
      if (q === 'cartao') { // o cartão é digitado na página do Mercado Pago, nunca aqui nem no programa
        if (!this.aberto()) return erro('As vendas ainda não abriram.'); if (this.freio('p' + d.m, 12) || this.freio('q' + ip, 20)) return erro('Muitos pagamentos abertos. Espere um pouco.', 429);
        const codigo = d.codigo ? limpaCodigo(d.codigo) : null; if (d.codigo && !(codigo && (await g.get('lic:' + codigo)))) return erro('Não achei esse código de VIP.'); const cri = codigo ? null : await this.criador(d.criador); if (cri === false) return erro('Não achei esse código de criador. Confira ou deixe em branco.');
        const ref = crypto.randomUUID(), fim = Date.now() + 36e5, volta = SITE + 'pago.html', p = await this.mp('/checkout/preferences', { method: 'POST', headers: { 'X-Idempotency-Key': ref }, body: JSON.stringify({ items: [{ id: 'vip30', title: `Rota do Farm VIP, ${DIAS} dias`, quantity: 1, unit_price: PRECO, currency_id: 'BRL' }], external_reference: ref, statement_descriptor: 'ROTADOFARM', payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }, { id: 'bank_transfer' }], installments: 1 }, back_urls: { success: volta, pending: volta, failure: volta }, auto_return: 'approved', expires: true, expiration_date_to: new Date(fim).toISOString().replace('Z', '+00:00') }) });
        if (!/^https:\/\/www\.mercadopago\.com(\.br)?\//.test(p.init_point || '')) throw new Error('mp'); await g.put('pg:' + ref, { mp: null, tipo: 'cartao', m: d.m, codigo, cri, h: Date.now(), st: 'esperando' }); return json({ id: ref, link: p.init_point, ate: fim, preco: PRECO });
      }
      if (q === 'estado') {
        const k = 'pg:' + String(d.id).slice(0, 40), pg = await g.get(k); if (!pg || pg.m !== d.m) return erro('Não achei esse pagamento.', 404);
        if (pg.st !== 'pago') {
          // No cartão a pessoa pode tentar mais de uma vez: vale a tentativa aprovada, senão a mais nova.
          let p; if (pg.tipo === 'cartao') { const r = await this.mp(`/v1/payments/search?sort=date_created&criteria=desc&external_reference=${d.id}`), l = (Array.isArray(r) ? r[0]?.results : r.results) || []; p = l.find((x) => x.status === 'approved') || l[0]; if (!p) return json({ st: 'esperando' }); if (p.status !== 'approved') return json({ st: ['in_process', 'pending', 'authorized'].includes(p.status) ? 'analise' : 'recusado' }); pg.mp = String(p.id); } else p = await this.mp('/v1/payments/' + pg.mp);
          if (p.status !== 'approved') return json({ st: ['cancelled', 'rejected', 'expired'].includes(p.status) ? 'vencido' : 'esperando' }); if (p.external_reference !== d.id || !(Number(p.transaction_amount) >= PRECO - 0.001) || (p.currency_id && p.currency_id !== 'BRL')) return erro('O pagamento não confere.'); await this.credita(k, pg); }
        const c = (await g.get(k)).codigo; return json({ st: 'pago', ...(await this.entra(c, d.m)) });
      }
      if (q === 'entra' || q === 'renova') {
        const c = limpaCodigo(d.codigo); if (!c || (q === 'entra' && this.freio('e' + ip, 20))) return erro('Não achei esse código.', 404); const l = await g.get('lic:' + c); if (!l) return erro('Não achei esse código.', 404);
        // Dinheiro devolvido encerra a licença: confere o último pagamento uma vez por dia.
        if (q === 'renova' && l.ate > Date.now() && l.ult && this.aberto() && Date.now() - (l.viu || 0) > DIA * 0.9) { const p = await this.mp('/v1/payments/' + l.ult.mp).catch(() => null); l.viu = Date.now(); const ven = l.ult.ven; if (p && ['refunded', 'charged_back', 'cancelled'].includes(p.status)) { l.ate = Math.max(Date.now(), l.ate - DIAS * DIA); l.ult = null; if (l.ate - Date.now() < 1000) l.ate = Date.now(); if (ven) { const x = await g.get(ven); if (x?.st === 'nova') await g.put(ven, { ...x, st: 'devolvida' }); } } await g.put('lic:' + c, l); }
        const r = await this.entra(c, d.m, q === 'entra'); return r.erro ? erro(r.erro, 403) : json(r);
      }
    } catch (e) { return erro(e.message === 'mp' ? 'O Mercado Pago não respondeu. Tente de novo em um minuto.' : 'Algo deu errado aqui. Tente de novo.', 502); }
    return erro('Nada aqui.', 404);
  }
  // Outras partes do servidor perguntam aqui se a licença é verdadeira, está no prazo e ainda é deste computador.
  async confere(token) {
    try { const [c, s] = String(token).split('.'), de = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0)), { pub } = await this.chave(), k = await crypto.subtle.importKey('jwk', { kty: 'OKP', crv: 'Ed25519', x: pub }, { name: 'Ed25519' }, false, ['verify']); if (!(await crypto.subtle.verify('Ed25519', k, de(s), txt.encode(c)))) return null; const o = JSON.parse(new TextDecoder().decode(de(c))), l = o.c && (await this.ctx.storage.get('lic:' + o.c)); return l && l.ate > Date.now() && l.maq.includes(o.m) ? { m: o.m } : null; } catch { return null; }
  }
  // Soma 30 dias uma única vez por pagamento. Renovar antes de acabar não perde os dias que restam.
  async credita(k, pg) {
    const g = this.ctx.storage; await g.transaction(async (t) => { const p = { ...(await t.get(k)), mp: pg.mp }; if (p.st === 'pago') return; const c = p.codigo || `ROTA-${sorteia(4)}-${sorteia(4)}-${sorteia(4)}`, l = (await t.get('lic:' + c)) || { ate: 0, maq: [], trocas: [], email: p.email, desde: Date.now() }; l.ate = Math.max(Date.now(), l.ate) + DIAS * DIA; const ven = await registra(t, l, p.cri, k.slice(3), PRECO); if (ven) await t.put(ven, { ...(await t.get(ven)), mp: p.mp }); l.ult = { mp: p.mp, h: Date.now(), ven }; await t.put('lic:' + c, l); await t.put(k, { ...p, st: 'pago', codigo: c, pagoEm: Date.now() }); });
  }
  // Vale em um computador por vez. Usar o código em outro desliga o anterior, até 2 trocas a cada 30 dias.
  async entra(c, m, novo = true) {
    const g = this.ctx.storage, l = await g.get('lic:' + c);
    if (!l.maq.includes(m)) { if (!novo) return { erro: 'Esse código está em uso em outro computador.' }; if (l.maq.length) { l.trocas = (l.trocas || []).filter((h) => h > Date.now() - 30 * DIA); if (l.trocas.length >= 2) return { erro: 'Esse código já trocou de computador 2 vezes nos últimos 30 dias. Cada VIP vale em um computador.' }; l.trocas.push(Date.now()); l.maq = []; } l.maq.push(m); await g.put('lic:' + c, l); }
    return { codigo: c, ate: l.ate, token: await this.assina({ k: 'vip', c, m, ate: l.ate }) };
  }
}
