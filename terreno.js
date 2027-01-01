// Cena da abertura: relevo em 3D com a rota e as quatro contas. Para sozinha quando sai da tela.
self.Terreno=(cv,pinos,dia0)=>{
const g=cv.getContext('webgl2',{antialias:true,powerPreference:'low-power'});if(!g)return null;
const comum=`float cam(float z){return 1.7*sin(z*.045)+1.1*sin(z*.019+1.3);}`;
const V=`#version 300 es
precision highp float;in vec2 a;uniform float t,asp,F,hor,cx,z0;out vec3 P;out float D;${comum}
float H(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
void main(){float z=a.y+z0,d=max(z-t,.6),x=a.x,q=abs(x-cam(z)+3.);float m=smoothstep(6.,25.,q);
float r=1.-abs(2.*N(vec2(x,z)*.075+7.)-1.);float h=m*(r*r*8.5+N(vec2(x,z)*.23)*3.+smoothstep(20.,60.,q)*5.);
P=vec3(x,h,z);D=d;float n=.5,f=110.;gl_Position=vec4((x-cx)*F/asp,(h-6.)*F+hor*d,(d*(f+n)-2.*f*n)/(f-n),d);}`;
const S=`#version 300 es
precision highp float;in vec3 P;in float D;uniform float dia,t,rx;out vec4 o;${comum}
void main(){vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(n.y<0.)n=-n;float l=clamp(dot(n,normalize(vec3(.72,.5,-.2))),0.,1.);
vec3 c=mix(mix(vec3(.018,.075,.115),vec3(.075,.29,.38),l*l),mix(vec3(.46,.66,.78),vec3(1.),l),dia);
float y=P.y/1.15,w=fwidth(y),k=1.-smoothstep(0.,1.3,abs(fract(y-.5)-.5)/max(w,1e-4));
k*=mix(.0,1.,smoothstep(.40,.60,gl_FragCoord.x/rx));k*=smoothstep(.06,.5,P.y)*(1.-smoothstep(28.,62.,D));c=mix(c,mix(vec3(.45,.83,.97),vec3(.10,.38,.52),dia),k*.42);
float q=abs(P.x-cam(P.z));vec3 co=vec3(1.,.36,.40);c=mix(c,co,exp(-q*1.25)*mix(.42,.2,dia));
float da=smoothstep(.0,.06,fract(P.z/1.9))*(1.-smoothstep(.56,.62,fract(P.z/1.9)));float e=fwidth(q);
c=mix(c,mix(vec3(1.,.93,.9),co,dia),(1.-smoothstep(.16-e,.16+e,q))*da);
vec3 fg=mix(vec3(.30,.27,.34),vec3(.93,.93,.94),dia);c=mix(c,fg,smoothstep(20.,100.,D)*.92);o=vec4(c,1.);}`;
const VC=`#version 300 es
in vec2 a;out vec2 u;void main(){u=a;gl_Position=vec4(a,.9999,1.);}`;
const SC=`#version 300 es
precision highp float;in vec2 u;uniform float dia,asp,hor,sx,h,cel;out vec4 o;
float H(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){float y=(u.y-hor)/(1.-hor);vec2 s=vec2((u.x-sx)*asp,u.y-hor-mix(mix(.17,.62,dia),mix(.07,.12,dia),cel));float r=length(s);
vec3 n=mix(vec3(.10,.30,.40),vec3(.016,.060,.098),smoothstep(0.,.8,y));n=mix(n,vec3(.96,.44,.38),exp(-max(y,0.)*3.4)*exp(-pow(abs(s.x),1.5)*.75)*.92);
vec2 c=floor(gl_FragCoord.xy/2.);n+=step(.9982,H(c))*smoothstep(.15,.7,y)*.55*H(c+3.);
vec3 d=mix(vec3(.96,.94,.92),vec3(.50,.79,.94),smoothstep(0.,.95,y));
vec3 k=mix(n,d,dia);float e=2./h,R=mix(.25,.15,dia)*mix(1.,.62,cel);k+=exp(-max(r-R,0.)*5.)*mix(vec3(.38,.15,.10),vec3(.10,.09,.05),dia);
k=mix(k,mix(mix(vec3(1.,.42,.38),vec3(1.,.80,.60),smoothstep(-R,R,s.y)),vec3(1.,.99,.94),dia),1.-smoothstep(R-e,R+e,r));o=vec4(k,1.);}`;
const pr=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));g.attachShader(p,x)}g.bindAttribLocation(p,0,'a');g.linkProgram(p);const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name;u[n]=g.getUniformLocation(p,n)}return{p,u}};
let A,B;try{A=pr(V,S);B=pr(VC,SC)}catch(e){console.warn(e.message);return null}
const PX=1.7,CO=92,LI=64,pt=[];for(let j=0;j<LI;j++)for(let i=0;i<CO;i++){const x=(i-CO/2)*PX,y=j*PX,s=PX;if((i+j)%2)pt.push(x,y,x+s,y,x,y+s,x+s,y,x+s,y+s,x,y+s);else pt.push(x,y,x+s,y,x+s,y+s,x,y,x+s,y+s,x,y+s)}
const mk=d=>{const b=g.createBuffer(),v=g.createVertexArray();g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(d),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);return v},va=mk(pt),vb=mk([-1,-1,3,-1,-1,3]);
const cam=z=>1.7*Math.sin(z*.045)+1.1*Math.sin(z*.019+1.3),calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W=0,H=0,t=905,dia=dia0?1:0,alvo=dia,mx=0,mxs=0,vis=true,ult=0,raf=0;
const tam=()=>{const d=Math.min(devicePixelRatio||1,1.5);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g.viewport(0,0,cv.width,cv.height)};
const quadro=()=>{const asp=W/H,cel=W<760,hor=cel?-.17:.04,F=cel?1.25:1.45,ap=cel?1:Math.min(1,asp/1.62),desl=cel?0:7*ap;mxs+=(mx-mxs)*.06;
const cx=(cam(t+9)+cam(t+16))/2-desl+mxs*1.1,z0=Math.floor(t/(PX*2))*PX*2,sx=cel?.45:.42;
g.disable(g.DEPTH_TEST);g.useProgram(B.p);g.uniform1f(B.u.dia,dia);g.uniform1f(B.u.asp,asp);g.uniform1f(B.u.hor,hor);g.uniform1f(B.u.sx,sx-mxs*.02);g.uniform1f(B.u.h,H);g.uniform1f(B.u.cel,cel?1:0);g.bindVertexArray(vb);g.drawArrays(g.TRIANGLES,0,3);
g.enable(g.DEPTH_TEST);g.clear(g.DEPTH_BUFFER_BIT);g.useProgram(A.p);for(const[k,v]of Object.entries({t,asp,F,hor,cx,z0,dia,rx:cel?.01:cv.width}))A.u[k]&&g.uniform1f(A.u[k],v);g.bindVertexArray(va);g.drawArrays(g.TRIANGLES,0,pt.length/2);
pinos.forEach((e,i)=>{const d=(cel?[11,17,36,60]:[10.6,16,25,60])[i],l=(cel?[1.35,-1.6,6,-1.5]:[.86,.75,0,-1.3])[i]*ap,x=(cam(t+d)+l-cx)*F/asp/d,y=(-6*F)/d+hor,k=3.6*F/d*H/2;if(e.k!==k){e.k=k;e.style.setProperty('--k',k.toFixed(1)+'px')}e.style.transform=`translate(${((x+1)/2*W).toFixed(1)}px,${((1-y)/2*H).toFixed(1)}px)`;e.style.opacity=1})};
const anda=a=>{raf=0;if(!vis||document.hidden)return;if(a-ult>30){const dt=Math.min(.08,(a-ult)/1000);ult=a;if(!calma&&(t-=dt*1.5)<20)t=905;dia+=(alvo-dia)*Math.min(1,dt*3.2);if(Math.abs(alvo-dia)<.004)dia=alvo;quadro()}if(!calma||dia!==alvo)raf=requestAnimationFrame(anda)},vai=()=>{if(!raf)raf=requestAnimationFrame(anda)};
const ro=new ResizeObserver(()=>{tam();quadro();vai()});ro.observe(cv);const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting;vai()});io.observe(cv);document.addEventListener('visibilitychange',vai);
if(matchMedia('(hover:hover)').matches)cv.parentElement.addEventListener('pointermove',e=>{mx=e.clientX/W*2-1},{passive:true});
return{dia:v=>{alvo=v?1:0;if(calma)dia=alvo;ult=performance.now()-31;vai()}}};
