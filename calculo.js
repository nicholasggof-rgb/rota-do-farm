'use strict';
// Conta da calculadora. Recebe o que foi lido do jogo e devolve números. Não mexe em nada.
(function (raiz) {
// Segundos entre dois abates = ANDA + PESO × tempo de luta. Ajustado em 7 medições de 4 contas (31/12/2026), erro médio de 5%.
const ANDA=3.53,PESO=.69;
// Tipos na ordem das letras a..r dos dados
const TN=['Normal','Fogo','Água','Planta','Elétrico','Gelo','Lutador','Venenoso','Terrestre','Voador','Psíquico','Inseto','Pedra','Fantasma','Dragão','Sombrio','Aço','Fada'];
const TE=['NORMAL','FIRE','WATER','GRASS','ELECTRIC','ICE','FIGHTING','POISON','GROUND','FLYING','PSYCHIC','BUG','ROCK','GHOST','DRAGON','DARK','STEEL','FAIRY'];
// vantagem: tipo que ataca -> [2x, 0,5x, 0x]
const V={a:['','mq','n'],b:['dflq','bcmo',''],c:['bim','cdo',''],d:['cim','bdhjloq',''],e:['cj','deo','i'],f:['dijo','bcfq',''],g:['afmpq','hjklr','n'],h:['dr','himn','q'],i:['behmq','dl','j'],j:['dgl','emq',''],k:['gh','kq','p'],l:['dkp','bghjnqr',''],m:['bfjl','giq',''],n:['kn','p','a'],o:['o','q','r'],p:['kn','gpr',''],q:['fmr','bceq',''],r:['gop','bhq','']};
const ef=(a,ts)=>{let v=1;for(const t of ts){const x=V[a];v*=x[0].includes(t)?2:x[1].includes(t)?.5:x[2].includes(t)?0:1}return v===0||v===1?v:v>1?1+(v-1)*1.5:v/1.5};
const lerDados=txt=>txt.trim().split('\n').map(l=>{const [n,t,b,g,lv,r,teto,st]=l.split('|');const gs=[];for(const p of g.split(',')){if(!p)continue;const fis=p[1]==='!';for(const x of p.slice(fis?2:1).split('.')){const w=Math.max(15,parseInt(x,36));gs.push({t:p[0],fis,p:w,cd:w<=100?10+(w-15)*20/85:30+(w-100)*30/500})}}return{n,t,b:b.split(',').map(Number),g:gs,lv:+lv,r,teto:+teto||40,st:+st/1e5}});
const EXP=[.95,.8,.8,.8,.8,.95],POT=[1,1.05,1.1,1.25,2];
// p: {e,lv,iv:[6],q,pot,shiny,aoe,z,st?}
const stats=p=>p.st?p.st.map(x=>x*p.lv/p.stLv):p.e.b.map((b,i)=>(b+2*p.iv[i])*p.lv/100*p.q**EXP[i]*POT[p.pot-1]*(p.shiny?3:1));
const dano=(lv,p,a,d,stab,e)=>(((2*lv/5+2)*p*a/Math.max(1,d))/50+2)*(stab?1.5:1)*e*.925;
function luta(gs,inv,gap,hps,morto){
 const o=[...gs].sort((a,b)=>b.d-a.d),pr=o.map(()=>0);let pi=0,t=0,tot=0;
 for(const hp of hps){let f=0,ini=t,ult=t,n=0;
  while(f<hp){if(++n>1500)return Infinity;const i=o.findIndex((g,k)=>g.d>0&&pr[k]<=t);
   if(i>=0){f+=o[i].d;pr[i]=t+o[i].cd;ult=t;t+=gap}
   else if(inv.d>0&&pi<=t){f+=inv.d;pi=t+inv.cd;ult=t;t+=gap}
   else{let x=inv.d>0?pi:Infinity;o.forEach((g,k)=>{if(g.d>0&&pr[k]<x)x=pr[k]});if(x===Infinity)return x;t=x}}
  tot+=ult-ini;t=ult+morto}
 return tot/hps.length}
function simular(p,h,o){
 const S=stats(p),iv=p.iv[5],gap=.9-iv*.01,ic=2-iv*.01,sp=p.e.b[5],desc=1-Math.min(7,sp<=120?sp/20:6+(sp-120)/40)*iv/3200;
 const w=h.b.map(b=>(b+32)*h.lv/100),dia=o.dia||'';
 const meu=(dia&&p.e.t.includes(dia)?2:1)/(dia&&!o.escudo&&h.t.includes(dia)?4:1);
 const gs=p.e.g.map(g=>({d:dano(p.lv,g.p,S[g.fis?1:3],w[g.fis?2:4],p.e.t.includes(g.t),ef(g.t,h.t))*meu,cd:g.cd*desc,t:g.t}));
 if(p.z)gs.push({d:dano(p.lv,2800,Math.max(S[1],S[3]),w[S[1]>S[3]?2:4],true,ef(p.z,h.t))*meu,cd:60*desc,t:p.z});
 const ti=ef(p.e.t[0],h.t)===0&&p.e.t[1]?p.e.t[1]:p.e.t[0];
 const inv={d:dano(p.lv,30,S[1],w[2],true,ef(ti,h.t))*meu,cd:ic};
 const hps=[...Array(o.n||24)].map((_,k)=>Math.max(24,Math.round((h.b[0]+2*(1+(k*13+5)%32))*h.lv/100*12))*5);
 let F=luta(gs,inv,gap,hps,ANDA);if(!isFinite(F))return null;
 F/=p.aoe?2:1;const al=p.aoe?2:1,kh=3600/(ANDA*(p.aoe?.93:1)+PESO*F);
 // perigo: dano médio por abate e pior golpe, em fração da sua vida
 const vida=Math.round(S[0]*12),del=(dia&&!o.escudo&&h.t.includes(dia)?2:1)/(dia&&p.e.t.includes(dia)?4:1)*1.8;
 const ds=h.g.map(g=>dano(h.lv,g.p,w[g.fis?1:3],S[g.fis?2:4],h.t.includes(g.t),ef(g.t,p.e.t))*del);
 const pior=Math.max(0,...ds)/.925/vida,med=ds.reduce((a,b)=>a+b,0)/(ds.length||1)/1.4*Math.max(.7,F*al)/vida;
 return{h,kh,F,pior,med,v:Math.max(0,...p.e.g.map(g=>ef(g.t,h.t)))}}
const xpk=n=>n<=150?Math.floor(.6*n*n)+8:Math.round(13500*(n/150)**1.25);
const EO=Math.log(6000/36)/Math.log(5000),ouk=(n,b=0)=>{const g=Math.round(36*n**EO);return g+Math.round(g*.15*(1+b))};
const FAT={20:2.8669,40:3.5745,70:4,100:4.4681},cap=(h,b)=>Math.max(.003,Math.min(.1,.0075*b/FAT[h.teto]*1.4));

const PED={a:['Sun Stone',118605],b:['Fire Stone',91685],c:['Water Stone',111764],d:['Leaf Stone',83042],e:['Thunder Stone',113999],f:['Ice Stone',84703],g:['Punch Stone',86397],h:['Venom Stone',68123],i:['Earth Stone',57003],j:['Feather Stone',95389],k:['Enigma Stone',84703],l:['Cocoon Stone',21178],m:['Rock Stone',59306],n:['Darkness Stone',91685],o:['Ancient Stone',99243],p:['Darkness Stone',91685],q:['Metal Stone',51629],r:['Heart Stone',103252]};
const O=[[150,1],[500,1.1],[750,1.15],[1000,1.25],[1250,1.3],[1500,1.5],[1800,1.65],[2000,1.85],[2250,2],[2500,2.15],[3000,2.3],[3250,2.45],[3500,2.6],[4000,2.75],[5000,3]];
const pelo=(L,q)=>{let t=Math.exp(-L),s=t;if(L>600){const z=(q-.5-L)/Math.sqrt(L);return 1/(1+Math.exp(1.702*z))}for(let i=1;i<q;i++){t*=L/i;s+=t}return 1-s};
const inv=(p,q)=>{let a=0,b=q*4+20;while(b-a>1e-5*b){const m=(a+b)/2;pelo(m,q)<p?a=m:b=m}return(a+b)/2};

const xpn=L=>50*(L*L-3*L+4),outMult=l=>O.reduce((r,o)=>l>=o[0]?o[1]:r,1),outNum=l=>O.reduce((r,o,i)=>l>=o[0]?i+1:r,1);
let D=[],N=new Map();
const carrega=t=>{D=lerDados(t);N=new Map(D.map(h=>[h.n.toLowerCase(),h]));ordem.clear();unico=[...new Set(D.map(h=>h.lv))].sort((a,b)=>a-b);return D.length};
const acha=n=>N.get(String(n||'').toLowerCase().trim());
const pedras=h=>[...new Set([...h.t].map(t=>PED[t][0]))];
// Ficha a partir do que o jogo mostra: IV vem somado, então divide igual entre os seis.
function ficha(c){const k=c.poke,e=k&&acha(k.nome);if(!e||!c.nivel)return null;const s=k.iv||96;return{e,lv:k.nivel||c.nivel,iv:Array.from({length:6},(_,i)=>Math.floor(s/6)+(i<s%6?1:0)),q:k.q||1.2,pot:k.pot||1,shiny:!!k.shiny}}
// O dia do tipo dobra o dano de quem é daquele tipo. Dá para descobrir pelo ritmo: se a conta mata bem mais rápido do que mataria num dia comum, é dia de um tipo dela.
function descobre(p,h,m){const z=d=>{const r=simular(p,h,{dia:d,escudo:true});return r?Math.abs(Math.log(m.seg/(3600/r.kh))):9},n=z('');let q='',v=n-.1;for(const t of p.e.t){const x=z(t);if(x<v){v=x;q=t}}return q}
// Bônus de XP e ritmo saem do farm de verdade quando já dá para medir; senão, do que está escrito na tela.
function base(c){
 const m=c.medido||{},h=acha(m.caca),p=ficha(c),o={dia:c.dia==='auto'?'':c.dia||'',escudo:true},sb=c.bonus||{};
 let xm=h&&m.xpAb?m.xpAb/xpk(h.lv):0,xl=!!xm;if(!(xm>.5&&xm<60)){xm=(sb.fixo||1)*(1+(sb.ev||0)/100);xl=false}
 if(c.dia==='auto'&&h&&p&&m.seg>0&&m.min>=4)o.dia=descobre(p,h,m);
 let cal=1,med=false;if(h&&p&&m.seg>0&&m.min>=4){const r=simular(p,h,o);if(r){const x=m.seg/(3600/r.kh);if(x>.45&&x<2.6){cal=x;med=true}}}
 return{h,p,o,xm,xl,cal,med,loot:!!m.loot,ev:sb.ev||0,evFim:sb.fim||0,ouroB:h&&m.ouroAb?m.ouroAb/ouk(h.lv,0):1}}
const serve=r=>r&&r.pior<1;
function melhores(c,alvo='xp',pedra='',novo=null){
 const b=base(c);if(novo)b.p=ficha({...c,poke:{...novo,nivel:Math.min(novo.nivel||1,c.nivel+5)}}); // pokémon acima do treinador luta no limite dele
 if(!b.p)return{b,l:[]};const l=[];
 for(const h of D){if(h.lv>c.nivel)continue;const ol=h.r==='o';if(alvo==='tok'?!ol:alvo==='shiny'?ol:false)continue;if(alvo==='pedra'&&!pedras(h).includes(pedra))continue;
  const r=simular(b.p,h,b.o);if(!serve(r))continue;const kh=r.kh/b.cal,ouro=kh*ouk(h.lv,0)*b.ouroB;
  const x=alvo==='xp'?kh*xpk(h.lv)*b.xm:alvo==='tok'?kh/1e4*outMult(c.nivel)*(b.loot?1.4:1):alvo==='shiny'?kh*cap(h,c.bola||4)/24000:alvo==='pedra'?kh*h.st:ouro+kh*h.st*.85*pedras(h).reduce((a,n)=>a+(PRECO[n]||0),0);
  l.push({n:h.n,lv:h.lv,t:h.t,r:h.r,x,kh,ouro,xh:kh*xpk(h.lv)*b.xm,poc:r.pior>.2||r.med>.06,forte:r.v>=5?2:r.v>1?1:0,agora:!!b.h&&b.h.n===h.n})}
 l.sort((a,b)=>b.x-a.x);return{b,l}}
const PRECO=Object.fromEntries(Object.values(PED));
const ITENS=[['tok','Boss Token',1e4],['chave','Fragmento de Chave',25e4],['bike','Fragmento de Bicicleta',25e4],['ss','Fragmento de Shiny Stone',25e4],['osso','Osso do Sacrifício',25e4],['shiny','Shiny capturado',24e3],...[...new Set(Object.values(PED).map(x=>x[0]))].map(n=>['p:'+n,n,0])];
// Quantas horas, em média, até juntar q de um item, e em qual caça.
function drop(c,item,q){
 const it=ITENS.find(x=>x[0]===item)||ITENS[0],pd=item.startsWith('p:'),alvo=pd?'pedra':item==='shiny'?'shiny':'tok',{b,l}=melhores(c,alvo,it[1]);if(!l.length)return{erro:b.p?(alvo==='tok'?'Essa conta ainda não alcança a Outland.':'Nenhuma caça que essa conta aguenta dá isso.'):'sem ficha'};
 const m=l[0],h=pd||alvo==='shiny'?m.x:m.x*1e4/it[2],atual=l.find(x=>x.agora),ha=atual?(pd||alvo==='shiny'?atual.x:atual.x*1e4/it[2]):0;
 return{caca:m.n,lv:m.lv,h1:1/h,h:q/h,c25:inv(.25,q)/h,c50:inv(.5,q)/h,c90:inv(.9,q)/h,agora:atual&&atual.n!==m.n?q/ha:null,mesma:!!m.agora,um:pd?1/acha(m.n).st:alvo==='shiny'?24e3/cap(acha(m.n),c.bola||4):it[2]/(outMult(c.nivel)*(b.loot?1.4:1)),out:alvo==='tok'?outNum(c.nivel):0,med:b.med,loot:b.loot}}
// Caminho até um nível: a cada caça nova que abre, ou quando evento e dia acabam, escolhe de novo a que rende mais.
const TETO=2500,ordem=new Map();let unico=[];
const candidatas=t=>{const k=D.filter(h=>h.lv<=t).length;if(!ordem.has(k))ordem.set(k,D.filter(h=>h.lv<=t).map(h=>[xpk(h.lv)*3600/ANDA,h]).sort((a,b)=>b[0]-a[0]));return ordem.get(k)};
function projeta(c,alvo,hpd=24,fica=false,t0=Date.now()){
 const z=base(c);if(!z.p||!(alvo>c.nivel))return null;const fim=Math.min(alvo,TETO),f=36e5*24/Math.max(.5,Math.min(24,hpd)),pv=z.p.lv+c.nivel-c.nivel;
 const comEv=z.ev>0&&z.evFim>t0,sem=comEv||z.ev>0?z.xm/(1+z.ev/100):z.xm,evSemFim=z.ev>0&&!z.evFim;
 let t=t0,L=c.nivel,x=xpn(L)*(c.pct||0)/100,p={...z.p,lv:Math.max(1,Math.min(pv,L+5))},px=0,atual=fica?z.h:null,ref=0,cond='',R=0,v0=0,voltas=0;const passos=[];
 if(fica&&!atual)return null;
 const av=(h,min=0)=>{const d={dia:cond.split('|')[1],escudo:true};if(min){const q=simular(p,h,{...d,n:6});if(!q||q.kh*xpk(h.lv)*1.04<=min)return 0}const r=simular(p,h,d);return serve(r)?r.kh*xpk(h.lv):0};
 while(L<fim&&voltas++<9000){
  const ev=evSemFim||(z.ev>0&&t<z.evFim),dia=z.o.dia&&t<(c.diaFim||0)?z.o.dia:'',k=(ev?'E':'')+'|'+dia;
  if(k!==cond||!atual||L>=ref){const mudou=k!==cond&&cond!=='';cond=k;
   if(fica)R=av(atual);else{const v=atual?av(atual):0;let bv=v*1.03,bh=null;for(const [u,h] of candidatas(L)){if(u<=bv)break;const w=av(h,bv);if(w>bv){bv=w;bh=h}}if(!atual&&!bh)return null;if(bh){atual=bh;R=bv}else R=v}
   if(!R)return null;const prox=unico.find(l=>l>L)||1e9;ref=Math.min(prox,L+Math.max(1,Math.floor(L*.015)));
   const cc=p.e.t.includes(dia)&&dia?k:k.split('|')[0]+'|',u=passos.at(-1);if(!u||u.n!==atual.n||u.c!==cc)passos.push({n:atual.n,lv:atual.lv,c:cc,de:L,t0:t,g:0,mud:mudou})}
  const xh=R/z.cal*(ev?(evSemFim||comEv?z.xm:sem*(1+z.ev/100)):sem),falta=xpn(L)-x;v0=v0||xh;let ms=falta/xh*f;const lim=Math.min(ev&&!evSemFim?z.evFim:Infinity,dia?c.diaFim:Infinity);
  let sobe=true;if(t+ms>lim){ms=lim-t+1;sobe=false}
  const g=xh*ms/f,u=passos.at(-1);px+=g;while(px>=xpn(p.lv)&&p.lv<L+5){px-=xpn(p.lv);p.lv++}if(p.lv>=L+5)px=Math.min(px,xpn(p.lv));
  t+=ms;if(sobe){L++;x=0}else x+=g;u.ate=L;u.t1=t;u.g+=g;u.v=u.g/(u.t1-u.t0)*f}
 return{t,h:(t-t0)/36e5,passos,L,v0,teto:alvo>TETO}}
// Quanto cada conta demora até o mesmo nível, e quando a última chega.
const juntas=(L,alvo,hpd)=>L.map(c=>c.nivel>=alvo?{h:0}:(x=>x&&{h:x.h,t:x.t})(projeta(c,alvo,hpd)));
const API={ef,juntas,VAN:V,nomes:()=>D.map(h=>h.n),carrega,acha,simular,melhores,drop,projeta,base,ficha,xpk,ouk,xpn,outNum,TN,PED,PRECO,ITENS,tipo:t=>TN[t.charCodeAt(0)-97],quantos:()=>D.length};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else raiz.Calculo=API;
})(typeof self!=='undefined'?self:this);
