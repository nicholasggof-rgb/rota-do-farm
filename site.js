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
// Download em partes, conferido antes de salvar.
let B=null;const di=x=>$('est').textContent=x;
fetch('versoes.json?v=9dd0263cce').then(r=>r.json()).then(j=>{B=j.baixar;$('ver').textContent=B.v;$('tam').textContent=B.mb+' MB';$('sha').textContent=B.sha}).catch(()=>di('Não consegui ler a versão. Recarregue a página.'));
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
// Se as vendas forem fechadas, o site avisa que o VIP está grátis.
fetch('celular/ponte.json').then(r=>r.json()).then(p=>fetch(p.url.replace('wss:','https:')+'/vip/plano')).then(r=>r.json()).then(p=>{if(p.aberto===false)$('vst').textContent='Grátis enquanto está em teste. Você liga dentro do programa.'}).catch(()=>{});
}
