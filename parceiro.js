{
// Página do parceiro e, com a chave do dono, a lista de todos. A chave vem depois do # e nunca vai no endereço enviado à internet.
const API='https://rota-ponte.nicholasggof.workers.dev/vip/',LINK='https://nicholasggof-rgb.github.io/rota-do-farm/',R=document.getElementById('pa');
const e=(t,p={},...f)=>{const x=document.createElement(t);for(const[k,v]of Object.entries(p))k==='class'?x.className=v:k==='on'?x.onclick=v:k in x?x[k]=v:x.setAttribute(k,v);x.append(...f.filter(y=>y!=null));return x};
const $r=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),dia=h=>new Date(h).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}),pl=(n,a,b)=>`${n} ${n===1?a:b}`;
let K='';try{K=decodeURIComponent(location.hash.slice(1))||localStorage.getItem('parceiro')||'';if(location.hash){localStorage.setItem('parceiro',K);history.replaceState(null,'',location.pathname)}}catch{}
addEventListener('hashchange',()=>location.reload());
const vai=async(q,o)=>{try{const r=await fetch(API+q,{method:'POST',body:JSON.stringify({k:K,...o})});return await r.json()}catch{return{erro:'Sem resposta. Confira a internet e tente de novo.'}}};
const copia=(t,b)=>{const o=b.textContent;navigator.clipboard.writeText(t).then(()=>b.textContent='Copiado',()=>b.textContent='Segure no texto para copiar').then(()=>setTimeout(()=>b.textContent=o,2000))};
const linha=(n,t)=>{const b=e('button',{class:'bt',type:'button',on:()=>copia(t,b)},'Copiar');return e('li',{},e('div',{},e('small',{},n),e('b',{},t)),b)};
const num=(v,t)=>e('div',{},e('b',{class:'d'},v),e('span',{},t));
const numeros=(s,dele)=>e('div',{class:'nu'},num($r(s.livre),dele?'para pagar agora':'para receber agora'),num($r(s.espera),'liberando, 7 dias após a venda'),num($r(s.pago),dele?'já pago':'já recebido'),num(String(s.vendas),s.vendas===1?'assinatura paga':'assinaturas pagas'));
const DIZ={livre:'para receber',espera:'liberando',paga:'recebido',devolvida:'devolvida'};
const ultimas=s=>s.ultimas.length?e('ul',{class:'ul'},...s.ultimas.map(v=>e('li',{},e('span',{},`${dia(v.h)}, ${v.nova?'assinatura nova':'renovação'}`),e('b',{},v.st==='devolvida'?'':$r(v.com)),e('small',{},DIZ[v.st])))):e('p',{class:'s'},'Nenhuma venda ainda. Elas aparecem aqui assim que o pagamento cai.');
const recado=s=>`Tá pronto! Seu código é ${s.cod}\n\nLink pra divulgar: ${LINK}?c=${s.cod}\n\nSeu VIP de graça: ${s.vip}\n(no programa: aba VIP, "Já tenho um código")\n\nAqui você acompanha suas vendas, não mostra pra ninguém: ${LINK}parceiro.html#${s.chave}`;
function socio(s){
  R.replaceChildren(e('div',{class:'cab'},e('h1',{},`Oi, ${s.nome}`),e('p',{},s.on?`Você ganha ${s.pct}% de cada assinatura feita com o seu código, e das renovações dela por ${pl(s.meses,'mês','meses')}.`:'Sua parceria está pausada. Vendas novas não contam, e o que você já ganhou continua aqui.')),numeros(s),
   e('div',{class:'dua'},e('div',{},e('h2',{},'Para divulgar'),e('ul',{class:'co'},linha('Seu código',s.cod),linha('Seu link',`${LINK}?c=${s.cod}`),linha('Seu VIP de graça',s.vip)),e('ul',{class:'re'},e('li',{},'Fale o código no vídeo. A pessoa digita ele na hora de assinar, dentro do programa.'),e('li',{},'Avise que é parceria paga. No YouTube, marque “Inclui promoção paga”.'),e('li',{},'Não diga que é oficial do jogo. É um projeto independente, que não clica e não joga pela pessoa.'),e('li',{},'O pagamento é por Pix. Quando tiver valor liberado, é só chamar.'))),e('div',{},e('h2',{},'Últimas vendas'),ultimas(s))));
}
function dono(j){
  const er=e('p',{class:'er',role:'status'}),faz=async o=>{er.textContent='';const r=await vai('dono',o);if(r.erro){er.textContent=r.erro;er.scrollIntoView({block:'center'});return false}dono(r);return true};
  const c=(l,p)=>{const i=e('input',p);return[e('label',{},l,i),i]},[l1,nome]=c('Nome do canal',{id:'nome',maxLength:40,required:true}),[l2,cod]=c('Código dele',{id:'cod',maxLength:16,required:true,autocomplete:'off',autocapitalize:'characters'}),[l3,pct]=c('Parte dele, em %',{id:'pct',type:'number',min:1,max:90,required:true,value:50}),[l4,meses]=c('Conta renovações por quantos meses',{id:'meses',type:'number',min:1,max:60,required:true,value:6});
  const f=e('form',{class:'nv'},l1,l2,l3,l4,e('button',{class:'bt o'},'Criar parceiro'));f.onsubmit=x=>{x.preventDefault();faz({a:'novo',nome:nome.value,cod:cod.value,pct:pct.value,meses:meses.value})};
  const duas=(t,t2,cl,fn)=>{let h=0;const b=e('button',{class:'bt '+cl,type:'button',on:()=>{if(Date.now()-h<6000){h=0;return fn()}h=Date.now();b.textContent=t2;setTimeout(()=>{b.textContent=t},6000)}},t);return b};
  const cartao=s=>{const m=e('button',{class:'bt',type:'button',on:()=>copia(recado(s),m)},'Copiar recado para ele');return e('section',{class:'so'+(s.on?'':' off')},e('h2',{},s.nome),e('p',{class:'s'},`Código ${s.cod}, ${s.pct}% por ${pl(s.meses,'mês','meses')}${s.on?'':', pausado'}${s.devolvidas?`, ${pl(s.devolvidas,'devolvida','devolvidas')}`:''}`),numeros(s,true),e('div',{class:'bts'},s.livre?duas(`Já paguei ${$r(s.livre)}`,'Toque de novo para confirmar','o',()=>faz({a:'pago',cod:s.cod,valor:s.livre})):null,m,duas(s.on?'Pausar':'Voltar',s.on?'Pausar e desligar o VIP dele?':'Ligar de novo?','',()=>faz({a:'muda',cod:s.cod,on:!s.on}))),s.ultimas.length?e('details',{},e('summary',{},'Ver vendas'),ultimas(s)):null)};
  const pagar=j.dono.reduce((a,s)=>a+s.livre,0);
  R.replaceChildren(...[e('div',{class:'cab'},e('h1',{},'Parceiros'),e('p',{},!j.dono.length?'Crie o primeiro abaixo. Ele ganha um código, um link, um VIP de graça e uma página para ver as vendas.':pagar?`Você tem ${$r(pagar)} para pagar. Faça o Pix e depois toque em “Já paguei”.`:'Nada para pagar agora.')),er,...j.dono.map(cartao),j.falta?e('p',{class:'s'},'Algumas vendas ainda estão sendo conferidas. Atualize em um minuto antes de pagar.'):null,e('section',{class:'so'},e('h2',{},'Novo parceiro'),f)].filter(Boolean));
}
(async()=>{
  if(!K){R.replaceChildren(e('div',{class:'cab'},e('h1',{},'Página de parceiro'),e('p',{},'Abra pelo link que você recebeu. Ele é só seu.')));return}
  const d=K.startsWith('dono-'),r=await vai(d?'dono':'socio',d?{a:'lista'}:{});
  if(r.erro){R.replaceChildren(e('div',{class:'cab'},e('h1',{},'Não abriu'),e('p',{},r.erro)),e('button',{class:'bt',on:()=>location.reload()},'Tentar de novo'));return}
  d?dono(r):socio(r.socio);
})();
}
