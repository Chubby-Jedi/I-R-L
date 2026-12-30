// Drawing kit for 320 x 608 layers. Coordinates are template units (160 x 304) and may be fractional;
// every mask, shade and stroke is worked out per output pixel, so nothing is ever scaled from a picture.
export const N=10; // tones per ramp
const R7={skin:'7a3a3e a85a4a cf7f5a e8a274 f6bf92 ffd6ae ffe9cc',hair:'2c1420 47222a 673630 8a4c36 ad6840 cf8c50 edb873',
eye:'1a1f5c 24378c 2f57b4 3f7cda 62a3ec 90caf9 c9e6ff',linen:'5d4660 8c7380 b59c92 d9c6ab ecdfc4 f8f0da fffdf4',leather:'2c141d 4d2627 713c2e 97583a bb7848 d99a5e f7cc90',
gold:'5e2614 95491a cb7a1e eda52c ffcb4e ffe58a fffbdc',blue:'161a52 21327f 2c52b2 3b78d8 5ea4f0 90caf9 d2edff',violet:'1f0f40 381b70 55309e 7649c8 9b6ee6 c09af6 ead6ff',
steel:'20233f 3c4568 5f6d96 8b9bc0 b6c4de dde8f5 ffffff',red:'430c2a 74163a a82840 d84648 f06e5c fb9c80 ffd8c0',green:'0f3029 184e35 28753f 429a4c 6aba5c 9ad67a d8f5b2',
straw:'5a2f1c 8c5226 ba7d35 dca44a efc468 fbdf92 fff6d0',pink:'5a1648 93285f cc4580 ee6fa2 fb9cc0 ffc6d8 fff0f4',teal:'0b2a42 135262 1d8482 38b8a2 6fdcba adf3d2 e8fff2',
denim:'182040 27365f 3d5485 5b78ab 839ec8 aec4e0 e2edf8',night:'120f24 1e1a36 2f294a 473f66 675d86 938aae c9c3d8',orange:'571a1c 94361c cf5c20 f08430 fcae52 ffd284 fff3cc',
ink:'2a1638 2a1638 2a1638 2a1638 2a1638 2a1638 2a1638',white:'fffaf0 fffaf0 fffaf0 fffaf0 fffaf0 fffaf0 fffaf0'};
const names=Object.keys(R7);
export const mix7=(a,n=N)=>Array.from({length:n},(_,i)=>{const p=i*(a.length-1)/(n-1),j=Math.min(a.length-2,p|0),k=p-j;return a[j].map((v,c)=>Math.round(v+(a[j+1][c]-v)*k))});
const fine=r=>r.flatMap((c,i)=>i?[c.map((v,k)=>Math.round((r[i-1][k]+v)/2)),c]:[c]);
export const RGB=Object.fromEntries(names.map(n=>[n,fine(mix7(R7[n].split(' ').map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)))))]));
const pack=c=>(255<<24|c[2]<<16|c[1]<<8|c[0])>>>0,PK=names.map(n=>RGB[n].map(pack)),ID=Object.fromEntries(names.map((n,i)=>[n,i+1]));
let W,H=608,OFF,A,S,WANT=null,MUTE=false;
// part('tail') says what the next strokes belong to. With only('tail') everything else is left out, so a moving part gets a picture of its own.
export const only=n=>{WANT=n;MUTE=false},part=n=>{MUTE=WANT!==null&&WANT!==n};
export function begin(wide){W=wide?512:320;OFF=wide?48:0;A=new Uint8Array(W*H);S=new Float32Array(W*H)}
export function end(){const o=new Uint32Array(W*H);for(let i=0;i<o.length;i++)if(A[i])o[i]=PK[A[i]-1][Math.max(0,Math.min(N*2-2,Math.round(S[i]*2)))];return{w:W,h:H,px:o}}
// ---- shapes: each is {m(x,y), b:[x0,y0,x1,y1]} in template units
const box=v=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of v){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return[a,b,c,d]};
export const spline=(v,open,n=10)=>{const q=[],L=v.length;for(let i=0;i<(open?L-1:L);i++){const g=j=>open?v[Math.max(0,Math.min(L-1,j))]:v[(j+L)%L],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);for(let s=0;s<n;s++){const t=s/n,h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}}if(open)q.push(v[L-1]);return q};
const inside=q=>(x,y)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r};
export const poly=v=>({m:inside(v),b:box(v)});           // straight corners
export const blob=v=>{const q=spline(v);return{m:inside(q),b:box(q)}}; // smooth outline
export const oval=(x,y,a,b=a,rot=0)=>{const c=Math.cos(rot),s=Math.sin(rot),r=Math.max(a,b);return{m:(X,Y)=>{const u=(X-x)*c+(Y-y)*s,v=(Y-y)*c-(X-x)*s;return u*u/a/a+v*v/b/b<=1},b:[x-r,y-r,x+r,y+r]}};
const toLine=(q,x,y)=>{let best=1e9,at=0;for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],e=b[0]-a[0],g=b[1]-a[1],l=e*e+g*g||1e-9;let t=((x-a[0])*e+(y-a[1])*g)/l;t=t<0?0:t>1?1:t;const d=(x-a[0]-e*t)**2+(y-a[1]-g*t)**2;if(d<best){best=d;at=(i-1+t)/(q.length-1)}}return[Math.sqrt(best),at]};
export const tube=(v,r,straight)=>{const q=straight?v:spline(v,true),f=typeof r=='function'?r:()=>r,R=Math.max(...Array.from({length:21},(_,i)=>f(i/20))),b=box(q);return{m:(x,y)=>{const[d,t]=toLine(q,x,y);return d<=f(t)},b:[b[0]-R,b[1]-R,b[2]+R,b[3]+R]}};
export const limb=(...c)=>{const g=c.map(([a,b,p,c2,d,q])=>{const e=c2-a,h=d-b,l=e*e+h*h||1;return(x,y)=>{let t=((x-a)*e+(y-b)*h)/l;t=t<0?0:t>1?1:t;const r=p+(q-p)*t;return(x-a-e*t)**2+(y-b-h*t)**2<=r*r}});return{m:(x,y)=>g.some(f=>f(x,y)),b:box(c.flatMap(q=>[[q[0]-q[2],q[1]-q[2]],[q[0]+q[2],q[1]+q[2]],[q[3]-q[5],q[4]-q[5]],[q[3]+q[5],q[4]+q[5]]]))}};
export const join=(...s)=>({m:(x,y)=>s.some(k=>k.m(x,y)),b:box(s.flatMap(k=>[[k.b[0],k.b[1]],[k.b[2],k.b[3]]]))});
export const cut=(s,...t)=>({m:(x,y)=>s.m(x,y)&&!t.some(k=>k.m(x,y)),b:s.b});
export const meet=(s,t)=>({m:(x,y)=>s.m(x,y)&&t.m(x,y),b:s.b});
const FLIP=Symbol.for('flip');
export const flip=v=>v?.m?{m:(x,y)=>v.m(160-x,y),b:[160-v.b[2],v.b[1],160-v.b[0],v.b[3]]}:typeof v[0]=='number'?[160-v[0],v[1]]:v.map(flip);
export const both=f=>{f(v=>v,1);f(flip,-1)};
// ---- light: upper left. Each material answers it in its own way
const ln3=Math.hypot(.55,.72,.62),Lx=-.55/ln3,Ly=-.72/ln3,Lz=.62/ln3,hl=Math.hypot(Lx,Ly,Lz+1);
const env=[[-1,.5],[-.7,.4],[-.45,.12],[-.15,.2],[0,.46],[.2,.6],[.42,.95],[.62,1],[.8,.7],[1,.82]];
const lerp=(t,d)=>{for(let i=1;i<t.length;i++)if(d<=t[i][0]){const a=t[i-1],b=t[i];return a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0])}return t[t.length-1][1]};
const MAT={
 cloth:(x,y,z,d)=>.165+.82*d+.14*Math.max(0,x*.85+y*.25-.45),
 skin:(x,y,z,d)=>.245+.74*d+.2*Math.max(0,x*.85+y*.25-.5),
 hair:(x,y,z,d,s)=>.08+.72*d+.35*s**6+.14*Math.max(0,x-.5),
 leather:(x,y,z,d,s)=>.08+.68*d+.5*s**14+.12*Math.max(0,x*.85+y*.25-.5),
 satin:(x,y,z,d,s)=>.04+.66*d+.5*s**7+.2*Math.max(0,x*.85+y*.25-.45),
 metal:(x,y,z,d,s)=>.3*d+.62*lerp(env,-(2*z*y*.85+2*z*x*.5))+.35*s**22,
 glow:(x,y,z)=>.25+.75*z,
 flat:()=>.55};
function dt(M,w,h,want){// distance to the nearest pixel where M==want, exact enough: two pass vector
  const X=new Int16Array(w*h).fill(9999),Y=new Int16Array(w*h).fill(9999);for(let i=0;i<w*h;i++)if(M[i]==want)X[i]=Y[i]=0;
  const t=(i,j,dx,dy)=>{const a=X[j]+dx,b=Y[j]+dy;if(X[j]<9000&&a*a+b*b<X[i]*X[i]+Y[i]*Y[i]){X[i]=a;Y[i]=b}};
  for(let y=0;y<h;y++){for(let x=0;x<w;x++){const i=y*w+x;if(y){t(i,i-w,0,1);if(x)t(i,i-w-1,1,1);if(x<w-1)t(i,i-w+1,-1,1)}if(x)t(i,i-1,1,0)}for(let x=w-2;x>=0;x--)t(y*w+x,y*w+x+1,-1,0)}
  for(let y=h-1;y>=0;y--){for(let x=w-1;x>=0;x--){const i=y*w+x;if(y<h-1){t(i,i+w,0,-1);if(x)t(i,i+w-1,1,-1);if(x<w-1)t(i,i+w+1,-1,-1)}if(x<w-1)t(i,i+1,-1,0)}for(let x=1;x<w;x++)t(y*w+x,y*w+x-1,1,0)}
  const o=new Float32Array(w*h);for(let i=0;i<w*h;i++)o[i]=Math.hypot(X[i],Y[i]);return o}
export const hash=(x,y=0)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
// draw(shape, ramp, options)
//  mat  material   r  roundness in units   lo,hi  tone range   folds [[path,width,height]]   tex (x,y,tone)=>change, in output pixels
//  ol   outline px outside   sh  cast shadow px on what lies below   on  paint only over existing paint   g  brighter or darker
export function draw(s,ramp,{mat='cloth',r=14,lo=.6,hi=8.6,folds=[],tex,ol=2,sh=5,on=false,g=0,soft=3,clean=1,edge=1}={}){
  if(MUTE)return;
  if(ramp=='red'&&mat=='cloth')g-=.15; // reds stay crimson instead of drifting to coral
  const pad=8,x0=Math.floor((s.b[0]+OFF)*2)-pad,y0=Math.floor(s.b[1]*2)-pad,w=Math.ceil((s.b[2]+OFF)*2)+pad-x0,h=Math.ceil(s.b[3]*2)+pad-y0,M=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x+x0,Y=y+y0;if(s.m((X+.5)/2-OFF,(Y+.5)/2)&&!(on&&(X<0||Y<0||X>=W||Y>=H||!A[Y*W+X])))M[y*w+x]=1}
  const din=dt(M,w,h,0),R=r*2;let z=new Float32Array(w*h);
  for(let i=0;i<w*h;i++)if(M[i]){const e=R-Math.min(R,din[i]);z[i]=Math.sqrt(R*R-e*e)}
  const br=1+(soft>4);for(let k=0;k<soft;k++){for(const st of[1,w]){const b=z.slice();for(let i=br*w+br;i<w*h-br*w-br;i++)if(M[i]){let t=0;for(let j=-br;j<=br;j++)t+=b[i+j*st];z[i]=t/(2*br+1)}}}
  for(const[p,wd,ht]of folds){const q=spline(p,true,6);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(M[y*w+x]){const[d,t]=toLine(q,(x+x0+.5)/2-OFF,(y+y0+.5)/2);if(d<wd*3)z[y*w+x]+=ht*2*Math.exp(-((d/wd)**2))*Math.min(1,4*Math.min(t,1-t)+.15)}}
  const T=new Float32Array(w*h),f=MAT[mat];
  for(let i=2*w+2;i<w*h-2*w-2;i++)if(M[i]){const gx=(z[i+1]+z[i+2]-z[i-1]-z[i-2])/6,gy=(z[i+w]+z[i+2*w]-z[i-w]-z[i-2*w])/6,l=Math.hypot(gx,gy,1),nx=-gx/l,ny=-gy/l,nz=1/l,d=Math.max(0,nx*Lx+ny*Ly+nz*Lz),sp=Math.max(0,(nx*Lx+ny*Ly+nz*(Lz+1))/hl);
    {const e=din[i],back=Math.max(0,nx*.62+ny*.5)*(e>2&&e<9?1-Math.abs(e-5)/4:0);T[i]=Math.round(2*(lo+(hi-lo)*Math.max(0,Math.min(1.05,f(nx,ny,nz,d,sp)+g))+back*1.9))/2}}
  for(let k=0;k<clean;k++){const b=T.slice();for(let i=w+1;i<w*h-w-1;i++)if(M[i]){let n=0,c={};for(const j of[-w-1,-w,-w+1,-1,1,w-1,w,w+1])if(M[i+j]){n++;c[b[i+j]]=(c[b[i+j]]||0)+1}for(const v in c)if(c[v]>=5)T[i]=+v}}
  const dout=ol||sh?dt(M,w,h,1):null,id=ID[ramp];
  // shadow and outline go down first, then the shape itself
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,X=x+x0,Y=y+y0;if(M[i]||X<0||Y<0||X>=W||Y>=H)continue;const o=Y*W+X;
    if(A[o]){if(A[o]>=ID.ink)continue;let k=0;if(sh)for(let j=1;j<=sh;j++){const a=x-Math.round(j*.5),b=y-j;if(a>=0&&b>=0&&M[b*w+a]){k=j<=sh*.6?2:1;break}}
      if(ol&&dout[i]<=1.01)S[o]=Math.min(S[o]-4,1);else if(ol>1&&dout[i]<=1.5)S[o]=Math.min(S[o]-2,3);else S[o]=Math.max(0,S[o]-k)}
    else if(ol&&!on&&dout[i]<=ol+.05){if(dout[i]<=1.01&&ol>1&&ramp!='white'&&ramp!='linen'){A[o]=id;S[o]=.5}else{A[o]=ID.ink;S[o]=0}}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,X=x+x0,Y=y+y0;if(!M[i]||X<0||Y<0||X>=W||Y>=H)continue;const o=Y*W+X;let t=T[i];if(tex)t+=tex(X-OFF*2,Y,t)||0;if(mat=='cloth'&&w>26&&ramp!='skin')t+=((X+Y*3)%4<1?.5:0)-((X*3+Y)%4<1?.5:0)+(hash(X>>2,Y>>3)-.5)*.5;if(mat=='leather'&&w>26)t+=(hash(X>>1,Y>>1)>.86?-.6:0)+(hash(X>>3,Y>>2)-.5)*.6;
    if(edge&&din[i]<=1&&ol){const lit=!M[i-1]||!M[i-w];t+=lit&&M[i+1]&&M[i+w]?edge*.6:-edge*1.4}A[o]=id;S[o]=Math.max(0,Math.min(N-1,t))}
  return{M,din,x0,y0,w,h,id};
}
export const nudge=d=>{OFF+=d};
export const raw=()=>({A,S,W,H,OFF,ID,names});
const each=(b,f)=>{if(MUTE)return;for(let y=Math.max(0,Math.floor(b[1]*2)-3);y<=Math.min(H-1,Math.ceil(b[3]*2)+3);y++)for(let x=Math.max(0,Math.floor((b[0]+OFF)*2)-3);x<=Math.min(W-1,Math.ceil((b[2]+OFF)*2)+3);x++)f(x,y,y*W+x,(x+.5)/2-OFF,(y+.5)/2)};
// flat fill, one tone or one tone per pixel
export const fill=(s,ramp,t,{on=false,within}={})=>each(s.b,(x,y,o,u,v)=>{if(s.m(u,v)&&(!on||A[o])&&(!within||within.m(u,v))){A[o]=ID[ramp];S[o]=typeof t=='function'?t(u,v,x,y):t}});
// change the tone of what is already there
export const shade=(s,d)=>each(s.b,(x,y,o,u,v)=>{if(A[o]&&A[o]<ID.ink&&s.m(u,v)){S[o]=Math.max(0,Math.min(N-1,S[o]+(typeof d=='function'?d(u,v,x,y):d)))}});
// a stroke w output pixels wide. c=[ramp,tone] paints, a number darkens or lightens what is there
export function line(p,c,w=2,{taper=0,free=false,straight=false,dx=0,dy=0,within}={}){const q=(straight?p:spline(p,true)).map(([x,y])=>[x+dx/2,y+dy/2]),b=box(q);each([b[0]-w,b[1]-w,b[2]+w,b[3]+w],(x,y,o,u,v)=>{const[d,t]=toLine(q,u,v),k=taper==1?1-t:taper==2?Math.sin(Math.PI*Math.min(1,Math.max(0,t)))**.7:taper==3?t:1;if(d*2>Math.max(.55,w/2*k)||(!free&&!A[o])||(within&&!within.m(u,v)))return;if(Array.isArray(c)){A[o]=ID[c[0]];S[o]=c[1]}else if(A[o]<ID.ink)S[o]=Math.max(0,Math.min(N-1,S[o]+c))})}
export const lines=(ps,c,w,o)=>ps.forEach(p=>line(p,c,w,o));
// a cut line: dark groove with a lit lower lip
export const groove=(p,{w=2,d=-3,u=2,...o}={})=>{line(p,u,Math.max(1,w*.7),{...o,dx:1.4,dy:1.6});line(p,d,w,o)};
export const seam=(p,ramp='linen',t=7,{gap=6,len=4,...o}={})=>{const q=spline(p,true,30);let run=0;for(let i=1;i<q.length;i++){const l=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])*2;if(run%(gap+len)<len)line([q[i-1],q[i]],[ramp,t],1.2,{straight:true,...o});run+=l}};
export const between=(a,b,n,f)=>{for(let i=0;i<n;i++){const k=n>1?i/(n-1):.5;f(a.map(([x,y],j)=>[x+(b[j][0]-x)*k,y+(b[j][1]-y)*k]),k,i)}};
export const strands=(a,b,n,{seed=1,s=[-1,1],w=1.4,...o}={})=>between(a,b,n,(p,k,i)=>{const h=hash(i,seed),q=spline(p,true,8),c=Math.floor(h*.35*q.length),e=Math.ceil((1-hash(i+9,seed)*.35)*q.length);line(q.slice(c,e),s[i%s.length],w*(.7+h*.6),{taper:2,straight:true,...o})});
export const sparkle=(x,y,r,ramp='white',t=9)=>{if(MUTE)return;const u=Math.round((x+OFF)*2),v=Math.round(y*2),n=Math.round(r*2),put=(a,b)=>{if(a>=0&&b>=0&&a<W&&b<H){A[b*W+a]=ID[ramp];S[b*W+a]=t}};for(let i=-n;i<=n;i++){const k=Math.max(0,Math.round((n-Math.abs(i))**1.6/n**1.6*n*.32));for(let j=-k;j<=k;j++){put(u+i,v+j);put(u+j,v+i)}}};
// a cut stone. shape 'd' diamond, 'o' oval
export function gem(x,y,a,b,ramp,{kind='d',ol=2,sh=3,set}={}){const D=(u,v)=>kind=='d'?Math.abs(u)+Math.abs(v):Math.hypot(u,v),sH=k=>({m:(X,Y)=>D((X-x)/(a+k),(Y-y)/(b+k))<=1,b:[x-a-k,y-b-k,x+a+k,y+b+k]});if(set)draw(sH(set[1]),set[0],{mat:'metal',r:3,ol,sh});
  draw(sH(0),ramp,{r:4,ol:set?1:ol,sh:set?0:sh});fill(sH(0),ramp,(X,Y)=>{const u=(X-x)/a,v=(Y-y)/b,q=D(u,v);if(q<.42)return u+v<-.12?8:u+v<.12?6.5:5;const n=Math.floor((Math.atan2(v,u)+Math.PI)/(Math.PI/4)+(kind=='d'?0:.5))%8;return[7,8.4,7,5,3,1.6,2.4,4.4][n]-(q>.88?1.4:0)});
  fill(oval(x-a*.34,y-b*.36,Math.max(.6,a*.15),Math.max(.6,b*.17)),'white',9)}
export const at=(x,y)=>{const o=Math.round(y*2)*W+Math.round((x+OFF)*2);return A[o]?[names[A[o]-1],S[o]]:null};
export const pixels=(b,f)=>each(b,(x,y,o,u,v)=>{const c=f(u,v,x-OFF*2,y,A[o]?names[A[o]-1]:null,S[o]);if(c){A[o]=ID[c[0]];S[o]=c[1]}});
export const place=(x,y,a,v)=>v.map(([p,q])=>[x+p*Math.cos(a)-q*Math.sin(a),y+p*Math.sin(a)+q*Math.cos(a)]);
