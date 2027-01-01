// Mercado: guarda, por hora, o resumo das vendas que os assinantes exportaram do jogo. Não há nick, conta nem computador aqui.
import { DurableObject } from 'cloudflare:workers';
const HORA = 36e5, GUARDA = 31 * 24, json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }), erro = (t, s = 400) => json({ erro: t }, s);
export class Feira extends DurableObject {
  freio(k, max) { const q = Math.floor(Date.now() / HORA); if (this.fq !== q) { this.fq = q; this.fm = new Map(); } const n = (this.fm.get(k) || 0) + 1; this.fm.set(k, n); return n > max; }
  // O índice diz quantas vendas cada hora tem e em que versão está: o programa só baixa o que mudou.
  async indice() { return (this.ix ||= (await this.ctx.storage.get('ix')) || {}); }
  // Responde com o dólar já guardado e busca o novo por trás, para ninguém esperar.
  async cambio() { const c = await this.ctx.storage.get('usd'); if (!c || Date.now() - c.h > 12 * HORA) this.ctx.waitUntil(this.dolar()); return c?.v || null; }
  // Dólar do dia pelo Banco Central, buscado no máximo duas vezes por dia.
  async dolar() {
    const g = this.ctx.storage, c = (await g.get('usd')) || { h: 0, v: null }; if (Date.now() - c.h < 12 * HORA) return c.v; const f = (d) => `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}-${d.getUTCFullYear()}`;
    try { const r = await fetch(`https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@i,dataFinalCotacao=@f)?@i='${f(new Date(Date.now() - 10 * 24 * HORA))}'&@f='${f(new Date())}'&$top=1&$orderby=dataHoraCotacao%20desc&$format=json&$select=cotacaoVenda`, { signal: AbortSignal.timeout(6000) }), v = Number((await r.json())?.value?.[0]?.cotacaoVenda); if (v > 1 && v < 30) c.v = v; } catch {} c.h = Date.now(); await g.put('usd', c); return c.v;
  }
  // A licença já foi conferida por quem chama. quem = número do computador, só para o freio, e não é guardado.
  async fetch(req) {
    const q = new URL(req.url).pathname.split('/').pop(), quem = req.headers.get('x-quem'), g = this.ctx.storage, d = await req.json().catch(() => null), agora = Math.floor(Date.now() / HORA); if (!d) return erro('Pedido inválido.');
    const ix = await this.indice();
    if (q === 'manda') {
      if (this.freio('m' + quem, 8)) return erro('Muitos envios. Tente daqui a pouco.', 429); const hs = Array.isArray(d.hs) ? d.hs.slice(0, 200) : []; let novas = 0;
      for (const x of hs) { const h = Number(x?.h), n = Number(x?.n); if (!Number.isInteger(h) || h > agora + 1 || h < agora - GUARDA || !(n > 0 && n <= 6000) || typeof x.z !== 'string' || x.z.length > 90000 || !/^[A-Za-z0-9+/=]+$/.test(x.z)) continue; if (ix[h] && ix[h][0] >= n) continue; await g.put('h:' + h, x.z); ix[h] = [n, Date.now()]; novas++; }
      for (const h of Object.keys(ix)) if (+h < agora - GUARDA) { delete ix[h]; await g.delete('h:' + h); } if (novas) await g.put('ix', ix); return json({ novas });
    }
    if (q === 'le') { // tem: { hora: versão }. Devolve até 24 horas por vez, das mais novas para as mais velhas.
      if (this.freio('l' + quem, 90)) return erro('Muitos pedidos. Tente daqui a pouco.', 429); const tem = d.tem && typeof d.tem === 'object' ? d.tem : {}, desde = Math.max(agora - GUARDA, Number(d.desde) || agora - 7 * 24), falta = Object.keys(ix).map(Number).filter((h) => h >= desde && !(tem[h] >= ix[h][1])).sort((a, b) => b - a), l = [];
      for (const h of falta.slice(0, 24)) { const z = await g.get('h:' + h); if (z) l.push({ h, n: ix[h][0], v: ix[h][1], z }); } return json({ l, mais: Math.max(0, falta.length - 24), usd: await this.cambio() });
    }
    return erro('Nada aqui.', 404);
  }
}
