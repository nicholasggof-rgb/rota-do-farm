fetch('versoes.json?v=168276f2c0').then(r=>r.json()).then(j=>document.getElementById('vs').replaceChildren(...j.versoes.map(([v,d,l])=>{
  const li=document.createElement('li'),h=document.createElement('h3'),s=document.createElement('small'),u=document.createElement('ul');
  h.textContent='Versão '+v;s.textContent=d;h.append(s);u.append(...l.map(x=>{const y=document.createElement('li');y.textContent=x;return y}));li.append(h,u);return li;
})));
