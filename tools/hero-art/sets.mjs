// The pieces drawn for the themed sets: Frostborn, Shadowkeeper, Royal Adventurer, Woodland Guardian and Celestial Wanderer, and the aura each finished set gives.
import {draw,poly,blob,oval,tube,cut,meet,both,fill,line,hash,gem,sparkle,place,seam,groove,shade} from './kit.mjs';
import {cut4} from './items.mjs';
const {legs,band,boot,sole,grain,weave}=cut4,S=Math.sin,Q=Math.cos,TAU=Math.PI*2,gold={mat:'metal',r:4,sh:3,ol:1.6},silver={mat:'metal',r:4,sh:3,ol:1.6};
const CAPE=[[56,116],[80,112],[104,116],[128,140],[136,190],[143,280],[119,291],[99,285],[80,291],[61,285],[41,291],[17,280],[24,190],[32,140]];
const FOLDS=[-3,-2,-1,1,2,3].map(i=>[[[80+i*9,150],[80+i*14,215],[80+i*18,284]],3.2,i%2?2.4:-2]);
const star=(x,y,r,ramp='gold')=>draw(poly(Array.from({length:10},(_,i)=>{const a=-TAU/4+i*TAU/10,k=i%2?r*.45:r;return[x+Q(a)*k,y+S(a)*k]})),ramp,{mat:'satin',r:r*.5,lo:4,hi:9,sh:0,ol:1});
const flake=(x,y,r,c=['white',9],a0=0)=>{for(let i=0;i<3;i++){const a=a0+i*TAU/6;line([[x-Q(a)*r,y-S(a)*r],[x+Q(a)*r,y+S(a)*r]],c,1.5,{straight:true});for(const s of[-1,1])for(const b of[-.6,.6])line([[x+s*Q(a)*r*.55,y+s*S(a)*r*.55],[x+s*Q(a)*r*.55+s*Q(a+b)*r*.4,y+s*S(a)*r*.55+s*S(a+b)*r*.4]],c,1.2,{straight:true})}};
const leaf=(x,y,l,a,ramp='green',o={})=>{const p=place(x,y,a,[[0,0],[l*.32,-l*.3],[l*.3,-l*.7],[0,-l],[-l*.3,-l*.7],[-l*.32,-l*.3]]);draw(blob(p),ramp,{mat:'satin',r:l*.3,ol:1.4,sh:2,...o});line(place(x,y,a,[[0,-1],[0,-l*.86]]),-2,1.2)};
const fur=(pts,r,ramp='linen')=>{for(const[x,y]of pts)draw(oval(x,y,r,r*.92),ramp,{r:r*.9,sh:0,ol:1.6,lo:4,hi:9.4});for(const[x,y]of pts){fill(oval(x,y,r*.82,r*.76),ramp,(u,v)=>8.6-Math.max(0,(v-y)/r)*2.6+(hash(Math.floor(u*1.3),Math.floor(v*1.3))>.72?-1:0),{on:true})}};
const collar=(ramp,o,trim)=>both(m=>{draw(m(blob([[34,127],[47,117],[60,113],[70,119],[78,130],[62,136],[44,143],[36,137]])),ramp,{mat:'satin',r:9,soft:5,hi:7,folds:[[m([[42,130],[56,124],[68,121]]),2.4,1]],...o});if(trim){line(m([[36.6,137.4],[45,141.4],[61,134.6],[76,129.4]]),[trim,3],3.8);line(m([[36.6,136.6],[45,140.6],[61,133.8],[76,128.6]]),[trim,7.6],2)}});
const shard=(x,y,w,h,t=0,ramp='blue')=>{draw(poly([[x-w,y],[x-w*.9+t*.5,y-h*.62],[x+t,y-h],[x+w*.9+t*.5,y-h*.55],[x+w,y]]),ramp,{mat:'satin',r:w,lo:4,hi:9.4,sh:2,ol:1.8});fill(poly([[x-w*.8,y-1],[x-w*.7+t*.5,y-h*.6],[x+t,y-h+1.4],[x-w*.1+t*.5,y-h*.5],[x-w*.15,y-1]]),'white',9);line([[x+w*.35,y-2],[x+w*.4+t*.5,y-h*.5],[x+t,y-h+2]],[ramp,5.4],1.4,{straight:true})};
const aura=f=>Object.assign(f,{frames:8});
// Small lights that circle the body and close their loop in eight frames.
const orbit=(n,t,f)=>{for(let i=0;i<n;i++){const a=(i+t)/n*TAU,y=80+hash(i,2)*190;f(80+Q(a+hash(i,3)*6)*(66+hash(i,4)*24),y+S(a*2+i)*5,hash(i,5),i,S((t+hash(i,6))*TAU))}};
const drift=(n,t,f,up=1)=>{for(let i=0;i<n;i++){const k=(hash(i,1)+up*t*(1)+2)%1;f(-34+hash(i,2)*228+S((k+hash(i,3))*TAU)*5,14+k*280,hash(i,4),i,Math.min(1,Math.min(k,1-k)*6))}};
export const sets={
// ================================================================ Frostborn
'hat/set-frost-crown'(){
 for(const[x,h,t]of[[62,24,-3],[98,24,3]])shard(x,62,5.4,h,t);
 for(const[x,y,w,h,t]of[[38,66,5,25,-8],[122,66,5,25,8],[50,65,6,37,-6],[110,65,6,37,6],[65,65,6.4,44,-3],[95,65,6.4,44,3]])shard(x,y,w,h,t);shard(80,66,8.4,58,0);
 draw(blob([[30,57],[56,62],[80,64],[104,62],[130,57],[131,71],[104,76.6],[80,78.4],[56,76.6],[29,71]]),'steel',{...silver,r:7,hi:9.4});both(m=>{line(m([[32,60],[56,65],[80,67]]),['white',9],1.5);line(m([[31,69.4],[56,74.6],[80,76.4]]),-2.6,1.6);for(const[x,y]of[[40,66],[52,68.6]]){flake(...m([x,y]),3.6,['blue',5])}gem(...m([65,70.4]),3.4,4,'teal',{set:['steel',1],ol:1.2});for(const[x,l]of[[34,8],[42,12],[52,7],[60,10]])draw(m(poly([[x-2,71+(x-30)*.13],[x+2,71.6+(x-30)*.13],[x,72+l+(x-30)*.13]])),'blue',{mat:'satin',r:2,lo:6,hi:9.4,sh:2,ol:1.3})});
 gem(80,70,7,8,'blue',{set:['steel',1.8]});sparkle(80,14,4);sparkle(49,34,2.4);sparkle(112,38,3);sparkle(66,46,1.8)},
'back/set-frost-cloak'(){const B=blob(CAPE);draw(B,'blue',{mat:'satin',r:26,soft:6,lo:1.4,hi:8.6,folds:FOLDS});
 // the first snow settles from the hem upward, thinning out in broken pixels
 fill(B,'white',(u,v)=>9,{on:true,within:{m:(u,v)=>{const k=(v-226-S(u*.09)*6)/58;return k>0&&hash(Math.floor(u*2),Math.floor(v*2))<k*k*1.25},b:[0,220,160,296]}});
 for(const[x,y,r,a]of[[36,206,8,.2],[126,212,9,.1],[30,250,6,.4],[133,256,6.4,.3],[62,232,6,.1],[100,236,6.6,.5],[50,178,4,.2],[114,176,4.4,0]])flake(x,y,r,['white',9],a);
 both(m=>fur(Array.from({length:8},(_,i)=>m([20+i*8.6,282+(i%2?-1:2)+S(i*1.1)*4])),6.4))},
'back/set-frost-cloak.front'(){both(m=>{draw(m(blob([[34,127],[47,117],[60,113],[70,119],[78,130],[62,138],[44,146],[33,140]])),'blue',{mat:'satin',r:9,soft:5,lo:2,hi:8.6})});both(m=>fur([[33,134],[37,124],[46,117.6],[56,114.6],[65,118],[72,125],[42,141],[52,140],[62,136],[70,132]].map(m),6));for(const[a,b]of[[70,128],[90,128]])line([[a,b],[80,136]],['steel',7],2.6);gem(80,137,6,7,'teal',{set:['steel',1.8]});sparkle(77,133,2)},
// ================================================================ Shadowkeeper
'hat/set-shadow-hood'(){
 const O=blob([[80,8],[104,14],[122,30],[131,56],[130,84],[124,108],[110,121],[96,124],[80,125],[64,124],[50,121],[36,108],[30,84],[29,56],[38,30],[56,14]]),I=blob([[80,60],[98,61.6],[112,69],[118,84],[114,102],[102,115],[80,119],[58,115],[46,102],[42,84],[48,69],[62,61.6]]);
 draw(cut(O,I),'night',{mat:'cloth',r:15,soft:7,lo:.2,hi:7.2,tex:weave,folds:[[[[52,22],[40,46],[37,78]],3,1.8],[[[108,22],[120,46],[123,78]],3,-1.6],[[[66,16],[50,40]],2.6,-1.6],[[[94,16],[110,40]],2.6,1.4],[[[40,92],[48,110]],2.4,-1.6],[[[120,92],[112,110]],2.4,1.6]]});
 // the peak falls forward a little
 draw(blob([[62,20],[80,9],[98,20],[93,42],[80,62],[67,42]]),'night',{r:12,soft:6,lo:.8,hi:7.8,tex:weave,sh:4});line([[80,13],[80.6,34],[80,58]],-2.4,1.6,{taper:2});
 both(m=>{const e=m([[80,61],[62,62.8],[49.4,70],[43.6,84],[47.4,101],[59,113.6],[79,117.4]]);line(e,['violet',2],5);line(e,['violet',6],2.6);seam(m([[79,55.6],[60,57.4],[44.6,66],[38.6,83],[43,104],[57,118.4]]),'violet',7,{gap:5,len:3});
  // a rune over each temple
  for(const p of[[[36,70],[33.4,76],[36,82],[33.4,88]],[[33.6,73],[37,76]]])line(m(p),['violet',8.4],1.5,{straight:true})});
 gem(80,62,4.6,6.4,'violet',{set:['steel',1.5]});sparkle(78.6,59,1.6)},
'pants/set-shadow-legs'(){legs('night',{lo:.4,hi:6.6,tex:weave},1);both((m,s)=>{draw(m(blob([[52,226],[63,221],[74.6,226],[75,246],[63,254],[51.6,246]])),'violet',{mat:'leather',r:6,sh:4,lo:.4,hi:6.4,tex:grain()});line(m([[63,223.4],[63,251]]),-2,1.6);for(const y of[230,244])line(m([[53,y],[63,y+3.4],[74,y]]),['steel',6],1.6);gem(...m([63,238]),3.4,4.6,'violet',{set:['steel',1.2],ol:1.2});for(let i=0;i<4;i++){const y=258+i*5;line(m([[50.4,y],[63,y+(i%2?3:-1)],[77,y+(i%2?0:2.4)]]),['violet',i%2?2.6:3.6],3);line(m([[50.4,y-.8],[63,y+(i%2?2.2:-1.8)],[77,y+(i%2?-.8:1.6)]]),['violet',i%2?4.6:5.6],1.3)}
  draw(m(poly([[47,196],[55,197.4],[56,220],[48.6,218]])),'leather',{mat:'leather',r:4,sh:3,lo:.4,hi:5});for(const x of[49.6,53])draw(m(poly([[x-1.2,190],[x+1.2,190.2],[x+1,199],[x-1,199]])),'steel',{mat:'metal',r:1.6,ol:1.2,sh:1})});band('violet','steel')},
'held/set-shadow-lantern'(){
 const x=126;line([[x,196],[x+1,206],[x,218]],['ink',0],4.6,{free:true});for(let i=0;i<6;i++)fill(oval(x+(i%2?.6:-.4),199+i*3.6,1.7,1.3),'steel',i%2?8:4);
 for(let i=0;i<80;i++){const a=hash(i)*TAU,d=20+hash(i,3)*15;fill(oval(x+Q(a)*d,243+S(a)*d*1.1,hash(i,5)>.7?1.1:.6),'violet',hash(i,7)>.5?8.6:6,{under:true})}
 draw(poly([[x-16,264],[x+16,264],[x+13,274],[x+5,279],[x-5,279],[x-13,274]]),'night',{mat:'metal',r:5,sh:0,lo:1,hi:8});draw(poly([[x-13,226],[x+13,226],[x+16,265],[x-16,265]]),'violet',{mat:'satin',r:17,soft:9,lo:1.4,hi:6});
 fill(oval(x,250,10.6,13),'violet',(u,v)=>8.6-Math.hypot((u-x)/10,(v-250)/13)*2.2);
 fill(blob([[x-7,257],[x-7.6,249],[x-3,241],[x-1,232],[x+4,240],[x+7.4,248],[x+6.6,257],[x,261]]),'violet',9.4);fill(blob([[x-4,257],[x-4,250],[x,242],[x+4,250],[x+4,257],[x,259.6]]),'white',9);for(const s of[-1,1])fill(oval(x+s*2.3,252.6,1,1.7),'ink',0);line([[x-1.8,256.4],[x,257.6],[x+1.8,256.4]],['ink',0],1.2);
 for(const s of[-1,1]){line([[x+s*13.4,227],[x+s*16,264]],['ink',0],4.8,{straight:true});line([[x+s*13.4,227],[x+s*16,264]],['steel',5.4],2.4,{straight:true})}line([[x,227],[x,231]],['steel',4],2);
 draw(poly([[x-17,228],[x-8,217],[x+8,217],[x+17,228]]),'night',{mat:'metal',r:6,lo:1,hi:8.4});draw(oval(x,215.4,5,3),'steel',{...silver,r:3});for(const s of[-1,1])draw(poly([[x+s*15,228],[x+s*21,222],[x+s*18,232]]),'steel',{...silver,r:2});
 for(let i=0;i<5;i++)line([[x-12+i*6,268],[x-10+i*5,273]],['violet',6.4],1.3);sparkle(x-9,236,2.6);sparkle(x+20,250,1.8,'violet',9)},
// ================================================================ Royal Adventurer
'hat/set-royal-hat'(){
 // the plume goes first, sweeping back over the crown
 draw(blob([[104,52],[120,34],[142,24],[158,30],[150,38],[156,46],[144,48],[146,57],[132,56],[122,64],[108,64]]),'white',{r:9,sh:0,ol:1.8});draw(blob([[104,52],[120,34],[142,24],[157,30],[149,38],[155,46],[143,48],[145,56],[132,55],[122,63],[108,63]]),'linen',{r:10,soft:5,lo:5,hi:9.4,ol:0,sh:0});line([[107,60],[124,46],[150,33]],-3,1.8);for(let i=0;i<11;i++){const k=i/11,x=110+k*36,y=57-k*20;line([[x,y],[x+6,y-7+k*3]],-1.4,1.2);line([[x,y],[x+8,y+3]],-1.6,1.2)}
 draw(blob([[40,62],[43,38],[56,24],[80,20],[104,24],[117,38],[120,62],[80,68]]),'blue',{r:20,soft:7,lo:.6,hi:7.4,tex:weave,folds:[[[[58,30],[72,36],[92,30]],2.6,-1.6],[[[50,44],[60,50],[72,50]],2.4,1.2]]});
 draw(blob([[10,60],[34,57],[80,65],[126,57],[150,60],[134,74],[104,79],[80,80],[56,79],[26,74]]),'blue',{r:9,soft:5,lo:.8,hi:7.8,tex:weave});line([[14,63.6],[34,73.4],[80,78],[126,73.4],[146,63.6]],['gold',3],3.4);line([[14,62.8],[34,72.6],[80,77.2],[126,72.6],[146,62.8]],['gold',7.6],1.8);
 draw(blob([[40,53],[60,58],[80,60],[100,58],[120,53],[121.4,61],[100,66.4],[80,68.4],[60,66.4],[38.6,61]]),'red',{mat:'satin',r:5,sh:3});both(m=>line(m([[41,55.6],[60,60.4],[79,62.4]]),1.6,1.4));
 draw(oval(102,58,9),'gold',{...gold,r:6});gem(102,58,5,5,'red',{kind:'o',ol:1.2,sh:0});sparkle(100,55,2)},
'back/set-royal-cape'(){const B=blob(CAPE);draw(B,'red',{mat:'satin',r:26,soft:6,lo:.4,hi:6.8,folds:FOLDS});
 const lily=(x,y,k)=>{for(const s of[-1,1])line([[x,y+2*k],[x+s*3*k,y-1*k],[x+s*3.6*k,y+1.4*k]],['gold',7],1.7);line([[x,y+3.6*k],[x,y-4.4*k]],['gold',8],2.2,{taper:2});line([[x-2.4*k,y+2*k],[x+2.4*k,y+2*k]],['gold',5],1.4)};
 for(const[x,y]of[[32,196],[46,222],[28,232],[42,256],[128,196],[114,222],[132,232],[118,256],[80,240],[62,240],[98,240]])lily(x,y,1.5);
 // ermine hem
 const hem=[[17,279],[41,289],[61,283],[80,289],[99,283],[119,289],[143,279]];for(const[p,w]of[[0,9],[0,7]])line(hem.map(([x,y])=>[x,y-3]),p||w==9?['ink',0]:['linen',8.6],w==9?21:17,{within:B});for(let i=0;i<14;i++){const x=22+i*9,y=282+S((x-17)/20*Math.PI)*-1+(i%2?2:-2);line([[x,y-2],[x,y+2.4]],['ink',0],1.8,{within:B})}line(hem.map(([x,y])=>[x,y-8.6]),['gold',7],2.4,{within:B})},
'back/set-royal-cape.front'(){collar('linen',{lo:5,hi:9.4});both(m=>{for(const[x,y]of[[44,128],[53,121],[61,128],[52,133],[68,124]])line(m([[x,y-1.8],[x,y+2]]),['ink',0],1.8)});both(m=>{line(m([[36.6,138],[45,142],[61,135],[76,130]]),['gold',3],3.4);line(m([[36.6,137.4],[45,141.4],[61,134.4],[76,129.4]]),['gold',7.6],1.8)});for(const y of[137,142])line([[66,y-5],[80,y+3],[94,y-5]],['gold',y==137?7.6:5],2);both(m=>{draw(m(oval(66,131,5)),'gold',gold);gem(...m([66,131]),2.6,2.6,'red',{kind:'o',ol:.8,sh:0})})},
'held/set-royal-rapier'(){const a=.22,T=v=>place(126,199,a,v),P=v=>poly(T(v));
 draw(P([[-3.4,-14],[-2.4,-128],[0,-140],[2.4,-128],[3.4,-14]]),'steel',{mat:'metal',r:12,lo:4,hi:9,ol:2});fill(P([[-2.8,-14],[-2,-128],[0,-138],[0,-14]]),'steel',9.2);fill(P([[0,-14],[0,-138],[2,-128],[2.8,-14]]),'steel',5);line(T([[0,-20],[0,-96]]),['blue',4],1.6,{straight:true});
 // swept guard
 for(const[p,w]of[[[[-3,-15],[-16,-12],[-19,-3],[-12,6],[-3,8]],2.2],[[[3,-15],[14,-14],[17,-5],[10,4],[3,8]],2.2],[[[-18,-18],[-8,-15],[8,-15],[19,-19]],2.4],[[[-10,-14],[-13,-4],[-4,2]],1.6]])draw(tube(T(p),w),'gold',{...gold,r:3});for(const s of[-1,1])draw(oval(...T([[s*19,-19]])[0],3),'gold',{...gold,r:3});
 draw(P([[-2.8,-8],[2.8,-8],[2.6,14],[-2.6,14]]),'blue',{mat:'leather',r:3});for(let y=-6;y<13;y+=3)line(T([[-2.8,y+1.4],[2.8,y-.6]]),['gold',6.6],1.2);
 draw(oval(...T([[0,18]])[0],5.4),'gold',{...gold,r:6});gem(...T([[0,18]])[0],2.8,2.8,'red',{kind:'o',ol:1,sh:0});gem(...T([[0,-15]])[0],3.6,3.6,'blue',{kind:'o',set:['gold',1.3]});
 // a ribbon somebody important tied there
 draw(tube(T([[3,18],[11,26],[9,36],[16,46]]),t=>2.8-t),'red',{mat:'satin',r:2.4,sh:1,ol:1.4});draw(tube(T([[1,20],[2,32],[-3,42]]),t=>2.6-t),'red',{mat:'satin',r:2.4,sh:1,ol:1.4});sparkle(...T([[-1,-122]])[0],5);sparkle(...T([[1,-70]])[0],2.4)},
// ================================================================ Woodland Guardian
'pants/set-wood-legs'(){legs('leather',{mat:'leather',lo:.4,hi:6.6,tex:(x,y)=>S(x*.55+S(y*.09)*2.2)>.72?-1.7:S(x*.55+S(y*.09)*2.2)<-.8?.8:0},1);both((m,s)=>{
  for(const[x,y,r]of[[58,214,2.6],[70,262,2.2]]){for(const k of[r*1.7,r])line(m(Array.from({length:9},(_,i)=>[x+Q(i/8*TAU)*k,y+S(i/8*TAU)*k*1.3])),-2.4,1.3,{straight:true})}
  draw(m(blob([[51,232],[62,226],[75,231],[75.4,243],[64,249],[51.4,245]])),'green',{r:6,sh:4,lo:1.4,hi:7.6,tex:(x,y)=>hash(x>>1,y>>1)>.7?1.2:hash(x>>1,y>>1)<.2?-1:0});for(const[x,y]of[[57,237],[66,234],[70,242]]){fill(m(oval(x,y,1.7)),'linen',9);fill(m(oval(x,y,.7)),'gold',7)}
  // a vine that climbs without being asked
  line(m([[76.4,278],[64,270],[52,262],[60,254],[73,250]]),['green',2.4],3.2);line(m([[76.4,277.4],[64,269.4],[52,261.4],[60,253.4],[73,249.4]]),['green',6],1.5);for(const[x,y,a]of[[66,271,2.2],[55,264,-1.2],[62,254,.5]]){const p=m([x,y]);leaf(p[0],p[1],8,s>0?a:-a)}});
 band('green','gold');for(const[x,a]of[[62,2.9],[70,3.3],[90,3],[98,3.4]])leaf(x,187,11,a,x%4?'green':'orange')},
'shoes/set-wood-boots'(){boot('leather',256,{tex:(x,y)=>S(x*.5+S(y*.1)*2)>.75?-1.4:0,hi:6.4});both((m,s)=>{
  draw(m(blob([[42,286],[46,279],[54,276],[62,279],[67,286],[62,292.6],[43,292.6]])),'green',{r:7,sh:2,ol:1.4,lo:1.4,hi:7.8,tex:(x,y)=>hash(x>>1,y>>1)>.7?1.2:hash(x>>1,y>>1)<.2?-1.2:0});
  fur(Array.from({length:6},(_,i)=>m([49+i*5.6,258+S(i/5*3.14)*2.4])),4.2,'green');
  for(const[x,y,r]of[[50,277,4.4],[57.6,280,3.2]]){draw(m(poly([[x-1.4,y],[x+1.4,y],[x+1.6,y+5.4],[x-1.6,y+5.4]])),'linen',{r:2,sh:1,ol:1.3});draw(m(blob([[x-r,y+1],[x-r*.8,y-r*.7],[x,y-r*1.1],[x+r*.8,y-r*.7],[x+r,y+1]])),'red',{mat:'satin',r:3,sh:2,ol:1.4});for(const[a,b]of[[-.4,-.4],[.35,-.6],[.1,.1]])fill(m(oval(x+a*r,y+b*r,.7)),'white',9)}
  for(const[a,b]of[[[68,263],[74,281]]])line(m([a,[73,271],b]),['green',5.4],1.7);const p=m([72,271]);leaf(p[0],p[1],7,s*1.1)});sole('leather',291,5,{lo:.4,hi:5})},
// ================================================================ Celestial Wanderer
'held/set-star-staff'(){
 draw(tube([[126,294],[125.6,240],[126.3,170],[126,84]],t=>3.8-t*.4),'night',{mat:'satin',r:4,lo:1,hi:8});for(let i=0;i<9;i++){const y=104+i*21;if(Math.abs(y-199)>13)sparkle(126+(i%2?1:-1),y,1.4,i%3?'white':'gold')}
 for(const y of[102,180,216,268]){draw(poly([[120.6,y],[131.4,y],[131.4,y+6],[120.6,y+6]]),'gold',{...gold,r:3})}draw(poly([[121,287],[131,287],[128,298],[124,298]]),'gold',gold);
 for(let i=0;i<60;i++){const a=hash(i)*TAU,d=23+hash(i,3)*12;fill(oval(126+Q(a)*d,54+S(a)*d,hash(i,5)>.7?1.1:.6),hash(i,8)>.5?'blue':'violet',hash(i,7)>.5?8.6:7,{under:true})}
 // crescent cradle and the small world it carries
 draw(cut(oval(126,55,25),oval(126,46,20.6)),'gold',{...gold,r:6,ol:2});draw(oval(126,49,14),'blue',{mat:'satin',r:14,lo:.6,hi:8.6});fill(meet(oval(126,49,13.4),blob([[110,44],[122,40],[132,46],[144,43],[144,51],[130,53],[120,48],[110,52]])),'violet',(u,v)=>6+S(u*.7)*1.2,{on:true});for(const[x,y,r]of[[120,43,2.4],[131,57,1.8],[133,42,1.2]])sparkle(x,y,r);
 // its ring, half behind and half in front
 line([[104,58],[110,61.6],[126,60],[142,52],[149,43]],['ink',0],5);line([[104,58],[110,61.6],[126,60],[142,52],[149,43]],['gold',8],2.8);star(126,22,7);line([[126,30],[126,34]],['gold',6],2);
 // a comet that missed its turn
 for(const[d,c]of[[0,8.8],[2.6,7],[-2.6,7]])line([[108,18+d],[98,26+d*1.5],[92,38+d*2]],['teal',c],2.2,{taper:1,free:true});star(110,16,4.6,'straw')},
'back/set-star-cloak'(){const B=blob(CAPE);draw(B,'night',{mat:'satin',r:26,soft:6,lo:.2,hi:5,folds:FOLDS});
 // the Milky Way, in broken pixels
 const way=(u,v)=>{const c=80+S(v*.022)*46,d=Math.abs(u-c+S(v*.11)*4)/26;return d<1?(1-d):0};
 for(const[r,k,t,q]of[['violet',1.25,5,1],['blue',.8,6.6,5],['teal',.42,7.6,9]])fill(B,r,(u,v)=>t+way(u,v)*1.6,{on:true,within:{m:(u,v)=>B.m(u,v)&&hash(Math.floor(u*2)+q,Math.floor(v*2))<way(u,v)*k,b:B.b}});
 for(let i=0;i<46;i++){const x=20+hash(i,1)*120,y=140+hash(i,2)*140;if(B.m(x,y))sparkle(x,y,hash(i,3)>.82?3:hash(i,3)>.5?1.4:.6,hash(i,4)>.8?'gold':'white')}
 for(const v of[[[30,206],[40,222],[34,240],[48,250]],[[118,190],[130,206],[124,226],[136,240]]]){line(v,['blue',8],1.2,{straight:true});for(const[x,y]of v)star(x,y,3)}
 line([[18,277],[41,288],[61,282],[80,288],[99,282],[119,288],[142,277]],['gold',3],4.4,{within:B});line([[18,276],[41,287],[61,281],[80,287],[99,281],[119,287],[142,276]],['gold',7.6],2.2,{within:B})},
'back/set-star-cloak.front'(){collar('night',{lo:.4,hi:5.4},'gold');both(m=>{for(const[x,y,r]of[[48,126,2.6],[58,121,1.4],[66,126,2],[54,133,1.2],[42,134,1.4]])sparkle(...m([x,y]),r)});draw(cut(oval(80,132,8.6),oval(83.4,129.6,6.6)),'gold',{...gold,r:4});star(84.6,130,3.4,'straw')},
// ================================================================ one aura for each finished set
'aura/set-frost-aura':aura((t,i)=>{
 for(let k=0;k<3;k++){const r=58+k*13,a0=t*TAU/6*(k%2?-1:1);for(let j=0;j<60;j++){const a=a0+j/60*TAU;if((j+k)%5<3)fill(oval(80+Q(a)*r,288+S(a)*r*.16,1.5,.9),k==1?'white':'blue',k==1?9:8-k)}}
 for(let j=0;j<11;j++){const a=j/11*Math.PI,x=80+Q(a)*76,h=22+hash(j,1)*32+S((t+hash(j,2))*TAU)*2.4;shard(x,293-S(a)*4,4.6+hash(j,3)*2.4,h,(x-80)*.12)}
 drift(26,t,(x,y,h,j,k)=>{if(k>.3)h>.6?flake(x,y,3+h*2.6*k,['white',9],t*TAU/6):sparkle(x,y,1+h*1.6)});flake(-14,92,13,['blue',8.4],t*TAU/6);flake(174,128,15,['white',9],-t*TAU/6);flake(158,46,9,['blue',8.4],t*TAU/6)}),
'aura/set-shadow-aura':aura((t,i)=>{
 // smoke that curls up from the ground, in broken pixels
 for(let j=0;j<16;j++){const a=j/16*TAU,x0=80+Q(a)*72,k=(hash(j,1)+t)%1;for(let n=0;n<34;n++){const q=n/34,y=290-q*(70+hash(j,2)*120),x=x0+S(q*5+t*TAU+j)*7*q+Q(a)*q*12,r=(1-q)*6.4+1;fill({m:(u,v)=>Math.hypot(u-x,v-y)<r&&(Math.floor(u*2)+Math.floor(v*2))%2==0,b:[x-r,y-r,x+r,y+r]},j%3?'night':'violet',j%3?3+q*2.4:3+q*3)}}
 orbit(9,t,(x,y,h,j,b)=>{const w=5+h*2.6,o=b>-.75;fill(oval(x,y,w+3,w*.62+2),'violet',1.4);if(o){fill(blob([[x-w,y],[x,y-w*.6],[x+w,y],[x,y+w*.6]]),'violet',8.4);fill(oval(x,y,1.2,w*.5),'ink',0);fill(oval(x-1.6,y-1,.8),'white',9)}else line([[x-w,y],[x+w,y]],['violet',8],1.6)});drift(22,-t+8,(x,y,h,j,k)=>sparkle(x,y,(.8+h*1.6)*k,'violet',9),1)}),
'aura/set-royal-aura':aura((t,i)=>{
 // rays, laurels and a crown that never quite touches down
 for(let j=0;j<16;j++){const a=j/16*TAU+t*TAU/16,r0=70,r1=104+(j%2?0:14);const p=(r,d)=>[80+Q(a+d)*r*.94,150+S(a+d)*r*1.16];fill({m:(u,v)=>poly([p(r0,-.1),p(r1+10,-.012),p(r1+10,.012),p(r0,.1)]).m(u,v)&&(Math.floor(u*2)+Math.floor(v*2))%2==0,b:[-40,20,200,280]},'gold',j%2?6:7.6)}
 for(const s of[-1,1])for(let j=0;j<12;j++){const a=1.35-j*.2,x=80+s*Q(a)*82,y=182+S(a)*104;leaf(x,y,15,s*(a-.2)+(s>0?0:0)+(s>0?.2:-.2),'gold',{mat:'metal'})}
 const y=6+S(t*TAU)*2;draw(poly([[60,y+20],[56,y+3],[68,y+11],[80,y-3],[92,y+11],[104,y+3],[100,y+20]]),'gold',{...gold,r:5});for(const[x,k,r]of[[56,3,'red'],[80,-3,'blue'],[104,3,'red']])draw(oval(x,y+k,3),r,{mat:'satin',r:3,sh:0,ol:1.4});
 drift(24,t,(x,y,h,j,k)=>{const f=Math.abs(S((t*2+h)*TAU));draw(oval(x,y,Math.max(.7,2.6*f*k),2.6*k),j%3?'gold':'red',{mat:'satin',r:2,ol:1,sh:0,lo:4,hi:9})})}),
'aura/set-wood-aura':aura((t,i)=>{
 // two saplings lean together overhead
 for(const s of[-1,1]){const X=x=>80+s*x,sw=S(t*TAU)*1.6;draw(tube([[X(84),296],[X(88),230],[X(86),150],[X(72),70],[X(38),14+sw]],k=>5.4-k*4),'leather',{mat:'leather',r:5,lo:.4,hi:6.6,tex:grain()});for(const p of[[[X(87),190],[X(98),168],[X(102),150]],[[X(80),104],[X(98),84],[X(106),64]]])draw(tube(p,k=>3-k*2),'leather',{mat:'leather',r:3,sh:0});
  for(let j=0;j<20;j++){const k=j/20,p=[[86,200],[87,170],[84,130],[76,86],[60,44],[40,16]],q=k*5,n=Math.floor(q),f=q-n,x=X(p[n][0]+((p[n+1]?.[0]??40)-p[n][0])*f),y=p[n][1]+((p[n+1]?.[1]??16)-p[n][1])*f;leaf(x,y,11+hash(j,2)*4,s*((j%2?1.2:-1)+S((t+k)*TAU)*.12),hash(j,3)>.85?'orange':hash(j,3)>.4?'green':'teal')}
  for(const[x,y]of[[102,148],[106,62]])for(let j=0;j<5;j++)leaf(X(x),y+2,12,s*(j-2)*.7+S(t*TAU)*.1,j%2?'green':'teal')}
 for(let j=0;j<13;j++){const x=-2+j*13.6;if(Math.abs(x-80)<30)continue;leaf(x,297,12+hash(j)*7,(hash(j,2)-.5)*.9,'green');if(j%4==1){draw(oval(x+5,290,4.6,3.6),'red',{mat:'satin',r:3,sh:0,ol:1.4});fill(oval(x+3.6,289,.9),'white',9)}}
 orbit(12,t,(x,y,h,j,b)=>{fill(oval(x,y,2.6+b*.5),'green',8);fill(oval(x,y,1.3),'straw',9)})}),
'aura/set-star-aura':aura((t,i)=>{
 // the wheel of the sky, turning by one star each loop
 for(const[r,n,d]of[[92,12,1],[74,9,-1]]){for(let j=0;j<120;j++){const a=j/120*TAU;fill(oval(80+Q(a)*r,152+S(a)*r*1.42,.9),r>80?'gold':'blue',r>80?(j%2?7.4:4):(j%2?7.6:5))}for(let j=0;j<n;j++){const a=(j+d*t)/n*TAU,x=80+Q(a)*r,y=152+S(a)*r*1.42;j%3?star(x,y,4.4,r>80?'gold':'straw'):r>80?(draw(oval(x,y,6.6),['blue','violet','teal','orange'][j/3|0]??'red',{mat:'satin',r:6,sh:0,ol:1.6}),j==3&&(line([[x-10,y+2.4],[x,y+1],[x+10,y-3]],['gold',8],2))):star(x,y,3.2,'straw')}}
 for(const[x,y,a]of[[-26,70,.2],[178,214,.7],[166,30,.45]]){const k=(t+a)%1,X=x+k*26,Y=y+k*20,z=Math.min(1,Math.min(k,1-k)*5);if(z>.2){line([[X,Y],[X-14*z,Y-11*z]],['teal',8],2.4,{taper:1});sparkle(X,Y,3.6*z)}}
 for(let j=0;j<44;j++){const x=-40+hash(j,1)*240,y=8+hash(j,2)*284,b=S((t+hash(j,3))*TAU);if(b>-.3)sparkle(x,y,(.8+hash(j,4)*2)*(.6+b*.4),hash(j,5)>.7?'gold':hash(j,5)>.4?'blue':'white',9)}}),
};
