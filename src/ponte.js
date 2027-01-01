// Ponte do Rota do Farm: liga o programa no computador ao celular da mesma pessoa.
// Ela só repassa mensagens já cifradas. A chave nunca passa por aqui, então nada pode ser lido.
import { DurableObject } from 'cloudflare:workers';
export { Caixa } from './caixa.js';
export { Feira } from './feira.js';
const SITES = ['https://nicholasggof-rgb.github.io'];
const MAX_PC = 700000, MAX_CEL = 4096, CELS = 6, GUARDA = 60 * 864e5;
// Serviços de avisos dos navegadores. A ponte só fala com eles, e só para entregar o recado de emergência.
const AVISOS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)$/, SUMIU = 5 * 60000, RONDA = 10 * 60000;
const avisoOk = (a, teste) => { try { const u = new URL(a.fim); return ((u.protocol === 'https:' && !u.port && AVISOS.test(u.hostname)) || (teste && u.origin === teste)) && typeof a.auto === 'string' && a.auto.length < 900 && typeof a.b === 'string' && a.b.length < 6000; } catch { return false; } };
const resumo = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const igual = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
// O navegador não deixa ler o motivo de uma recusa comum. Por isso a recusa abre, avisa e fecha.
const recusa = (codigo, motivo) => { const [a, b] = Object.values(new WebSocketPair()); b.accept(); b.close(codigo, motivo); return new Response(null, { status: 101, webSocket: a, headers: { 'Sec-WebSocket-Protocol': 'rota' } }); };

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = /^\/s\/([0-9a-f]{32})$/.exec(u.pathname);
    if (u.pathname === '/') return new Response('Ponte do Rota do Farm: funcionando.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (/^\/vip\/[a-z]{3,8}$/.test(u.pathname)) return env.CAIXA.get(env.CAIXA.idFromName('caixa')).fetch(req);
    if (/^\/feira\/(manda|le)$/.test(u.pathname)) { // Mercado: só com VIP pago e no prazo
      if (req.method !== 'POST' || Number(req.headers.get('content-length') || 0) > 1800000) return new Response('{"erro":"Pedido inválido."}', { status: 400, headers: { 'content-type': 'application/json' } });
      const t = await req.text(); let o = null; try { o = JSON.parse(t); } catch {} const q = o && (await env.CAIXA.get(env.CAIXA.idFromName('caixa')).confere(o.token)); if (!q) return new Response('{"erro":"O Mercado é uma ferramenta do VIP.","vip":false}', { status: 403, headers: { 'content-type': 'application/json' } });
      return env.FEIRA.get(env.FEIRA.idFromName('feira')).fetch(new Request(req.url, { method: 'POST', headers: { 'x-quem': q.m, 'content-type': 'application/json' }, body: t }));
    }
    if (!m || req.headers.get('Upgrade') !== 'websocket') return new Response('Nada aqui.', { status: 404 });
    const p = (req.headers.get('Sec-WebSocket-Protocol') || '').split(',').map((x) => x.trim());
    if (p[0] !== 'rota' || !/^(pc\.[\w-]{43}\.[\w-]{43}|cel\.[\w-]{43})$/.test(p[1] || '')) return new Response('Pedido inválido.', { status: 400 });
    const origem = req.headers.get('Origin');
    if (p[1].startsWith('cel.') && !SITES.includes(origem) && origem !== env.SITE_TESTE) return new Response('Origem não permitida.', { status: 403 });
    return env.SALA.get(env.SALA.idFromName(m[1])).fetch(req);
  },
};

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.conta = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'o'));
  }
  async fetch(req) {
    const [tipo, a, b] = req.headers.get('Sec-WebSocket-Protocol').split(',')[1].trim().split('.'), g = this.ctx.storage, dono = await g.get('dono');
    if (tipo === 'pc') {
      const w = await resumo(a), l = await resumo(b);
      if (dono && !igual(dono.w, w)) return recusa(4403, 'outro programa');
      if (!dono) await g.put('dono', { w, l });
      for (const x of this.ctx.getWebSockets('pc')) x.close(4001, 'nova conexão');
    } else {
      if (!dono) return recusa(4404, 'sem programa');
      if (!igual(dono.l, await resumo(a))) return recusa(4403, 'código trocado');
      const l = this.ctx.getWebSockets('cel'); if (l.length >= CELS) l[0].close(4008, 'muitos celulares');
    }
    const [fora, dentro] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(dentro, [tipo]);
    if (tipo === 'pc') {
      const sumiu = await g.get('sumiu'); if (sumiu) { await g.delete('sumiu'); dentro.send(JSON.stringify({ sumiu })); }
      await g.setAlarm(Date.now() + ((await g.get('recado')) ? RONDA : GUARDA)); this.diz('cel', { pc: true });
    } else {
      const r = await g.get('retrato'), pc = this.tem('pc');
      dentro.send(JSON.stringify({ pc, ha: pc ? 0 : Date.now() - ((await g.get('visto')) || r?.h || Date.now()), idade: r ? Date.now() - r.h : 0 }));
      if (r) dentro.send(r.d);
    }
    this.contaCel();
    return new Response(null, { status: 101, webSocket: fora, headers: { 'Sec-WebSocket-Protocol': 'rota' } });
  }
  tem(t, menos) { return this.ctx.getWebSockets(t).some((x) => x !== menos && x.readyState === 1); }
  manda(t, d, menos) { for (const x of this.ctx.getWebSockets(t)) if (x !== menos && x.readyState === 1) try { x.send(d); } catch {} }
  diz(t, o, menos) { this.manda(t, JSON.stringify(o), menos); }
  contaCel(menos) { this.diz('pc', { cel: this.ctx.getWebSockets('cel').filter((x) => x !== menos && x.readyState === 1).length }); }
  async webSocketMessage(ws, d) {
    if (typeof d === 'string') return;
    const pc = this.ctx.getTags(ws).includes('pc'), n = d.byteLength;
    if (n < 30 || n > (pc ? MAX_PC : MAX_CEL)) return ws.close(1009, 'tamanho');
    // Até 90 mensagens por minuto de cada lado. O uso normal fica em 15.
    const q = Math.floor(Date.now() / 60000), c = this.conta.get(ws); if (c?.q === q) { if (++c.n > 90) return ws.close(4029, 'rápido demais'); } else this.conta.set(ws, { q, n: 1 });
    if (!pc) return this.manda('pc', d);
    // 4 = recado de emergência: cartas já fechadas pelo programa, para entregar só se ele sumir. Vazio apaga.
    const t = new Uint8Array(d, 0, 1)[0]; if (t === 4) {
      let l = []; try { l = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 1))); } catch {} l = (Array.isArray(l) ? l : []).filter((x) => avisoOk(x, this.env.AVISO_TESTE)).slice(0, 6);
      if (l.length) { await this.ctx.storage.put('recado', l); await this.ctx.storage.setAlarm(Date.now() + this.tempo(RONDA)); } else await this.ctx.storage.delete('recado'); return;
    }
    // 1 = retrato que fica guardado (o último), 2 = só repassa.
    if (t === 1 && n < 60000) { const h = Date.now(); if (h - (this.gravou || 0) > 600000) { this.gravou = h; await this.ctx.storage.put('retrato', { h, d }); } else this.ultimo = { h, d }; }
    this.manda('cel', d);
  }
  async webSocketClose(ws) {
    this.conta.delete(ws); const pc = this.ctx.getTags(ws).includes('pc'); try { ws.close(); } catch {}
    if (!pc) return this.contaCel(ws);
    if (this.tem('pc', ws)) return;
    const g = this.ctx.storage; if (this.ultimo) { await g.put('retrato', this.ultimo); this.ultimo = null; }
    await g.put('visto', Date.now()); this.diz('cel', { pc: false, ha: 0 }); if (await g.get('recado')) await g.setAlarm(Date.now() + this.tempo(SUMIU));
  }
  webSocketError(ws) { return this.webSocketClose(ws); }
  tempo(ms) { return this.env.RAPIDO ? Math.round(ms / 100) : ms; } // só nos testes
  // De tempos em tempos confere se o programa ainda responde. Luz cortada não avisa que saiu: o sinal é o silêncio.
  async alarm() {
    const g = this.ctx.storage, l = await g.get('recado'), agora = Date.now(); let vivo = false;
    for (const x of this.ctx.getWebSockets('pc')) { if (x.readyState !== 1) continue; const q = this.ctx.getWebSocketAutoResponseTimestamp(x); if (!l || (q && agora - q.getTime() < this.tempo(SUMIU) + 1000)) vivo = true; else { if (!q && !x.deserializeAttachment()) { x.serializeAttachment({ nova: 1 }); vivo = true; continue; } try { x.close(4002, 'sem resposta'); } catch {} } }
    if (vivo) return g.setAlarm(agora + (l ? this.tempo(RONDA) : GUARDA));
    if (l) {
      await g.delete('recado'); await g.put('sumiu', (await g.get('visto')) || agora); if (!(await g.get('visto'))) await g.put('visto', agora); this.diz('cel', { pc: false, ha: agora - (await g.get('visto')) });
      await Promise.allSettled(l.map((a) => fetch(a.fim, { method: 'POST', redirect: 'manual', headers: { Authorization: a.auto, TTL: '21600', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' }, body: Uint8Array.from(atob(a.b), (c) => c.charCodeAt(0)) })));
      return g.setAlarm(agora + GUARDA);
    }
    // Sala sem programa por 60 dias some sozinha.
    await g.deleteAll();
  }
}
