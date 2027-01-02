{
const $=i=>document.getElementById(i),nf=(v,d=0)=>v.toLocaleString('pt-BR',{maximumFractionDigits:d}),calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
// Vitrine: quatro contas andando. De vez em quando uma cai e volta, ou aparece um aviso.
{
  const C=Cenas,q=$('qd');q.innerHTML=C.N.map((c,i)=>`<div class="q"><p><b>conta${i+1}</b><span>${c.mi} mi/h</span></p><canvas width="${C.LW}" height="${C.LH}" role="img" aria-label="Cena de exemplo da conta ${i+1}"></canvas><i>Voltando</i></div>`).join('');
  const cv=[...q.querySelectorAll('canvas')],tudo=()=>cv.forEach((x,i)=>C.pinta(C.N[i],i,x));C.pronto.then(tudo);let vis=true,n=0;new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(q);
  const fala=(t,x)=>{const a=$('avs');a.replaceChildren(Object.assign(document.createElement('b'),{textContent:t}),x);a.classList.remove('some');setTimeout(()=>a.classList.add('some'),4200)};
  const cena=[()=>{const e=q.children[1];e.classList.add('off');$('tot').textContent='3 de 4 farmando';fala('conta2 caiu','Sem internet. Já estou reabrindo.');setTimeout(()=>{e.classList.remove('off');$('tot').textContent='4 de 4 farmando';setTimeout(()=>fala('conta2 voltou sozinha','Ficou fora por 1 minuto.'),2200)},3200)},()=>{C.N[2].raro=40;fala('Drop raro na conta3','Pedra Solar.')},()=>fala('Hora de trocar de caça','A conta1 rende 18% mais na próxima parada.')];
  if(!calmo)setInterval(()=>{if(!vis||document.hidden)return;for(const c of C.N)C.passo(c);tudo();if(++n%120===35)cena[(n/120|0)%3]()},85);
}
// Movimento: linha da rota acompanha a leitura, e cada bloco entra quando aparece.
document.documentElement.classList.add('js');for(const i of document.querySelectorAll('[data-cri]'))i.src=CRI[i.dataset.cri];
{
  const pg=document.querySelector('.pg');let q=0;const anda=()=>{q=0;const t=document.documentElement;pg.style.setProperty('--p',(scrollY/Math.max(1,t.scrollHeight-innerHeight)*100).toFixed(1)+'%')};addEventListener('scroll',()=>{q||=requestAnimationFrame(anda)},{passive:true});
  const ob=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){ob.unobserve(e.target);e.target.classList.add('vi');setTimeout(()=>e.target.classList.add('ok'),1100)}},{rootMargin:'0px 0px -8% 0px'});
  if(!calmo)for(const g of ['.cab','.g3>div','.mot','.pl>div','.cm li','.fz>div','.du','.ps li'])document.querySelectorAll(g).forEach((e,i)=>{if(e.closest('#topo'))return;e.classList.add('rv');e.style.setProperty('--a',(i%3*.09)+'s');ob.observe(e)});
}
// Motivos do VIP: passa de um em um sozinho, até a pessoa escolher.
{
  const L=$('mts'),P=$('palco'),bs=[...L.children];let n=0,t=0,ve=false,solto=!calmo;
  const mostra=i=>{n=i;const c=bs[i].dataset.c;bs.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));P.dataset.c=c;for(const x of P.children){const s=x.dataset.c===c;x.classList.remove('viva');if(s){void x.offsetWidth;if(!calmo)x.classList.add('viva');const f=x.querySelector('iframe[data-src]');if(f){f.src=f.dataset.src;f.removeAttribute('data-src')}}}};
  const roda=()=>{clearTimeout(t);L.classList.toggle('roda',ve&&solto);if(ve&&solto)t=setTimeout(()=>{mostra((n+1)%bs.length);roda()},7000)};
  L.onclick=e=>{const b=e.target.closest('button');if(!b)return;solto=false;roda();mostra(bs.indexOf(b))};P.addEventListener('pointerenter',()=>{solto=false;roda()});
  new IntersectionObserver(e=>{const v=e[0].isIntersecting;if(v===ve)return;ve=v;if(v)mostra(n);roda()},{threshold:.35}).observe(P);
}
// Download em partes, conferido antes de salvar.
let B=null;const di=x=>$('est').textContent=x;
fetch('versoes.json?v=e6e8477e4d').then(r=>r.json()).then(j=>{B=j.baixar;$('ver').textContent=B.v;$('tam').textContent=B.mb+' MB';$('sha').textContent=B.sha}).catch(()=>di('Não consegui ler a versão. Recarregue a página.'));
if(/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent))$('sis').textContent='O programa é para Windows. Abra este site no computador para baixar.';
$('dl').onclick=async()=>{
  if(!B)return;const b=$('dl');b.disabled=true;
  try{
    $('pr').hidden=false;const bar=$('pr').firstElementChild,ps=[];let n=0;
    for(const p of B.partes){const r=await fetch(p);if(!r.ok)throw 0;const l=r.body.getReader();for(;;){const{done,value}=await l.read();if(done)break;ps.push(value);n+=value.length;bar.style.width=(n/B.bytes*100).toFixed(1)+'%';di(`Baixando: ${nf(n/1e6)} de ${B.mb} MB.`)}}
    const z=new Blob(ps);if(z.size!==B.bytes)throw 0;di('Conferindo o arquivo.');const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await z.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');if(h!==B.zip)throw 0;
    const a=document.createElement('a');a.href=URL.createObjectURL(z);a.download=`Rota-do-Farm-${B.v}.zip`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);di('Pronto. Abra o zip e dê dois cliques no instalador.');
  }catch(e){di('O download falhou no meio. Tente de novo.')}finally{b.disabled=false;$('pr').hidden=true}
};
}
// Veio pelo link de um criador: lembra o código na parte do preço, para a pessoa usar ao assinar.
{
  let c=(new URLSearchParams(location.search).get('c')||'').toUpperCase();try{if(/^[A-Z0-9]{3,16}$/.test(c))localStorage.setItem('criador',c);else c=localStorage.getItem('criador')||''}catch{}
  if(/^[A-Z0-9]{3,16}$/.test(c)){const d=document.createElement('div'),p=document.createElement('p'),b=document.createElement('b'),k=document.createElement('button');d.className='vei';b.textContent=c;p.append('Ao assinar, use o código ',b,' e apoie quem indicou.');k.className='bt';k.type='button';k.textContent='Copiar código';k.onclick=()=>navigator.clipboard.writeText(c).then(()=>{k.textContent='Copiado';setTimeout(()=>k.textContent='Copiar código',2000)},()=>{});d.append(p,k);document.querySelector('.pl').after(d)}
}
