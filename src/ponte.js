// Ponte do Rota do Farm: liga o programa no computador ao celular da mesma pessoa.
// Ela só repassa mensagens já cifradas. A chave nunca passa por aqui, então nada pode ser lido.
import { DurableObject } from 'cloudflare:workers';
const SITES = ['https://nicholasggof-rgb.github.io'];
const MAX_PC = 700000, MAX_CEL = 4096, CELS = 6, GUARDA = 60 * 864e5;
const resumo = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const igual = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
// O navegador não deixa ler o motivo de uma recusa comum. Por isso a recusa abre, avisa e fecha.
const recusa = (codigo, motivo) => { const [a, b] = Object.values(new WebSocketPair()); b.accept(); b.close(codigo, motivo); return new Response(null, { status: 101, webSocket: a, headers: { 'Sec-WebSocket-Protocol': 'rota' } }); };

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = /^\/s\/([0-9a-f]{32})$/.exec(u.pathname);
    if (u.pathname === '/') return new Response('Ponte do Rota do Farm: funcionando.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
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
    if (tipo === 'pc') { await g.setAlarm(Date.now() + GUARDA); this.diz('cel', { pc: true }); } else {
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
    // 1 = retrato que fica guardado (o último), 2 = só repassa.
    if (new Uint8Array(d, 0, 1)[0] === 1 && n < 60000) { const h = Date.now(); if (h - (this.gravou || 0) > 600000) { this.gravou = h; await this.ctx.storage.put('retrato', { h, d }); } else this.ultimo = { h, d }; }
    this.manda('cel', d);
  }
  async webSocketClose(ws) {
    this.conta.delete(ws); const pc = this.ctx.getTags(ws).includes('pc'); try { ws.close(); } catch {}
    if (!pc) return this.contaCel(ws);
    if (this.tem('pc', ws)) return;
    const g = this.ctx.storage; if (this.ultimo) { await g.put('retrato', this.ultimo); this.ultimo = null; }
    await g.put('visto', Date.now()); this.diz('cel', { pc: false, ha: 0 });
  }
  webSocketError(ws) { return this.webSocketClose(ws); }
  // Sala sem programa por 60 dias some sozinha.
  async alarm() { if (this.tem('pc')) return this.ctx.storage.setAlarm(Date.now() + GUARDA); await this.ctx.storage.deleteAll(); }
}
