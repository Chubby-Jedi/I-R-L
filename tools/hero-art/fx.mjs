// The level-up effect: sixteen frames behind the hero (light and a ground ring) and in front (rising rings, sparks, a star).
import {RGB} from './kit.mjs';
const W=320,H=608,N=16,G=570,C=160,B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const pack=c=>(255<<24|c[2]<<16|c[1]<<8|c[0])>>>0,ink=pack(RGB.ink[0]),col=(r,t)=>pack(RGB[r][Math.max(0,Math.min(RGB[r].length-1,Math.round(t)))]);
const sheet=()=>new Uint32Array(W*N*H),hash=(x,y=0)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const put=(o,f,x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>0&&y>0&&x<W-1&&y<H-1)o[y*W*N+f*W+x]=c};
const arc=(o,f,y,rx,ry,from,to,paint)=>{const n=Math.ceil(rx*Math.abs(to-from)*1.6);for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;paint(C+Math.cos(a)*rx,y+Math.sin(a)*ry,a)}};
const spark=(o,f,x,y,r,ramp)=>{for(let i=-r;i<=r;i++){const e=Math.abs(i)/r,q=Math.floor((1-e)**2*r*.34);for(let j=-q;j<=q;j++){const t=9-e*4.5-Math.abs(j)*.8;put(o,f,x+i,y+j,col(ramp,t));put(o,f,x+j,y+i,col(ramp,t))}}if(r>4)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(a*b==0)put(o,f,x+a,y+b,0xffffffff)};
function behind(){const o=sheet();for(let f=0;f<N;f++){const t=f/N,env=Math.sin(Math.PI*Math.min(1,t*1.05));
 if(env>.12)for(let i=0;i<7;i++){const w0=i%2?10:18,h=(536-Math.abs(i-3)*68)*env*(.88+.12*Math.sin(t*12+i*2));for(let y=0;y<h;y++){const u=y/h,cx=C+(i-3)*(30+u*14),w=w0*(.7+u*.5);for(let x=Math.ceil(cx-w);x<=cx+w;x++){const e=Math.abs(x-cx)/w,d=(1-u)*1.12*env*(1-e*.5)+(hash(x,i)-.5)*.14;if(d*16>B[(y&3)*4+(x&3)]+1)put(o,f,x,G-y,col('gold',e<.22?9:e<.45?8:e<.72?7:5.6))}}
  for(let k=0;k<3;k++){const y=(hash(i,k)+t*1.2)%1*h*.8,x=C+(i-3)*(30+y/h*14)+(hash(k,i)-.5)*w0*1.4;for(const[a,b]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]])put(o,f,x+a,G-y+b,a||b?col('gold',8):0xffffffff)}}
 if(env>.05){const r=40+104*Math.min(1,t*3);for(const[k,c]of[[0,5],[1,6.5],[2,8.6],[3,9],[4,8],[5,6]])arc(o,f,G,r-k,r*.16-k*.6,0,Math.PI*2,(x,y)=>put(o,f,x,y,col('gold',c)));for(let k=0;k<3;k++)arc(o,f,G,r*.7-k,r*.105-k*.5,0,Math.PI*2,(x,y)=>put(o,f,x,y,col('blue',7-k)));
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2+t*1.6;for(let j=0;j<=6;j++){const q=.75+j*.03;put(o,f,C+Math.cos(a)*r*q,G+Math.sin(a)*r*q*.16,col('gold',8-j*.3))}}}}
 return o}
function front(){const o=sheet();for(let f=0;f<N;f++){const t=f/N;
 for(let j=0;j<3;j++){const u=t*1.5-j*.2;if(u<=0||u>=1)continue;const y=G-u*500,rx=132-u*28,ry=rx*.16,k=u<.7?5:3,r=j%2?'blue':'gold';for(let q=0;q<k;q++)arc(o,f,y+q,rx-(q==0||q==k-1?.6:0),ry,0,Math.PI,(x,Y,a)=>{const shine=Math.cos((a-1.9)*2.2);if(u>.8&&hash(Math.round(x/3),j)<(u-.8)*4)return;put(o,f,x,Y,q==(k>>1)?(shine>.5?0xffffffff:col(r,9)):col(r,q<k/2?7.6:5.4))})}
 for(let i=0;i<30;i++){const u=t*1.3-(i%6)*.07;if(u<=0||u>=1)continue;const x=C+((i*47)%136-68)*2*(1-.15*u)+6*Math.sin(u*9+i),y=G-u*(240+(i*61)%150*2),r=Math.round((4+i%4*2.2)*Math.sin(Math.PI*u));if(r>1)spark(o,f,Math.round(x),Math.round(y),r,['gold','gold','blue','violet'][i%4])}
 const s=t<.45?0:t<.6?(t-.45)/.15:t<.85?1:Math.max(0,1-(t-.85)/.15);
 if(s>0){const R=35*s,cy=42,V=n=>Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,q=(i%2?.5:1)*n;return[C+q*Math.cos(a),cy+q*Math.sin(a)]}),inside=(p,x,y)=>{let c=false;for(let i=0,j=9;i<10;j=i++)if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c},A=V(R+4),D=V(R),E=V(R-3.4*s),I=V(R*.56);
  for(let y=1;y<cy+R+6;y++)for(let x=C-44;x<C+44;x++){if(!inside(A,x,y))continue;if(!inside(D,x,y)){put(o,f,x,y,ink);continue}const dx=x-C,dy=y-cy,an=((Math.atan2(dy,dx)+Math.PI/2)/(Math.PI/5)%2+2)%2,facet=an<1?1:0,lit=(-dx-dy*1.2)/R;let k=5.2+lit*1.8+(facet?1.5:-.7);if(!inside(E,x,y))k=lit>.1?9:3;else if(inside(I,x,y))k+=1;put(o,f,x,y,col('gold',k))}
  if(R>16){spark(o,f,C-9,cy-10,5,'gold')}}}
 return o}
export const fx={'fx/level-up.behind.png':behind,'fx/level-up.front.png':front};
