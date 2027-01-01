'use strict';
// Cifra do celular. A chave vem do código lido na tela do programa e nunca é enviada.
// No endereço da página ela fica depois do #, e essa parte o navegador não manda para site nenhum.
const b64 = { de: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), para: (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
const txt = new TextEncoder(), fluxo = async (d, f) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(f)).arrayBuffer());
async function abreCofre(chave) {
  const k = await crypto.subtle.importKey('raw', b64.de(chave), 'HKDF', false, ['deriveBits', 'deriveKey']), h = (i) => ({ name: 'HKDF', hash: 'SHA-256', salt: txt.encode('rota-do-farm'), info: txt.encode(i) });
  const sala = [...new Uint8Array(await crypto.subtle.deriveBits(h('sala'), k, 128))].map((x) => x.toString(16).padStart(2, '0')).join(''), leitor = b64.para(await crypto.subtle.deriveBits(h('leitor'), k, 256));
  const c = await crypto.subtle.deriveKey(h('cifra'), k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return {
    sala, leitor,
    // Mensagem: 1 byte de tipo, 12 de sorteio, o resto cifrado. O tipo e o lado entram na conferência.
    async fecha(o) { const iv = crypto.getRandomValues(new Uint8Array(12)), d = await fluxo(txt.encode(JSON.stringify(o)), new CompressionStream('deflate-raw')), x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: txt.encode('cel3') }, c, d)), r = new Uint8Array(13 + x.length); r[0] = 3; r.set(iv, 1); r.set(x, 13); return r; },
    async abre(b) { const u = new Uint8Array(b), d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(1, 13), additionalData: txt.encode('pc' + u[0]) }, c, u.subarray(13)); return JSON.parse(new TextDecoder().decode(await fluxo(d, new DecompressionStream('deflate-raw')))); },
  };
}
