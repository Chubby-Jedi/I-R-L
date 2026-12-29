// The rewards for Fellowship challenges: a ring of friends to wear, a quilt everybody sewed a square of, and the lantern that waits for the last one home.
import {draw,poly,blob,oval,tube,both,fill,line,hash,gem,sparkle,seam,meet} from './kit.mjs';
const S=Math.sin,Q=Math.cos,TAU=Math.PI*2,gold={mat:'metal',r:4,sh:3,ol:1.6},weave=(x,y)=>(x+y)%2?-.35:0;
const chain=p=>{line(p,['ink',0],5);line(p,['gold',5],2.6);for(let i=1;i<p.length;i++)for(let k=0;k<5;k++){const t=k/5;fill(oval(p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t,.9),'gold',k%2?8.6:3)}};
const heart=(x,y,r)=>blob([[x,y+r],[x-r*.9,y+r*.1],[x-r*.95,y-r*.55],[x-r*.45,y-r*.85],[x,y-r*.35],[x+r*.45,y-r*.85],[x+r*.95,y-r*.55],[x+r*.9,y+r*.1]]);
const HUES=['red','orange','green','teal','violet'];
export const together={
'neck/together-ring'(){
 chain([[60,121],[64,133],[70,142]]);chain([[100,121],[96,133],[90,142]]);
 draw(oval(80,156,15.6),'gold',{...gold,r:5});draw(oval(80,156,11),'night',{mat:'satin',r:9,lo:.6,hi:4,ol:1.2,sh:2});
 // five friends around one heart
 for(let i=0;i<5;i++){const a=-TAU/4+i*TAU/5,x=80+Q(a)*13.2,y=156+S(a)*13.2;gem(x,y,3.7,3.7,HUES[i],{kind:'o',ol:1.2,sh:1})}
 draw(heart(80,157,6.6),'gold',{mat:'metal',r:4,sh:2,ol:1.2});sparkle(77.4,153.6,1.8,'white',9)},
'back/together-quilt'(){
 const c=[[56,116],[80,112],[104,116],[128,140],[136,190],[143,276],[119,285],[99,280],[80,285],[61,280],[41,285],[17,276],[24,190],[32,140]],B=blob(c),R=['blue','red','straw','green','violet','orange','teal','linen'];
 draw(B,'linen',{r:24,soft:8,tex:weave});
 // squares that nobody measured twice: each has its own cloth, print and stitches
 for(let j=0;j<8;j++)for(let i=0;i<7;i++){const w=(x,y)=>[x+S(y*.05+i)*1.4+(x-80)*(y-200)*.0016,y+S(x*.06+j)*1.3],x=12+i*19.6,y=112+j*22,n=Math.floor(hash(i,j)*8),r=R[(n+i+j*3)%8],P=meet(poly([w(x,y),w(x+19.6,y),w(x+19.6,y+22),w(x,y+22)]),B),k=Math.floor(hash(j,i)*4);
  draw(P,r,{r:7,soft:4,lo:1.6,hi:7.4,ol:0,sh:0,tex:(u,v)=>weave(u,v)+(k==0&&Math.floor(v/3)%3==0?1.5:k==1&&(Math.floor(u/3)+Math.floor(v/3))%3==0?-1.4:0)});
  const [cx,cy]=w(x+9.8,y+11);if(k==2)fill(oval(cx,cy,3.4),r=='straw'?'red':'straw',8,{on:true,within:B});if(k==3){fill(heart(cx,cy,4),r=='red'?'linen':'red',r=='red'?8:5,{on:true,within:B})}
  line([w(x,y),w(x+19.6,y)],[r,1.2],1.3,{within:B});line([w(x,y),w(x,y+22)],[r,1.2],1.3,{within:B})}
 for(const[x,x1]of[[41,31],[58,50],[102,110],[119,129]])line([[(x+80)/2,130],[x,172],[x1,276]],-2,2.6,{taper:1,within:B});for(const[x,x1]of[[49,40],[111,120]])line([[(x+80)/2,130],[x,172],[x1,276]],1.3,2,{within:B});
 line([[19,270],[41,279],[61,274],[80,279],[99,274],[119,279],[141,270]],['red',3],6,{within:B});line([[19,269],[41,278],[61,273],[80,278],[99,273],[119,278],[141,269]],['red',6],3.4,{within:B});
 for(let i=0;i<27;i++){const x=20+i*4.6;line([[x,272+S(i*.9)*3],[x+2,274+S(i*.9)*3]],['linen',9],1.4,{within:B})}},
'back/together-quilt.front'(){
 both((m,s)=>{draw(m(blob([[34,127],[47,117],[60,113],[70,119],[78,130],[62,136],[44,143],[36,137]])),s<0?'blue':'green',{r:9,soft:5,tex:weave});draw(m(poly([[50,116],[62,113],[68,133],[55,139]])),'straw',{r:5,ol:1,sh:0,tex:(u,v)=>Math.floor(u/3)%3==0?-1.4:0});line(m([[36,138],[45,142],[61,135.4],[77,130]]),['red',3],4.6);line(m([[36,137.4],[45,141.4],[61,134.8],[77,129.4]]),['red',6.4],2.6);seam(m([[50,117],[55,138]]),'linen',9,{gap:3,len:3});seam(m([[62,114],[68,132]]),'linen',9,{gap:3,len:3})});
 draw(heart(80,131,8),'red',{mat:'satin',r:5,sh:3,ol:1.6});seam([[74.6,127],[74.6,132],[80,137.4],[85.4,132],[85.4,127]],'linen',9,{gap:2,len:2.4})},
'held/together-lantern'(){
 draw(tube([[126,294],[125.4,240],[126.4,170],[126,84]],t=>4-t*.4),'leather',{mat:'leather',r:4,tex:(x,y)=>hash(x>>1,y>>4)>.72?-1:0});
 for(const y of[108,196,222])draw(poly([[121,y],[131,y],[131,y+7],[121,y+7]]),'gold',{...gold,r:3});draw(poly([[121.4,285],[130.8,285],[129.6,295.4],[122.6,295.4]]),'gold',gold);
 // ribbons, one from every friend
 [['red',115,-1],['teal',117,1],['violet',119,-1],['green',121,1]].forEach(([r,y,s],i)=>{draw(tube([[126,y],[126+s*9,y+8],[126+s*7,y+20],[126+s*13,y+30-i*2]],t=>2.6-t*.9),r,{mat:'satin',r:2.4,sh:1,ol:1.3})});
 // light around the glass, in broken pixels so it stays crisp
 for(let i=0;i<70;i++){const a=hash(i)*TAU,d=21+hash(i,3)*13;fill(oval(126+Q(a)*d,54+S(a)*d*1.1,hash(i,5)>.7?1.1:.6),'gold',hash(i,7)>.5?8.6:7,{under:true})}
 draw(poly([[111,77],[141,77],[138,86],[114,86]]),'gold',{...gold,r:5});draw(poly([[112,36],[140,36],[143,77],[109,77]]),'orange',{mat:'satin',r:17,soft:9,lo:4.4,hi:9});
 fill(oval(126,62,10,13),'gold',(x,y)=>8.4-Math.hypot((x-126)/10,(y-62)/13)*1.6);
 // everybody inside, as small flames of their own color
 [['red',116.6,68,6],['teal',122,71,7],['violet',130,71,7],['green',135.6,68,6]].forEach(([r,x,y,h])=>{fill(blob([[x-2.6,y],[x-2,y-h*.6],[x,y-h*1.5],[x+2,y-h*.6],[x+2.6,y],[x,y+1.6]]),r,6.4);fill(oval(x,y-.6,1.1,1.8),'white',9)});
 fill(blob([[121.6,60],[122.4,51],[126,40],[129.6,51],[130.4,60],[126,63]]),'gold',9);fill(oval(126,57,2,3.6),'white',9);
 for(const x of[112.4,126,139.6])line([[x+(126-x)*.06,37],[x+(x-126)*.1,77]],['gold',x==126?0:4],x==126?0:3,{straight:true});for(const[a,b]of[[111.4,109],[140.6,143]]){line([[a,36],[b,77]],['ink',0],4.4,{straight:true});line([[a,36],[b,77]],['gold',6.6],2.4,{straight:true})}
 draw(poly([[107,38],[126,20],[145,38]]),'gold',{...gold,r:7});for(let i=0;i<5;i++)line([[126,22],[109+i*8.5,37]],-1.8,1.1,{straight:true});draw(heart(126,14,6.4),'red',{mat:'satin',r:4,sh:2});sparkle(143,28,3,'white',9);sparkle(107,52,2.2,'white',9)},
};
