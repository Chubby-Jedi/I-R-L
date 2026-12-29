// Runs an original drawing program at 320 x 608. The program's shapes are exact geometry, so each mask, stroke and
// stud is worked out again per output pixel, lit by its material, then given stitching, engraving and trim.
import {draw,poly,oval,tube,limb,fill,line,groove,gem as cutGem,sparkle,raw,hash,spline,place,blob} from './kit.mjs';
import {readFileSync} from 'fs';
const TAU=Math.PI*2,SRC=new URL('./src/',import.meta.url).pathname,cl=(v,a=0,b=9)=>Math.max(a,Math.min(b,v));
const M2={};for(const n of Object.getOwnPropertyNames(Math))M2[n]=Math[n];M2.round=v=>Math.round(v*2)/2;
const col=c=>{if(c==null)return null;const i=c.indexOf('.');return i<0?[c,c=='ink'?0:9]:[c.slice(0,i),parseFloat(c.slice(i+1))*1.5]};
const METAL=new Set(['gold','steel']);
export function port(src,frame,wide,meta={}){
 const {slot='',rank=0,id='',t=0,cfg={}}=meta,W=wide?256:160,G=(W-160)/2,abs=wide&&!/\bG\b/.test(src)?48:0;
 const accent=/'gold/.test(src)?'gold':'steel';
 // ---- light
 const matOf=(r,w,h)=>cfg.mat?.[r]??(slot=='pet'&&METAL.has(r)&&!cfg.metal?'satin':r=='skin'?'skin':r=='hair'?'hair':METAL.has(r)?'metal':slot=='pet'?'cloth':r=='leather'?'leather':(slot=='held'||slot=='face'||slot=='neck')?'satin':Math.max(w,h)<13?'satin':'cloth');
 const folds=(b,mat)=>{const[x0,y0,x1,y1]=b,w=x1-x0,h=y1-y0,c=(x0+x1)/2,out=[],f=(p,wd,ht)=>out.push([p,wd,ht]);if(mat!='cloth'||cfg.nofold)return out;
  if(slot=='shirt'||slot=='jacket'){
   if(w>44&&y0<130&&y1>165&&x0<60&&x1>100){for(const s of[1,-1]){const m=v=>v.map(([x,y])=>[80+(x-80)*s,y]);f(m([[56,140],[63,150],[61,164]]),3,1);f(m([[57,172],[68,166],[79,168]]),2.4,.9);f(m([[58,166],[67,161],[76,163]]),2.2,-.9)}f([[70,138],[73,152],[71,166]],3,.7);if(y1>215)for(const[x,x1_]of[[60,54],[70,67],[90,93],[100,106]])f([[x,186],[(x+x1_)/2-1,(186+y1)/2],[x1_,y1-4]],3,1.5)}
   else if(y0>165&&w>40&&h>18){const n=h>50?5:4;for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,x=80+u*w*.2;f([[x,y0+6],[80+u*w*.3,(y0+y1)/2],[80+u*w*.4,y1-3]],h>50?3.2:2.2,h>50?1.8:.9)}}
   else if(w<42&&h>26&&y0<150&&c<60||w<42&&h>26&&y0<150&&c>100){const s=c<80?1:-1,m=v=>v.map(([x,y])=>[80+(x-80)*s,y]);f(m([[36,146],[45,152],[53,150]]),2.2,-1.1);f(m([[35,142],[45,147],[54,145]]),2.4,1);f(m([[28,160],[37,166],[50,162]]),2.2,-1.3);f(m([[29,155],[38,160],[50,157]]),2.4,1.1);if(y1>185)f(m([[27,170],[36,175],[47,171]]),2.2,1)}}
  if(slot=='pants'){if(w<46&&h>48){const s=c<80?1:-1,m=v=>v.map(([x,y])=>[80+(x-80)*s,y]);for(const q of[[[[50,203],[57,208],[67,210]],2.2,-1.1],[[[52,199],[60,204],[70,205]],2.4,.9],[[[56,214],[54,226],[56,236]],3,.7]])f(m(q[0]),q[1],q[2]);if(y1>250)for(const q of[[[[50,240],[57,244],[70,241]],2,-1.2],[[[53,236],[61,239],[72,236]],2.4,1],[[[54,247],[62,250],[74,246]],2,.8],[[[51,268],[60,271],[74,267]],2,-1],[[[66,254],[64,264],[66,272]],2.6,.7]])f(m(q[0]),q[1],q[2])}
   else if(w>50&&h>26){const n=Math.round(w/12);for(let i=0;i<n;i++){const u=(i+.5)/n*2-1;f([[c+u*w*.28,y0+5],[c+u*w*.38,(y0+y1)/2],[c+u*w*.45,y1-3]],2.8,h>50?2:1.4)}}}
  if(slot=='back'&&w>60&&h>90){const n=Math.round(w/13);for(let i=0;i<n;i++){const u=(i+.5)/n*2-1;f([[80+u*w*.17,y0+12],[80+u*w*.34,(y0+y1)/2],[80+u*w*.44,y1-4]],3.6,2.4);f([[80+(u+1/n)*w*.18,y0+16],[80+(u+1/n)*w*.35,(y0+y1)/2],[80+(u+1/n)*w*.45,y1-4]],2,-2.2)}}
  return out};
 // ---- finish: what the piece is made of, and how much work went into it
 const ring=(F,a,b,fn)=>{const{A,S,W:cw,H}=raw();for(let y=0;y<F.h;y++)for(let x=0;x<F.w;x++){const i=y*F.w+x;if(!F.M[i]||F.din[i]<a||F.din[i]>=b)continue;const X=x+F.x0,Y=y+F.y0;if(X<0||Y<0||X>=cw||Y>=H)continue;const o=Y*cw+X;if(A[o]==F.id)fn(o,X,Y,F.din[i],A,S)}};
 const beads=(F,d,gap,ramp)=>{const pts=[];ring(F,d,d+1,(o,X,Y)=>{if(pts.every(([a,b])=>(a-X)**2+(b-Y)**2>=gap*gap))pts.push([X,Y])});const{A,S,W:cw,ID,H}=raw();for(const[x,y]of pts)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const q=Math.hypot(i,j);if(q>2.3)continue;const X=x+i,Y=y+j;if(X<0||Y<0||X>=cw||Y>=H)continue;const o=Y*cw+X;if(q>1.5)S[o]=Math.min(S[o],A[o]==F.id?Math.max(0,S[o]-3):S[o]);else{A[o]=ID[ramp];S[o]=i+j<0?9:i+j>1?4:7}}};
 const damask=(X,Y,s)=>{const u=((X/s+(Math.floor(Y/s)%2)*.5)%1+1)%1-.5,v=((Y/s)%1+1)%1-.5,r=Math.hypot(u,v*.8),a=Math.atan2(v,u);const k=.3+.1*Math.cos(4*a);return r<.09?1:r<.16?0:r<k?(r>k-.09||Math.abs(Math.sin(2*a))<.16?1:0):0};
 const scroll=(X,Y,s)=>{const cx=Math.floor(X/s),cy=Math.floor(Y/s),d=(cx+cy)%2?1:-1,u=(X/s-cx-.5)*d,v=Y/s-cy-.5,r=Math.hypot(u,v),a=Math.atan2(v,u);const q=((a/TAU+r*2.6)%1+1)%1;return r<.47&&r>.05&&q<.17/(r+.16)*.5};
 const finish=(F,ramp,mat,w,h,ol)=>{if(ramp=='ink'||ramp=='white'||cfg.plain||slot=='look'||slot=='aura')return;const big=Math.min(w,h),worn=['shirt','jacket','pants','gloves','shoes','back','hat','neck'].includes(slot);
  if(mat=='metal'){
   if(big>9)ring(F,4,5,(o,X,Y,d,A,S)=>{S[o]=cl(S[o]-2.6)}),ring(F,5,6,(o,X,Y,d,A,S)=>{S[o]=cl(S[o]+1.6)});
   if(rank>=2&&big>=17)ring(F,8,99,(o,X,Y,d,A,S)=>{if(scroll(X,Y,rank>=4?17:21))S[o]=cl(S[o]-2.7);else if(scroll(X-1,Y-1,rank>=4?17:21))S[o]=cl(S[o]+1.5)});
   if(rank>=3&&big>=15)beads(F,6,rank>=4?11:15,ramp);
   return}
  if(!worn||ramp=='skin'||ramp=='hair'||mat=='satin'&&big<9)return;
  if(big>11&&ol){const at=rank>=2?9:5;
   if(rank>=2)ring(F,4,6,(o,X,Y,d,A,S)=>{const{ID}=raw();if(rank>=3&&accent!=ramp){A[o]=ID[accent];S[o]=cl(S[o]*.5+(d<5?4.2:2.6)+((X+Y)%5==0?-1.6:0))}else S[o]=cl(S[o]+(d<5?2:-1.6))});
   ring(F,at,at+1.1,(o,X,Y,d,A,S)=>{if((X+Y*2)%7<4)S[o]=cl(S[o]+1.7);else S[o]=cl(S[o]-1)})}
  if(rank>=3&&big>=20&&mat=='cloth')ring(F,12,999,(o,X,Y,d,A,S)=>{if(damask(X,Y,rank>=4?22:26))S[o]=cl(S[o]+(rank>=4?1.5:1.1))});
  if(rank>=4&&big>=16)beads(F,7,rank>=5?10:13,accent)};
 const tex=(ramp,mat)=>cfg.tex?.[ramp]??cfg.tex?.all??(slot=='pet'&&mat=='cloth'?(X,Y,t)=>{const n=hash((X+Y*.4)>>1,(Y-X*.3)/5|0);return n>.86?1.2:n<.13?-1.2:0}:mat=='hair'&&slot=='look'?(X,Y)=>{const n=hash(X>>1,(Y+(X>>1)*7)/41|0);return n>.86?.7:n<.14?-.7:0}:mat=='leather'?(X,Y,t)=>hash(X>>1,Y>>1)>.95&&t>2?-1:0:mat=='cloth'?(X,Y,t)=>rank>=3?0:t>1.5&&hash(X>>2,Y)>.965?-1:0:undefined);
 const D=(m,r,bx,{R=14,l=0,h=6,o=2,g=0,s=3}={})=>{const pad=cfg.pad??0,b=[bx[0]-1-abs,bx[1]-1-pad,bx[2]+1-abs,bx[3]+1];
  // the true extent, so folds and trim know the real size
  let a=1e9,c=1e9,e=-1e9,f=-1e9;for(let y=b[1];y<=b[3];y+=1.5)for(let x=b[0];x<=b[2];x+=1.5)if(m(x+abs,y)){if(x<a)a=x;if(x>e)e=x;if(y<c)c=y;if(y>f)f=y}if(a>e)return;
  const w=e-a,ht=f-c,mat=matOf(r,w,ht),F=draw({m:(x,y)=>m(x+abs,y),b},r,{mat,r:Math.max(2,R*.95),lo:cl(l*1.45+(mat=='metal'?.2:.6)),hi:cl(h*1.44+.1,0,r=='night'&&mat=='satin'?6.4:9),ol:o>=2?2:o?1.45:0,sh:o?(Math.min(w,ht)<8?3:5):2,g:g*.7+(METAL.has(r)?.03:0),soft:s<2?1:Math.min(8,s+2),folds:folds([a,c,e,f],mat),tex:tex(r,mat)});
  finish(F,r,mat,w,ht,o)};
 // ---- pen
 const px=p=>p.map(([x,y])=>[x+.5-G,y+.5]);const got=new Map();
 const inScreen=(X,Y,w,H)=>X>=0&&Y>=0&&X<w&&Y<H;
 const cell=(x,y,c,keep)=>{const{A,S,W:cw,H,ID}=raw(),q=col(c),X=Math.round(x*2),Y=Math.round(y*2);for(let j=0;j<2;j++)for(let i=0;i<2;i++){if(!inScreen(X+i,Y+j,cw,H))continue;const o=(Y+j)*cw+X+i;if(!q){A[o]=0;S[o]=0;continue}if(keep!=null&&A[o]&&A[o]<ID.ink){A[o]=ID[q[0]];S[o]=cl(S[o]+q[1]-keep)}else{A[o]=ID[q[0]];S[o]=q[1]}}};
 const put=(x,y,c)=>{const k=got.get(Math.round(y)*W+Math.round(x));cell(x,y,c,k)};
 const stroke=(p,c,straight,w=1.9)=>{const q=col(c);if(!q)return;if(slot=='look'&&q[0]=='hair'&&!straight){const s=q[1]>4?1:-1;line(p,1.6*s-(s<0?1:0),2,{taper:2});for(const[o,d]of[[1.5,.9],[-1.6,-1],[3,-1.3],[-3.2,.9],[4.6,-.9],[-4.7,-1.1]])line(p.map(([x,y],i)=>[x+o*.8,y+o*(i==p.length-1?.3:.55)]),d,1.4,{taper:2});return}if(q[1]<=1.6&&q[0]!='ink'&&!straight&&slot!='look')groove(p,{w,d:q[1]<1?-4:-3,u:1.4,taper:2});else line(p,q[0]=='ink'?['ink',0]:[q[0],q[1]],w,{straight,free:true})};
 const lit=(b,t,q)=>(x,y)=>{const u=((x-b[0])/(b[2]-b[0]||1)+(y-b[1])/(b[3]-b[1]||1))/2;return cl(t+(q=='ink'||q=='white'?0:u<.3?1:u>.72?-1.1:0))};
 const shape=(s,c)=>{const q=col(c);if(!q){const{A,S}=raw();for(let i=0;i<A.length;i++)if(A[i]){const cw=raw().W,x=(i%cw+.5)/2-G,y=((i/cw|0)+.5)/2;if(s.m(x,y))A[i]=S[i]=0}return}fill(s,q[0],lit(s.b,q[1],q[0]))};
 const k={rect(a,b,c,d,q){if(a<=0&&b<=0&&c>=W-1&&d>=303){const{A,S}=raw();A.fill(0);S.fill(0);got.clear();return}const x0=Math.min(a,c)-G,y0=Math.min(b,d),x1=Math.max(a,c)+1-G,y1=Math.max(b,d)+1;shape({m:(x,y)=>x>=x0&&x<x1&&y>=y0&&y<y1,b:[x0,y0,x1,y1]},q)},
  disc(x,y,r,q){const s=oval(x+.5-G,y+.5,r+.45),c=col(q);if(r<1||!c||c[0]=='ink'||c[0]=='white')return shape(s,q);fill(s,c[0],(u,v)=>{const a=(u-x-.5+G)/(r+.5),b=(v-y-.5)/(r+.5),d=-a*.6-b*.75;return cl(c[1]+(Math.hypot(a+.35,b+.4)<.28&&r>2?2.4:d>.45?1:d<-.45?-1.4:0))})},
  ellipse(a,b,c,d,q,o){const x=(a+c+1)/2-G,y=(b+d+1)/2,rx=Math.abs(c-a)/2+.5,ry=Math.abs(d-b)/2+.5;if(o?.filled)return shape(oval(x,y,Math.max(.6,rx),Math.max(.6,ry)),q);const C=col(q);line(Array.from({length:73},(_,i)=>[x+(rx-.5)*Math.cos(i/72*TAU),y+(ry-.5)*Math.sin(i/72*TAU)]),[C[0],C[1]],2,{straight:true,free:true})},
  polygon(v,q,o){const p=px(v);if(o?.filled)shape(poly(p),q);const c=col(q);if(c)line([...p,p[0]],[c[0],c[1]],o?.filled&&c[0]=='ink'?2:1,{straight:true,free:true})},
  curve(p,c){stroke(px(p),c)},line(a,b,c,d,q){stroke(px([[a,b],[c,d]]),q,true,1.8)},
  px:put,points(l,c){for(const[x,y]of l)put(x,y,c)},
  get(x,y){x=Math.round(x);y=Math.round(y);const{A,S,W:cw,H,names}=raw();if(!inScreen(x*2,y*2,cw,H))return null;const o=y*2*cw+x*2;if(!A[o])return null;const t=Math.round(S[o]/1.5);got.set(y*W+x,t*1.5);const n=names[A[o]-1];return n=='ink'||n=='white'?n:n+'.'+t},
  shift(){},replace(){}};
 const SM=src.match(/const star=[^;]*?80\+\(x-80\)\*(\.\d+)/),MIR=/const star=\(x,y,r,c\)=>\{for\(const X of\[x,159-x\]\)/.test(src),SQt=src.match(/SQ=(\{[^}]*\}\[F\]|\.\d+)/),SQ=SQt?(SQt[1][0]=='.'?+SQt[1]:({9:1,11:.76,13:.76,14:.78})[frame]??1):1;
 const X={D,star:(x,y,r,c='white',again)=>{if(MIR&&!again)X.star(159-x,y,r,c,1);if(SM)x=80+(x-80)*SM[1];const q=col(c);sparkle(x+.5-(X.starAbs?G:0),y+.5,r+.6,q[0],q[0]=='white'?9:q[1]);if(r>2&&q[0]!='white')sparkle(x+.5-(X.starAbs?G:0),y+.5,r*.45,'white',9)},
  dye(t,from,to,x0,y0,x1,y1,by=0){const{A,S,W:cw,H,ID}=raw();for(let Y=Math.max(0,y0*2);Y<Math.min(H,y1*2);Y++)for(let Q=Math.max(0,(x0+G)*2);Q<Math.min(cw,(x1+G)*2);Q++){const o=Y*cw+Q;if(A[o]!=ID[from])continue;const x=(Q)/2-G,y=Y/2;if(!t(x,y))continue;if(to==='null'||to==null){A[o]=S[o]=0;continue}A[o]=ID[to];S[o]=cl(S[o]+by*1.5);const edge=!t(x-.5,y)||!t(x,y-.5)?1:!t(x+.5,y)||!t(x,y+.5)?-2:0;if(edge)S[o]=cl(S[o]+edge)}},
  arc(p,r,q=8,h=6){const{A,W:cw,ID}=raw();for(let y=p[1];y<p[3];y+=h/1.5)for(let x=p[0]+((Math.round((y-p[1])/(h/1.5)))%2)*q/2/1.5;x<p[2];x+=q/1.5){const o=Math.round((y+1)*2)*cw+Math.round((x+G)*2);if(A[o]!=ID[r])continue;const a=q/3,w={within:{m:(u,v)=>{const i=Math.floor(v*2)*cw+Math.floor((u+G)*2);return A[i]==ID[r]}}};line([[x-a,y],[x-a*.7,y+a*.8],[x,y+a*1.25],[x+a*.7,y+a*.8],[x+a,y]],-2.8,1.6,w);line([[x-a*.55,y+a*.35],[x,y+a*.8]],1.9,1.4,w)}},
  pat(r,x0,y0,x1,y1,dx,dy,cells,by=-2){if(cells.length==7)return X.arc([x0,y0,x1,y1],r,dx,dy);const{A,S,W:cw,H,ID}=raw();for(let y=y0,j=0;y<y1;y+=dy,j++)for(let x=x0+(j%2)*dx/2;x<x1;x+=dx)for(const[a,b]of cells)for(let v=0;v<2;v++)for(let u=0;u<2;u++){const P=Math.round((x+a+G)*2)+u,Q=Math.round((y+b)*2)+v;if(inScreen(P,Q,cw,H)&&A[Q*cw+P]==ID[r])S[Q*cw+P]=cl(S[Q*cw+P]+by*1.4*(u+v==2?.4:1))}},
  furry(m,x0,y0,x1,y1){draw({m:(x,y)=>{const j=(hash(Math.floor(x*2.2),Math.floor(y))-.5)*2.4;return m(x+j*.4,y+j)},b:[x0,y0,x1,y1]},'hair',{mat:'hair',r:7,lo:.6,hi:7,sh:3,ol:1.45,tex:(X,Y)=>{const n=hash((X+(X<160?-1:1)*Y*.25)>>1,Y/7|0);return n>.7?1.3:n<.3?-1.3:0}})},
  gem:(x,y,a,b,r)=>cutGem(x,y,a,b,r,{}),gemO:(x,y,r,c)=>cutGem(x+.5,y+.5,r-1.6,r-1.6,c,{kind:'o',set:['gold',2]}),
  eye(x,y,r=4,c='night.1'){const q=col(c);fill(oval(x+.5,y+.5,r+1.3,r+1.5),'ink',0);fill(oval(x+.5,y+1,r-.2,r),q[0],(u,v)=>cl(q[1]+(v-y)/r*2.4+.4));if(q[1]>2)fill(oval(x+.5,y+1,r*.42,r*.62),'ink',0);fill(oval(x+.5-r*.35,y-r*.3,r*.34,r*.36),'white',9);fill(oval(x+1+r*.4,y+r*.55,r*.18,r*.18),'white',9)},
  fe(x,y,a,len,w,r,o={}){for(const s of[1,-1]){const at=(p)=>place(x,y,a,p).map(([u,v])=>[s>0?80+(u-80)*SQ:80-(u-80)*SQ,v]),F=blob(at([[0,-w*.6],[len*.5,-w],[len*.88,-w*.7],[len,0],[len*.85,w*.7],[len*.5,w],[0,w*.6]]));draw(F,r,{mat:'satin',r:w*1.5,lo:cl((o.l??0)*1.45+.6),hi:cl((o.h??6)*1.44),sh:4,ol:1.6});
   for(let i=0;i<Math.floor(len/3);i++){const u=len*.18+i*2.9;if(u>len*.93)break;line(at([[u,0],[u+w*.7,-w*.9]]),i%3==1?-1.8:-.8,1.1,{within:F});line(at([[u,.3],[u+w*.7,w*.9]]),i%4==2?-1.9:-.9,1.1,{within:F})}line(at([[0,0],[len*.55,.3],[len*.93,0]]),[r,8.6],1.7,{taper:1});if(rank>=3)line(at([[len*.8,-w*.75],[len*.97,0],[len*.8,w*.75]]),1.8,1.6,{within:F})}},
  annulus(r,w,c,x=128,y=112){x-=G-.5;y+=.5;const R=r+.5,I=r-w+.2,m={m:(u,v)=>{const d=Math.hypot(u-x,v-y);return d<=R&&d>=I},b:[x-R,y-R,x+R,y+R]};draw(m,c,{mat:'metal',r:Math.max(1.6,w*.55),soft:2,sh:3,ol:2,hi:9});
   if(w>=7)for(let i=0,n=Math.round(r*.9);i<n;i++){const a=i/n*TAU,p=(I+R)/2,q=w*.17;line([[x+Math.cos(a)*(p-q),y+Math.sin(a)*(p-q)],[x+Math.cos(a+.6/r)*(p+q),y+Math.sin(a+.6/r)*(p+q)]],i%4?-1.6:-3,1.4,{straight:true})}},
  glow(r,c1,c2,p=0){const{A,S,W:cw,H,ID}=raw(),a=col(c1),b=col(c2),cx=128-G+.5,cy=112.5,br=.05*Math.sin(TAU*X.t+p);for(let Y=0;Y<H;Y++)for(let Q=0;Q<cw;Q++){const x=(Q+.5)/2-G-cx,y=(Y+.5)/2-cy,d=Math.hypot(x,y)/r+br;if(d>1)continue;const u=Q>>1,v=Y>>1;if(d<.5?!((u+v)&1):d<.76?!(u&1)&&!(v&1):!(u&3)&&!(v&3)&&((Q&1)+(Y&1)<1)){const o=Y*cw+Q,c=d<.5?a:b;A[o]=ID[c[0]];S[o]=c[1]+(d<.25?1:0)}}},
  K(c,r,o={}){const sm=c.length>2&&c.every((q,i)=>!i||q[0]==c[i-1][3]&&q[1]==c[i-1][4]);const f=80+0,q=c.map(v=>[f+(v[0]-80)*(SQ||1),v[1],v[2],f+(v[3]-80)*(SQ||1),v[4],v[5]]);
   if(sm){const P=[...q.map(v=>[v[0],v[1]]),[q.at(-1)[3],q.at(-1)[4]]],R=[...q.map(v=>v[2]),q.at(-1)[5]],s=tube(P,u=>{const p=u*(R.length-1),i=Math.min(R.length-2,p|0);return R[i]+(R[i+1]-R[i])*(p-i)});return D((x,y)=>s.m(x-abs,y),r,[s.b[0]+abs,s.b[1],s.b[2]+abs,s.b[3]],o)}
   const s=limb(...q);D((x,y)=>s.m(x-abs,y),r,[s.b[0]+abs,s.b[1],s.b[2]+abs,s.b[3]],o)},
  poly(v,r,b=3){if(typeof b!='number')b=3;const s=poly(v.map(([x,y])=>[x+.5,y+.5]));D(s.m,r,s.b,{R:6,l:Math.max(0,b-3),h:b+3,s:2,o:2})},
  mantle(r){for(const s of[1,-1]){const S=blob([[35,128],[47,117.5],[61,113],[70,119],[78,130],[62,136],[45,143],[37,138]].map(([x,y])=>[s>0?x:160-x,y]));D(S.m,r,S.b,{R:10,s:3})}},
  neb(cx,cy,a,b,c1,c2){const{A,S,W:cw,ID}=raw(),p=col(c1),q=col(c2);for(let Y=(cy-b)*2-8;Y<(cy+b)*2+8;Y++)for(let Q=(cx-a+G)*2-8;Q<(cx+a+G)*2+8;Q++){const o=Y*cw+Q;if(A[o]!=ID.night)continue;const x=Q/2-G,y=Y/2,d=((x-cx)/a)**2+((y-cy)/b)**2+.2*Math.sin(x*.41+y*.27)+.17*Math.sin(y*.53-x*.2)+.12*Math.sin(x*1.1+y*.9),e=hash(Q>>1,Y>>1)*.16;if(d+e>1.05)continue;const k=d<.42?q:p,s=S[o];A[o]=ID[k[0]];S[o]=cl(k[1]+(s-2.4)*.55+(d<.2?1.4:0)-(d>.85?1:0)+((Q*7+Y*13)%97==0?4:0))}},
  M:M2,
  t,  };
 if(/X=128,Y=112/.test(src))X.starAbs=true;return{k,X,abs,G,W}}
// Swap the program's own low resolution helpers for the ones above
export function compile(text){let s=text;const put=(re,to)=>{s=s.replace(re,to)};
 put(/const (D|B)=\(m,r,bx,/,'const $1=_X.D,_old=(m,r,bx,');put(/D=\(m,r,l=0,h=3(,o=2)?\)=>/,'D=(m,r,l=0,h=3,o=2)=>_X.D(m,r,[2,2,158,208],{l,h,o,R:16}),_old=(m,r,l=0,h=3,o=2)=>');
 put(/const star=\((x,y,[rs],c)/,(m,a)=>`const star=_X.star,_star=(${a}`);
 put(/const star=\(u,v,r,c='white'\)=>\{const\[x,y\]=at\(u,v\)[^;]*;/,m=>m+'return _X.star(x-48,y,r,c);');
 put(/const dye=\(t,from,to,by=0,y0=180,y1=290\)/,'const dye=(t,f,to,by=0,y0=180,y1=290)=>_X.dye(t,f,to,30,y0,130,y1,by),_dye=(t,from,to,by=0,y0=180,y1=290)');
 put(/const dye=\((t,from,to,x0=20,y0=110,x1=140,y1=(?:210|300)(?:,by=0)?)\)/,'const dye=(t,f,to,x0=20,y0=110,x1=140,y1=300,by=0)=>_X.dye(t,f,to,x0,y0,x1,y1,by),_dye=($1)');
 put(/const arc=\(p,r\)/,'const arc=_X.arc,_arc=(p,r)');put(/const pat=\(r,/,'const pat=_X.pat,_pat=(r,');put(/const calm=\(/,'const calm=()=>{},_calm=(');
 put(/const furry=\(/,'const furry=_X.furry,_furry=(');put(/const gem=\(x,y,a,b,r\)/,'const gem=_X.gem,_gem=(x,y,a,b,r)');put(/const gem=\(x,y,r,c\)/,'const gem=_X.gemO,_gem=(x,y,r,c)');
 put(/const eye=\(x,y,r=4/,'const eye=_X.eye,_eye=(x,y,r=4');put(/const fe=\(/,'const fe=_X.fe,_fe=(');
 put(/const K=\(c,r,o=\{\}\)=>/,'const K=_X.K,_K=(c,r,o={})=>');put(/const poly=\(v,r/,'const poly=_X.poly,_poly=(v,r');put(/const mantle=\(r\)/,'const mantle=_X.mantle,_mantle=(r)');put(/const mantle=r=>/,'const mantle=_X.mantle,_mantle=r=>');put(/const neb=\(/,'const neb=_X.neb,_neb=(');
 put(/const ring=\(r,w,c,x=X,y=Y\)/,'const ring=_X.annulus,_ring=(r,w,c,x=X,y=Y)');put(/const glow=\(r,c1,c2(,p=0)?\)/,'const glow=_X.glow,_glow=(r,c1,c2$1)');
 s=s.replace(/t\+=\.25\)/g,'t+=.1)').replace(/\bMath\.round\(/g,'_X.M.round(').replace(/\bM=Math\b/g,'M=_X.M');
 return new Function('k','f','_X',s)}
export {readFileSync,SRC};
