// The three sets for a hero's first days: Roadwarden, Ember Squire and Moonbrook Apprentice, and the small glow each finished set gives.
import {draw,poly,blob,oval,tube,limb,cut,meet,both,fill,line,hash,gem,sparkle,place,seam,groove} from './kit.mjs';
import {cut4} from './items.mjs';
const {legs,band,torso,folds,sleeve,boot,sole,grain,weave}=cut4,S=Math.sin,Q=Math.cos,TAU=Math.PI*2;
const bronze={mat:'metal',r:5,sh:3,ol:1.6,lo:1.2,hi:8},iron={mat:'metal',r:4,sh:3,ol:1.6},hide={mat:'leather',r:5,sh:4,tex:grain()};
const aura=f=>Object.assign(f,{frames:8});
const patch=(m,x,y,w,h,ramp,a=0,o={})=>{const p=place(x,y,a,[[-w,-h],[w,-h],[w,h],[-w,h]]);draw(m(poly(p)),ramp,{r:3,sh:2,ol:1.4,tex:weave,...o});const q=place(x,y,a,[[-w+1.4,-h+1.4],[w-1.4,-h+1.4],[w-1.4,h-1.4],[-w+1.4,h-1.4],[-w+1.4,-h+1.4]]);seam(m(q),'linen',8,{gap:2,len:3})};
const moon=(x,y,r,c='white',d=1)=>fill(cut(oval(x,y,r),oval(x+d*r*.5,y-r*.22,r*.82)),c,(u,v)=>v>y+r*.4?7.6:9);
const coat=(ramp,o={},y=226)=>both((m,s)=>draw(m(poly([[52,174],[77,176],[75,y-2],[62,y+4],[41,y-1],[45,200]])),ramp,{r:14,soft:7,sh:5,tex:weave,folds:[[m([[58,184],[53,204],[50,y-6]]),3,1.8],[m([[66,184],[65,206],[64,y-4]]),2.6,-1.6]],...o}));
export const firstsets={
// ================================================================ Roadwarden
'hat/set-road-hat'(){
 // one side of the brim is pinned up, the other has met a lot of rain
 draw(blob([[42,63],[45,40],[56,25],[70,29],[80,33],[92,26],[106,26],[116,42],[119,63],[80,70]]),'leather',{mat:'leather',r:19,soft:7,lo:.8,hi:7.4,tex:grain(),folds:[[[[66,30],[74,42],[80,52]],3,-2.2],[[[94,30],[88,42],[82,50]],2.6,1.6]]});
 draw(blob([[4,72],[24,60],[46,60],[80,68],[116,61],[132,50],[140,34],[149,38],[146,58],[132,73],[106,80],[80,81.6],[50,81],[26,82]]),'leather',{mat:'leather',r:9,soft:5,lo:1,hi:8,tex:grain(),folds:[[[[20,74],[50,75],[80,77],[110,74]],2.4,1.2]]});seam([[12,74],[32,78],[80,79],[112,76],[134,68],[144,52]],'straw',7,{gap:4,len:4});
 draw(blob([[41,53],[60,58],[80,60.6],[100,58],[119,52],[120.4,61],[100,66.6],[80,69],[60,67],[40,62]]),'green',{r:5,sh:3,tex:weave});
 // folded map in the band, and a feather that was simply found
 draw(poly(place(52,52,-.22,[[-7,-15],[7,-15],[7,9],[-7,9]])),'linen',{r:4,sh:3,lo:2.6});line(place(52,52,-.22,[[-4,-10],[1,-6],[-2,-1],[4,2]]),['red',5],1.7);line(place(52,52,-.22,[[0,-14],[0,3]]),-1.4,1.2);
 for(const s of[-1,1])line(place(52,52,-.22,[[2.6,-11.6],[5,-9],[2.6,-9],[5,-11.6]].map(([x,y])=>[x,y])),['red',4],1.1);
 draw(blob([[110,60],[116,40],[130,20],[137,12],[136,28],[126,46],[116,62]]),'teal',{mat:'satin',r:5,sh:2,lo:1.6,hi:8.4});line([[112,60],[122,40],[135,16]],['linen',8],1.5);for(let i=0;i<6;i++){const k=i/6,x=115+k*17,y=54-k*34;line([[x,y],[x+5,y-3]],-1.8,1.1)}
 draw(oval(110,60,4.6),'gold',{...bronze,r:4});fill(oval(109,59,1.3),'white',9)},
'jacket/set-road-coat'(){coat('green',{lo:.8,hi:7.4},232);both(m=>{seam(m([[43,226],[62,231],[74,226]]),'straw',7,{gap:3,len:4})});
 sleeve('green',{lo:.8,hi:7.4,tex:weave});both((m,s)=>{draw(m(poly([[23,165],[50,167],[49.6,183],[23,181.6]])),'leather',{...hide,r:6});for(const y of[170,177])seam(m([[24.6,y],[36,y+2.4],[48,y+1]]),'straw',8,{gap:3,len:3});patch(m,42.6,150,5.6,6,s>0?'leather':'straw',s>0?.2:-.1)});
 // short shoulder cape against the rain
 both((m,s)=>{draw(m(cut(blob(torso),poly([[72,112],[90,112],[90,186],[75,186],[76,150]]))),'green',{r:18,soft:7,lo:.8,hi:7.4,tex:weave,folds});draw(m(blob([[66,115],[50,119],[33,132],[29,149],[40,155],[56,157],[72,153],[77,136]])),'green',{r:12,soft:6,lo:1.6,hi:8.4,sh:6,tex:weave,folds:[[m([[50,124],[41,138],[38,152]]),2.6,1.6],[m([[61,122],[56,138],[55,154]]),2.6,-1.6]]});seam(m([[31.6,146.6],[41,151.6],[56,153.6],[71,150]]),'straw',8,{gap:3,len:4});
  draw(m(blob([[60,113],[71,115],[78,124],[74,134],[62,129],[54,121]])),'leather',{...hide,r:5,lo:1.4,hi:8});groove(m([[75,157],[74.6,190],[74,222]]),{d:-1.4});for(const y of[164,176])draw(m(oval(71,y,2.3)),'gold',{...bronze,r:2,sh:1,ol:1.2})});
 draw(oval(80,133,5.4),'gold',{...bronze,r:5});line([[80,129.4],[80,136.6]],['leather',2],1.5);line([[76.6,133],[83.4,133]],['leather',2],1.5);fill(poly([[78.6,132],[80,128.6],[81.4,132]]),'red',6)},
'pants/set-road-trousers'(){legs('leather',{mat:'cloth',lo:.8,hi:6.6,tex:weave},1);both((m,s)=>{patch(m,63,238,8.6,8.6,s>0?'straw':'green',s>0?.09:-.12);seam(m([[52.6,196],[51.6,226],[54,262]]),'straw',7,{gap:3,len:4});if(s<0)patch(m,68,212,4.6,5,'denim',.2);
  draw(m(blob([[50.4,259],[63,262],[75.2,259],[75,279],[63,281],[50.6,279]])),'linen',{r:6,sh:3,lo:2});for(let i=0;i<4;i++){const y=262+i*4.6;line(m([[50.6,y+(i%2?2.4:0)],[63,y+2.6],[75,y+(i%2?0:2.4)]]),-2.4,1.6)}});band('leather','gold');draw(poly([[90,188],[102,187],[102.6,203],[96.6,206],[90.6,203]]),'leather',{...hide,sh:4});draw(poly([[89,187],[103,186],[103,194],[96,198],[89,195]]),'leather',{...hide,lo:2.4,hi:8.6,sh:2});fill(oval(96,195,1.4),'gold',8)},
'shoes/set-road-boots'(){boot('leather',250,{tex:grain(),lo:.8,hi:7.2});both((m,s)=>{draw(m(blob([[47.6,248],[63,251],[79.4,248],[80,260],[63,264.6],[47.4,260]])),'straw',{...hide,r:6,lo:1.6,hi:8});seam(m([[49,257],[63,261],[78.4,257]]),'leather',2,{gap:3,len:4});
  for(const y of[267,275]){draw(m(poly([[49.4,y],[78,y],[78,y+4.4],[49.4,y+4.4]])),'leather',{...hide,r:2,ol:1.2,sh:2,lo:2.6,hi:8.6});draw(m(cut(poly([[56,y-1.6],[64,y-1.6],[64,y+6],[56,y+6]]),poly([[58.4,y+.6],[61.6,y+.6],[61.6,y+3.8],[58.4,y+3.8]]))),'gold',{...bronze,r:2,ol:1,sh:1})}
  line(m([[45,287],[52,282.6],[60,284.6]]),1.8,2.2,{taper:2});for(let i=0;i<9;i++)fill(m(oval(45+i*3.7,291-hash(i,s)*3.4,1+hash(i,2))),'straw',5+hash(i,4)*3,{on:true})});sole('leather',291,5,{lo:.4,hi:5})},
'back/set-road-satchel'(){
 // bedroll and a pan, seen from the front only at the edges
 draw(blob([[40,150],[80,146],[120,150],[122,190],[118,226],[80,232],[42,226],[38,190]]),'leather',{...hide,r:18,lo:.6,hi:6.4});
 draw(tube([[24,132],[80,128],[136,132]],14),'straw',{r:13,soft:4,lo:1.4,hi:8,tex:weave});for(const x of[24,136]){draw(oval(x,132,10,13.6),'straw',{r:8,ol:1.6,sh:0,lo:2});for(const k of[9,5.6,2.6])line(Array.from({length:13},(_,i)=>[x+Q(i/12*TAU)*k*.72,132+S(i/12*TAU)*k]),['leather',3],1.3)}for(const x of[42,118]){draw(poly([[x-3,117],[x+3,117],[x+3,147],[x-3,147]]),'leather',{...hide,r:3,sh:2})}
 draw(tube([[131,150],[137,170],[138,196]],2.4),'steel',{...iron,r:2});draw(oval(139,213,13,14),'steel',{...iron,r:9,lo:1,hi:6.6});fill(oval(138,212,8.6,9.6),'steel',(x,y)=>4.6-(x+y-350)*.12)},
'back/set-road-satchel.front'(){
 draw(tube([[62,117],[70,136],[88,162],[107,190]],3.6),'leather',{...hide,r:4,sh:4,lo:2.2,hi:8.6});seam([[60,118],[68.4,137],[86.4,163],[105.4,191]],'straw',8,{gap:3,len:3});draw(cut(poly(place(83,154,.97,[[-5,-5.4],[5,-5.4],[5,5.4],[-5,5.4]])),poly(place(83,154,.97,[[-2,-2.6],[2,-2.6],[2,2.6],[-2,2.6]]))),'gold',{...bronze,r:2,ol:1.4,sh:2});
 draw(blob([[96,190],[112,187],[128,190],[130,206],[126,221],[112,224],[98,221],[94,206]]),'leather',{...hide,r:9,lo:1.2,hi:7});draw(blob([[95,188],[112,185],[129,188],[129,203],[112,212],[95,203]]),'leather',{...hide,r:7,lo:2.6,hi:9,sh:4});seam([[97.6,201],[112,208.4],[126.6,201]],'straw',8,{gap:3,len:3});draw(oval(112,209.6,3.6),'gold',{...bronze,r:3,sh:1});
 draw(tube([[126,191],[133,190],[132,200]],1.5),'linen',{r:1.5,sh:0,ol:1.2});draw(oval(132,204,3.4,4.2),'red',{mat:'satin',r:3,sh:1,ol:1.4})},
'held/set-road-staff'(){const x=126;
 draw(tube([[x,294],[x-1.6,250],[x+1,200],[x-1,140],[x+1,88],[x-1,66]],t=>4.2-t*.8),'leather',{mat:'leather',r:4,lo:.8,hi:8,tex:(u,v)=>S(v*.16+S(u*.5)*2)>.8?-1.4:0});draw(poly([[x-5,286],[x+5,286],[x+2.4,299],[x-2.4,299]]),'steel',iron);
 // a crook with a little lantern
 draw(tube([[x-1,68],[x-3,50],[x+4,34],[x+17,32],[x+23,42]],t=>3.6-t*1.2),'leather',{mat:'leather',r:4,lo:.8,hi:8});for(const[y,a]of[[112,.5],[232,-.4]])draw(oval(x+(a>0?2.6:-2.8),y,2.6,3.4),'leather',{mat:'leather',r:3,ol:1.2,sh:0,lo:2,hi:7});
 for(let i=0;i<46;i++){const a=hash(i)*TAU,d=13+hash(i,3)*10;fill(oval(x+23+Q(a)*d,63+S(a)*d,hash(i,5)>.7?1:.6),'gold',hash(i,7)>.5?8.6:7,{under:true})}
 line([[x+23,41],[x+23,49]],['steel',3],1.6);draw(poly([[x+16,55],[x+30,55],[x+31,73],[x+15,73]]),'orange',{mat:'satin',r:9,lo:5,hi:9.4,sh:0});fill(blob([[x+20,71],[x+20,65],[x+23,58],[x+26,65],[x+26,71]]),'white',9);for(const k of[15.4,30.6])line([[x+k,55],[x+k,73]],['steel',3],2.4,{straight:true});draw(poly([[x+13,56],[x+18,48],[x+28,48],[x+33,56]]),'steel',{...iron,r:3,lo:1});draw(poly([[x+13,72],[x+33,72],[x+32,77],[x+14,77]]),'steel',{...iron,r:2,lo:1});
 // notches for every town, and a green rag from the first one
 for(let i=0;i<6;i++)line([[x-3,154+i*5],[x+2.4,153+i*5]],-3,1.5);draw(tube([[x-4,96],[x+4,97]],3.4),'green',{r:3,sh:2});draw(tube([[x+4,97],[x+13,103],[x+11,114],[x+18,121]],t=>3.4-t*1.4),'green',{r:3,sh:0,ol:1.5});draw(tube([[x+4,98],[x+7,110],[x+4,120]],t=>2.8-t),'green',{r:3,sh:0,ol:1.5});
 draw(poly([[x-5,186],[x+5,186],[x+5,212],[x-5,212]]),'linen',{r:4,sh:0,lo:2});for(let y=188;y<212;y+=4)line([[x-5,y+2],[x+5,y]],-2.4,1.3)},
// ================================================================ Ember Squire
'hat/set-ember-helm'(){
 // a small brush of a plume, still growing
 draw(blob([[74,26],[70,12],[76,0],[86,-6],[84,3],[93,0],[90,9],[97,10],[90,20],[86,27]]),'red',{mat:'satin',r:7,sh:0,lo:1.2,hi:8.6});for(const p of[[[79,24],[77,12],[82,2]],[[83,24],[84,13],[90,6]]])line(p,['orange',7],1.6,{taper:2});
 draw(blob([[38,72],[38,48],[48,30],[64,21],[80,18],[96,21],[112,30],[122,48],[122,72],[80,78]]),'orange',{mat:'metal',r:24,soft:7,lo:1,hi:7.4,sh:4});draw(tube([[80,18],[80,40],[80,68]],3.6),'gold',{...bronze,r:4});
 // the dent has a story, and the story gets better every time
 groove([[96,36],[103,41],[106,48]],{d:-2.6});line([[97,39],[103,44]],1.8,1.4);
 draw(blob([[31,65],[56,71],[80,73],[104,71],[129,65],[131,76],[104,82.4],[80,84],[56,82.4],[29,76]]),'gold',{...bronze,r:6,hi:8.6});for(const x of[38,52,66,94,108,122])fill(oval(x,75.6-Math.abs(x-80)*.07+3,1.6),'straw',9);
 both((m,s)=>{draw(m(blob([[31,76],[43,79],[45,98],[40,112],[33,106],[29,92]])),'orange',{mat:'metal',r:7,lo:1,hi:7.4,sh:4});line(m([[33,80],[33,94],[38,107]]),['gold',7],1.6);draw(m(oval(36.6,84,3.2)),'gold',{...bronze,r:3,ol:1.2,sh:1})});
 gem(80,74,5.4,6.6,'red',{set:['gold',1.6]});sparkle(78.4,71,1.6)},
'jacket/set-ember-gambeson'(){
 // quilted, padded and singed at the hem
 const quilt=(x,y,t)=>{const a=((x+y)%18+18)%18,b=((x-y)%18+18)%18;return a<2||b<2?-2.2:a<4||b<4?.8:0};
 draw(blob([[54,172],[80,176],[106,172],[111,216],[96,221],[80,218],[64,221],[49,216]]),'red',{r:13,lo:.6,hi:7.2,tex:quilt});both(m=>line(m([[50,212],[64,217],[80,214]]),['orange',6.4],2.6));line([[80,182],[80,217]],-3,2);
 sleeve('red',{lo:.6,hi:7.2,tex:quilt});draw(blob(torso),'red',{r:20,soft:7,lo:.6,hi:7.4,tex:quilt});draw(poly([[74,123],[86,123],[85.6,176],[74.4,176]]),'leather',{...hide,r:4});for(const y of[134,146,158]){line([[71,y],[89,y]],['ink',0],4.4,{straight:true});line([[71,y],[89,y]],['straw',7],2.2,{straight:true});for(const x of[70,90])draw(oval(x,y,2.4),'gold',{...bronze,r:2,ol:1.2,sh:1})}
 draw(blob([[62,113],[80,110],[98,113],[99,124],[80,130],[61,124]]),'leather',{...hide,r:6,lo:1.6});
 // one real shoulder plate. The other is still being paid off
 both((m,s)=>{if(s>0){for(const[k,w]of[[2,13],[1,15.4],[0,17.6]])draw(m(blob([[62-k*3,118+k*9],[49,115+k*9],[34-k*1.4,124+k*9],[28-k*.4,137+k*9],[36,145+k*8],[50,138+k*8]])),'orange',{mat:'metal',r:9,lo:1,hi:7.8,sh:3});line(m([[29.6,136],[36,142.6],[49,136]]),['gold',7.4],2);draw(m(oval(47,125,4.2)),'gold',{...bronze,r:4,sh:2});fill(m(oval(46,124,1.2)),'white',9)}
  else{draw(m(blob([[62,117],[49,115],[35,124],[30,138],[40,146],[55,141]])),'leather',{...hide,r:8,lo:1.4});seam(m([[33,138],[40.6,142.6],[54,138]]),'straw',8,{gap:3,len:4});patch(m,46,129,4.4,4.4,'red',.3)}});
 draw(poly([[53,171],[107,171],[108,181],[52,181]]),'leather',{...hide,r:4});draw(cut(oval(80,176,7.4,6.4),oval(80,176,4,3.2)),'gold',{...bronze,r:3,sh:2});
 // the badge: one small flame
 fill(blob([[93,166],[92,159],[96,151],[98,157],[102,161],[100,167],[96.6,168.4]]),'orange',7.4);fill(blob([[95,166],[95,161],[97,157],[99.6,163],[98.4,167]]),'straw',8.6)},
'gloves/set-ember-gauntlets'(){both((m,s)=>{draw(m(blob([[24.6,186],[34,184],[44,186],[46,199],[42,208],[33,211],[25.4,207],[23,197]])),'leather',{...hide,r:9,sh:0,lo:.8,hi:7});for(const x of[29.4,34.2,38.8])line(m([[x,202],[x+.4,209.4]]),-2.6,1.4);
  draw(m(blob([[22.6,168],[36,173],[49.4,169],[48,187],[35,192],[23,186]])),'orange',{mat:'metal',r:8,lo:1,hi:7.8,sh:4});line(m([[23,171],[36,176],[49,172]]),['gold',7.6],2);line(m([[23.6,184],[35,189.4],[47.6,184.6]]),['gold',6.4],1.6);
  draw(m(blob([[26,191],[34,189],[42.6,191],[42.4,199],[34,202],[26,199]])),'orange',{mat:'metal',r:5,lo:1.4,hi:8,sh:2});fill(m(oval(35.4,181,2.2)),'red',6.4);fill(m(oval(34.8,180.2,.8)),'white',9)})},
'pants/set-ember-legs'(){legs('leather',{mat:'cloth',lo:.6,hi:6,tex:weave},1);both((m,s)=>{for(const p of[[[52,196],[50.6,222]],[[60,198],[59.4,224]],[[69,200],[69,224]]])line(m(p),-1.8,1.4);draw(m(poly([[45.6,194],[54.6,196],[56,221],[49.6,226],[44,220]])),'red',{r:6,sh:4,lo:.8,hi:7.4,tex:weave});line(m([[45,217],[49.8,222],[55.6,217.6]]),['orange',6.6],2);
  draw(m(blob([[51,233],[63,227.6],[75,233],[77,243],[63,251.6],[50.4,243]])),'orange',{mat:'metal',r:7,lo:1,hi:8,sh:4});draw(m(oval(63,239.6,5)),'gold',{...bronze,r:5,sh:2});fill(m(oval(61.6,238,1.3)),'white',9);line(m([[50.6,255],[63,259],[76.6,255]]),['leather',7],2.4)});band('red','gold')},
'shoes/set-ember-boots'(){boot('leather',256,{tex:grain(),lo:.6,hi:6.4});both((m,s)=>{draw(m(poly([[53,256],[63,252],[74.4,256],[73.6,277],[63,280.6],[53.6,277]])),'orange',{mat:'metal',r:7,lo:1,hi:7.6,sh:4});line(m([[63,254],[63,279]]),1.8,1.6);for(const y of[262,271])line(m([[50,y],[63,y+2],[77,y]]),['leather',6.4],2.6);
  draw(m(blob([[42.6,291],[44.6,283],[52,278.6],[61,280],[66,286],[65,292]])),'orange',{mat:'metal',r:7,lo:1,hi:8,sh:2});line(m([[44,288.6],[53,286],[65,288.6]]),['gold',7.6],1.6);for(const x of[49,56])fill(m(oval(x,283,1.1)),'straw',9)});sole('leather',291,5,{lo:.4,hi:4.6})},
'held/set-ember-sword'(){const a=.2,T=v=>place(126,199,a,v),P=v=>poly(T(v));
 // practice steel, blunt on purpose, that somehow kept the heat of the forge
 for(let i=0;i<50;i++){const k=hash(i),d=6+hash(i,3)*7;fill(oval(...T([[(hash(i,2)>.5?1:-1)*d,-24-k*92]])[0],hash(i,5)>.7?1.1:.6),'orange',hash(i,7)>.5?8.4:6.4,{under:true})}
 draw(P([[-5.6,-14],[-5.4,-106],[-3,-116],[3,-116],[5.4,-106],[5.6,-14]]),'steel',{mat:'metal',r:12,lo:3,hi:8.8,ol:2});fill(P([[-1.8,-16],[-1.8,-103],[0,-107],[1.8,-103],[1.8,-16]]),'orange',(x,y)=>8.6-Math.abs(S(y*.21+x*.3))*2.4);line(T([[-4,-18],[-4,-104]]),['steel',9],1.3,{straight:true});for(const[y,s]of[[-48,1],[-82,-1],[-70,1]])fill(P([[s*5.8,y-2.4],[s*3.6,y],[s*5.8,y+2.4]]),'ink',0);
 draw(P([[-20,-15],[-18,-10],[18,-10],[20,-15],[17,-18],[-17,-18]]),'orange',{...bronze,r:4,hi:7.8});for(const s of[-1,1])draw(oval(...T([[s*20,-14]])[0],3.8),'gold',{...bronze,r:3});draw(P([[-3,-9],[3,-9],[2.8,15],[-2.8,15]]),'red',{mat:'leather',r:3,sh:0});for(let y=-7;y<14;y+=3.4)line(T([[-3,y+1.4],[3,y-.6]]),['straw',7],1.3);draw(oval(...T([[0,19]])[0],5.2),'orange',{...bronze,r:6,hi:7.8});gem(...T([[0,-14]])[0],3.4,3.4,'red',{kind:'o',set:['gold',1.3]});sparkle(...T([[-3,-98]])[0],3.4)},
// ================================================================ Moonbrook Apprentice
'hat/set-moon-cap'(){
 // a soft cap that has fallen asleep to one side
 draw(blob([[44,64],[44,42],[56,20],[78,6],[104,4],[128,14],[143,34],[148,56],[141,60],[131,44],[120,36],[117,50],[116,64],[80,72]]),'night',{r:18,soft:7,lo:.8,hi:8,tex:weave,folds:[[[[58,30],[72,26],[96,24]],3,-2],[[[52,46],[70,42],[104,38]],3,1.8],[[[112,18],[124,28],[134,44]],3,1.6]]});
 for(const[x,y,r]of[[62,38,2.4],[96,16,1.8],[84,34,1.4],[124,24,1.6],[104,50,2],[70,20,1.3]])sparkle(x,y,r,'white',9);moon(82,48,7);
 draw(blob([[30,62],[56,58],[80,57],[104,58],[130,62],[133,74],[122,82],[80,87],[38,82],[27,74]]),'violet',{r:10,soft:5,lo:4,hi:9.4,sh:4,tex:weave,folds:[[[[40,64],[46,72],[42,80]],2.2,-1.4],[[[66,60],[69,72],[66,84]],2.4,-1.4],[[[94,60],[91,72],[94,84]],2.4,1.4],[[[120,64],[114,72],[118,80]],2.2,1.4]]});
 // the bell at the end is a moon
 line([[144.6,57],[146,64]],['steel',7],1.8);draw(oval(146,71,8),'steel',{...iron,r:7,hi:9.4});fill(cut(oval(146,71,6.6),oval(149.4,69,5.6)),'white',9);sparkle(142,66,2)},
'jacket/set-moon-robe'(){
 both((m,s)=>{draw(m(poly([[53,172],[79,175],[76,252],[62,259],[37,253],[43,206]])),'violet',{r:16,soft:7,sh:5,lo:3.4,hi:9.2,tex:weave,folds:[[m([[57,186],[50,218],[46,250]]),3.2,2.2],[m([[65,186],[61,220],[58,254]]),3,-2.2],[m([[72,190],[70,222],[69,252]]),2.6,1.6]]});draw(m(poly([[37.6,240],[62,246],[76.4,240],[76,252],[62,259],[37,253]])),'night',{r:5,sh:0,ol:0,lo:1,hi:7});line(m([[38,240.6],[62,246.6],[76.4,240.6]]),['steel',8.6],1.8);for(const[x,y]of[[46,248.6],[56,251],[67,249.6]])moon(...m([[x,y]])[0],2.7,'white',s)});
 // wide sleeves with a lake for a lining
 both((m,s)=>{draw(m(limb([48,135,15.4,34,178,17.6])),'violet',{r:15,soft:7,lo:3.4,hi:9.2,tex:weave,folds:[[m([[34,150],[44,158],[56,154]]),2.4,-1.8],[m([[26,164],[30,176],[28,190]]),3,1.8],[m([[40,164],[41,178],[40,192]]),2.6,-1.6]]});draw(m(blob([[13.6,180],[34,190],[53,183],[53.4,193],[34,201],[12.6,191]])),'night',{r:5,sh:3,lo:1,hi:7});line(m([[13.6,181],[34,191],[53,184]]),['steel',8.6],1.7);sparkle(...m([[27,193]])[0],1.6);sparkle(...m([[41,192]])[0],1.3)});
 draw(blob(torso),'violet',{r:20,soft:7,lo:3.4,hi:9.2,tex:weave,folds});draw(poly([[68,117],[92,117],[86,150],[80,163],[74,150]]),'linen',{r:7,sh:3,lo:2.4});line([[80,128],[80,158]],-2,1.4);both(m=>{line(m([[66,117],[72.6,149],[79.6,164]]),['ink',0],5);line(m([[66,117],[72.6,149],[79.6,164]]),['steel',8.4],2.6)});
 draw(blob([[53,168],[80,172],[107,168],[108,179],[80,184],[52,179]]),'night',{mat:'satin',r:5,sh:5,lo:1,hi:7.6});for(const p of[[[86,180],[91,196],[89,212]],[[84,180],[85,194],[82,204]]])draw(tube(p,t=>2.4+t*1.4),'night',{mat:'satin',r:3,sh:3,lo:1,hi:7.6});draw(oval(80,176,6),'steel',{...iron,r:5});moon(80,176,4,'white')},
'pants/set-moon-legs'(){legs('night',{lo:.8,hi:7,tex:weave},1);both((m,s)=>{for(const[x,y,r]of[[56,208,1.8],[69,218,1.4],[58,230,1.3],[67,246,1.9],[56,252,1.2]])sparkle(...m([[x,y]])[0],r);moon(...m([[62,220]])[0],4.2,'white',s);draw(m(blob([[50,264],[63,267],[77.4,264],[77,279],[63,281.6],[50.4,279]])),'violet',{r:6,sh:3,lo:3.6,hi:9.2,tex:weave});line(m([[50.4,266],[63,269],[77,266]]),['steel',8.6],1.8)});band('violet','steel')},
'shoes/set-moon-slippers'(){both((m,s)=>{draw(m(blob([[52,270],[63,272.6],[76,270],[78,283],[78.6,293],[58,294],[44,293],[37,286],[34.6,276],[38,272],[41.6,279],[49,279]])),'violet',{r:8,sh:2,lo:3.4,hi:9.2,tex:weave,folds:[[m([[46,285],[54,282],[62,284]]),2,1]]});draw(m(oval(36,271.6,3.6)),'steel',{...iron,r:3,sh:0});draw(m(blob([[50.6,267],[63,269.6],[77,267],[77.6,274],[63,277.4],[50,274]])),'night',{r:4,sh:3,lo:1,hi:7});line(m([[51,268.6],[63,271],[76.6,268.6]]),['steel',8.6],1.6);moon(...m([[62,285]])[0],3.8,'white',s);sparkle(...m([[71,286]])[0],1.4)});sole('night',291.6,4.4,{lo:1,hi:6})},
'back/set-moon-capelet'(){const B=blob([[56,116],[80,112],[104,116],[126,138],[132,176],[136,222],[120,234],[106,225],[93,236],[80,226],[67,236],[54,225],[40,234],[24,222],[28,176],[34,138]]);draw(B,'night',{mat:'satin',r:22,soft:6,lo:.6,hi:6.6,folds:[-3,-2,-1,1,2,3].map(i=>[[[80+i*8,140],[80+i*12,184],[80+i*16,226]],3,i%2?2.2:-1.8])});
 for(let i=0;i<20;i++){const x=28+hash(i,1)*104,y=140+hash(i,2)*76;if(B.m(x,y))sparkle(x,y,hash(i,3)>.7?2:1,'white',9)}for(const[x,r]of[[38,5],[122,5]])moon(x,196,r+1.6,'white',x<80?1:-1);const hem=[[24,220],[40,231],[54,222],[67,233],[80,223],[93,233],[106,222],[120,231],[136,220]];line(hem,['violet',4],4.6,{within:B});line(hem,['violet',8],2.4,{within:B})},
'back/set-moon-capelet.front'(){both(m=>{draw(m(blob([[34,129],[47,117],[60,113],[71,118],[78,129],[64,137],[46,145],[34,140]])),'night',{mat:'satin',r:9,soft:5,lo:.8,hi:7,folds:[[m([[42,132],[56,124],[68,121]]),2.4,1]]});line(m([[35,139],[46,143],[63,135.6],[76.6,129]]),['violet',4],4);line(m([[35,138.4],[46,142.4],[63,135],[76.6,128.4]]),['violet',8.4],2.2);sparkle(...m([[49,128]])[0],1.8);sparkle(...m([[60,122]])[0],1.2)});draw(oval(80,132,7.4),'steel',{...iron,r:6,hi:9.4});moon(80,132,5.2,'gold')},
'held/set-moon-book'(){const x=127,y=206;
 for(let i=0;i<56;i++){const a=hash(i)*TAU,d=19+hash(i,3)*12;fill(oval(x+Q(a)*d*1.1,y-10+S(a)*d,hash(i,5)>.7?1.1:.6),'violet',hash(i,7)>.5?8.8:7,{under:true})}
 // it opens by itself, usually at the page about tea
 draw(poly([[x-25,y-9],[x,y-3],[x+25,y-9],[x+26,y+13],[x,y+20],[x-26,y+13]]),'night',{mat:'leather',r:5,sh:0,lo:1.4,hi:7.6});for(const s of[-1,1]){draw(poly([[x,y-2],[x+s*5,y-9],[x+s*14,y-13],[x+s*23,y-11],[x+s*23,y+9],[x+s*13,y+8],[x+s*5,y+11],[x,y+16]]),'linen',{r:7,sh:0,ol:1.6,lo:3.4,hi:9.2});for(let k=0;k<4;k++)line([[x+s*5,y-3+k*4],[x+s*12,y-6.4+k*4],[x+s*20,y-5.4+k*4]],['violet',k==1?5:3.4],1.3)}
 line([[x,y-2],[x,y+16]],['ink',0],2);fill(cut(oval(x+13,y-1,5),oval(x+15.6,y-2.4,4)),'gold',7);
 draw(tube([[x+3,y+16],[x+5,y+25],[x+2,y+33]],t=>2.4-t*.5),'violet',{mat:'satin',r:2,sh:0,ol:1.4,lo:3});for(const[a,b,r]of[[-12,-24,3.4],[2,-31,4.6],[15,-24,2.6]])sparkle(x+a,y+b,r,a?'white':'gold',9)},
// ================================================================ a small glow for each finished set
'aura/set-road-aura':aura((t,i)=>{
 // the road itself: dust at the heels and a few leaves that decided to come along
 for(let j=0;j<16;j++){const k=(hash(j,1)+t)%1,s=j%2?1:-1,x=80+s*(24+k*66),y=293-hash(j,2)*6-k*14,r=(2.4+hash(j,3)*4)*(1-k*.6);fill({m:(u,v)=>Math.hypot(u-x,(v-y)*1.4)<r&&(k<.4||(Math.floor(u*2)+Math.floor(v*2))%2==0),b:[x-r,y-r,x+r,y+r]},'straw',6.6-k*2)}
 for(let j=0;j<9;j++){const k=(j/9+t)%1,x=-18+k*196,y=250-hash(j,1)*190+S((k*2+hash(j,2))*TAU)*9,a=k*TAU*2+j,z=Math.min(1,Math.min(k,1-k)*7);if(z<.3)continue;const p=place(x,y,a,[[0,5*z],[3*z,0],[0,-5*z],[-3*z,0]]);draw(blob(p),['green','orange','straw'][j%3],{mat:'satin',r:2,sh:0,ol:1.2});line(place(x,y,a,[[0,4*z],[0,-4*z]]),-2,1)}}),
'aura/set-ember-aura':aura((t,i)=>{
 for(let j=0;j<44;j++){const a=j/44*TAU;if((j+i)%4<2)fill(oval(80+Q(a)*62,291+S(a)*8,1.5,1),'orange',j%3?6.4:8.4)}
 for(let j=0;j<30;j++){const k=(hash(j,1)+t)%1,x=80+(hash(j,2)-.5)*158+S((k+hash(j,3))*TAU)*5,y=292-k*(120+hash(j,4)*130),r=(1.1+hash(j,5)*1.8)*(1-k*.6);if(r<.6)continue;fill(oval(x,y,r+.9),'red',4);fill(oval(x,y,r),'orange',8);if(r>1.6)fill(oval(x,y,r*.45),'white',9)}}),
'aura/set-moon-aura':aura((t,i)=>{
 // ripples of a quiet brook, with the moon broken up in it
 for(let k=0;k<3;k++){const q=(k/3+t/3*1)%1,q2=(k+t)/3,r=26+q2*62;for(let j=0;j<90;j++){const a=j/90*TAU;if((j+k*2)%6<4)fill(oval(80+Q(a)*r,290+S(a)*r*.14,1.4,.8),k%2?'violet':'blue',8.6-q2*3)}}
 for(let j=0;j<7;j++){const a=(j+t)/7*TAU,x=80+Q(a)*80,y=170+S(a*2+j)*8+(hash(j,2)-.5)*150;if(S(a)>-.9){if(j%2)moon(x,y,5,'white');else sparkle(x,y,3,'violet',9)}}
 for(let j=0;j<14;j++){const b=S((t+hash(j,3))*TAU);if(b>0)sparkle(-24+hash(j,1)*208,30+hash(j,2)*240,1+b*1.4,j%3?'white':'violet',9)}}),
};
