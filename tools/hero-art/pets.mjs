// The legendary and mythic pets, in four frames each: at rest, wings up, wings halfway, wings down. js/ui/petmoves.js says when each one shows.
import {nudge,draw,poly,blob,oval,tube,cut,meet,fill,line,hash,gem,sparkle,place,shade} from './kit.mjs';
const S=Math.sin,Q=Math.cos,TAU=Math.PI*2,C=166,gold={mat:'metal',r:4,sh:3,ol:1.6};
const UP=[.2,-.12,.05,.62],TAIL=[0,3.4,1.6,-3]; // how far a wing turns and how far a tail tip swings, in each frame
const eye=(x,y,a,b,ramp,slit)=>{fill(oval(x,y,a+1.2,b+1.2),'ink',0);fill(oval(x,y,a,b),ramp,(u,v)=>v<y-b*.3?2.4:v<y+b*.3?5:8);fill(oval(x+a*.04,y,slit?a*.3:a*.52,b*(slit?.8:.62)),'ink',0);fill(oval(x-a*.36,y-b*.4,a*.36,b*.3),'white',9);fill(oval(x+a*.4,y+b*.46,a*.2,b*.16),'white',9)};
const scale=(X,Y,t)=>{const r=Math.floor(Y/6),u=(X+(r&1)*4)%8-4,v=Y%6;return t>1&&Math.abs(Math.hypot(u,v-1)-4)<.7?-1.1:t>5&&hash(X>>3,Y/6|0)>.8?.7:0};
const claws=(x,y,n=3,w=2.5)=>{for(let i=0;i<n;i++){const u=x+(i-(n-1)/2)*w;fill(poly([[u-1.3,y-1.6],[u+1.3,y-1.6],[u,y+1.9]]),'ink',0);fill(poly([[u-.8,y-1.6],[u+.8,y-1.6],[u,y+1.2]]),'straw',8.6)}};
const flame=(x,y,r,h,lean=0)=>{const f=(k,ramp,t,o)=>{const a=r*k,b=h*k;(o?draw:fill)(blob([[x-a,y-a*.5],[x-a*.7,y-b*.5],[x-a*.2+lean*k,y-b*.72],[x+lean*k,y-b],[x+a*.45+lean*.6*k,y-b*.62],[x+a,y-a*.6],[x+a*.6,y+a*.6],[x-a*.6,y+a*.6]]),ramp,o??t)};f(1,'red',0,{mat:'glow',r:4,sh:0,lo:4,hi:6,ol:1.6});f(.76,'orange',6);f(.52,'straw',7);f(.28,'white',9)};
// A wing of skin over long fingers. Points go outward from the shoulder, and s is the side.
function batwing(s,x,y,turn,skin,bone,{tips,wrist,glow=0,vein=1}){
 const T=v=>place(0,0,s*turn,v.map(([a,b])=>[s*a,b])).map(([a,b])=>[x+a*.78,y+b]),edge=[[0,3]];tips.forEach(([a,b],i)=>{if(!i){edge.push([wrist[0]*.45,wrist[1]*.62],wrist,[a,b]);return}const p=tips[i-1],mx=(p[0]+a)/2,my=(p[1]+b)/2,k=i==tips.length-1?.2:.26;edge.push([mx-(mx-wrist[0])*k,my-(my-wrist[1])*k],[a,b])});edge.push([2,9]);
 const w=T(edge);draw(poly(w),skin,{mat:'satin',r:9,soft:5,ol:2,tex:(X,Y,t)=>{const px=X/2,py=Y/2,d=Math.hypot(px-x,py-y);return glow*(d/34-.5)+(hash(X>>1,Y>>2)>.86?-.6:0)}});
 for(const[i,t]of tips.entries()){const end=T([wrist,[(wrist[0]+t[0])/2+(i?1.5:0),(wrist[1]+t[1])/2-(i?1:0)],t]);if(vein)line(end.map(([a,b])=>[a+1.2,b+1]),-2.2,3,{taper:1});draw(tube(end,q=>1.7-q*1.1),bone,{mat:'satin',r:2,ol:1.1,sh:1})}
 draw(tube(T([[0,3],[wrist[0]*.5,wrist[1]*.55],wrist]),q=>3.4-q*1.2),bone,{mat:'satin',r:3,ol:1.6,sh:2});const[cx,cy]=T([wrist])[0];draw(poly([[cx-1.6,cy+1],[cx+s*1.4,cy-6],[cx+1.8,cy+1]]),'straw',{r:2,ol:1.2,sh:0});
}
// A wing of feathers in three rows, from the longest behind to the shortest in front.
function feathers(s,x,y,turn,rows){for(const{n,from,to,len,w,ramp,tip,r0=0}of rows)for(let i=n-1;i>=0;i--){const k=i/(n-1),a=turn+from+(to-from)*k,l=len*(1-Math.abs(k-.16)*.52),T=v=>place(x+s*(r0*Q(a)),y+r0*S(a),0,v.map(([u,v2])=>[s*(u*Q(a)-v2*S(a))*.72,u*S(a)+v2*Q(a)]));
 const f=blob(T([[0,-w*.4],[l*.5,-w*.7],[l*.88,-w*.42],[l,.4],[l*.82,w*.66],[l*.4,w*.6],[0,w*.4]]));draw(f,ramp,{mat:'satin',r:w*.8,ol:1.4,sh:3});if(tip)tip.forEach(([m,z],q)=>fill(meet(f,oval(...T([[l,0]])[0],l*z)),m,q?8.6:5.6,{on:true}));line(T([[2,0],[l*.55,-.4],[l*.92,.2]]),-1.7,1.2,{taper:1})}}

export const pets={
'pet/acc-drake'(_,f=0){nudge(-4);const u=UP[f],t=TAIL[f];
 const tail=[[176,288],[191,291],[201,284],[202+t*.5,273],[197+t,264]];draw(tube(tail,q=>6.4-q*4),'red',{mat:'satin',r:6,tex:scale});for(const[x,y,a]of[[192,285,-.7],[199.6,279,.1],[201+t*.4,271,.8]])draw(poly(place(x,y,a,[[-2.4,1],[0,-4.4],[2.4,1]])),'orange',{r:2,ol:1.2,sh:1});flame(197+t,265,5.4,17,t*.8);
 for(const s of[-1,1])batwing(s,C+s*9,252,u,'orange','red',{wrist:[14,-27],tips:[[23,-47],[31,-25],[30,-6],[20,6]],glow:4});
 draw(blob([[149,272],[152,254],[166,245],[180,254],[183,272],[181,288],[166,293],[151,288]]),'red',{mat:'satin',r:16,soft:6,tex:scale});
 for(const s of[-1,1])draw(blob([[C+s*9,276],[C+s*18,274],[C+s*21,284],[C+s*17,293],[C+s*8,292]]),'red',{mat:'satin',r:7,tex:scale,sh:4});
 // The belly holds its fire, so it is brightest in the middle.
 const belly=blob([[158,257],[166,252],[174,257],[176,274],[172,288],[166,290],[160,288],[156,274]]);draw(belly,'straw',{mat:'cloth',r:9,sh:0,ol:1.4,lo:3});fill(oval(166,272,6.4,10),'orange',(x,y)=>9-Math.hypot((x-166)/6.4,(y-272)/10)*4,{on:true,within:belly});fill(oval(166,273,3.4,6),'straw',9,{on:true});for(let i=0;i<5;i++)line([[156,260+i*6],[166,263+i*6],[176,260+i*6]],-2.4,1.6);
 for(const s of[-1,1]){draw(blob([[C+s*11,290],[C+s*16,286],[C+s*22,290],[C+s*21,296],[C+s*10,296]]),'red',{mat:'satin',r:4,sh:3});claws(C+s*16,295.4,3,3.4);draw(tube([[C+s*13,260],[C+s*14,268],[C+s*8,272]],q=>3.4-q*.6),'red',{mat:'satin',r:3,sh:3});claws(C+s*7,273.6,3,1.8)}
 // Horns, fins, head.
 for(const s of[-1,1]){draw(tube([[C+s*10,210],[C+s*17,200],[C+s*16,186]],q=>4.6-q*3.8),'straw',{mat:'satin',r:4});for(let i=0;i<4;i++)line([[C+s*(9.6+i*1.7),204-i*4.2],[C+s*(17+i*.7),203.6-i*4]],-2,1.4);draw(poly([[C+s*18,218],[C+s*31,208],[C+s*28,218],[C+s*33,223],[C+s*26,227],[C+s*28,234],[C+s*18,231]]),'orange',{mat:'satin',r:4,sh:3});for(const[a,b]of[[29,210],[31,222.6],[27,232]])line([[C+s*19,224],[C+s*a,b]],-2.4,1.5,{taper:1})}
 draw(blob([[143,226],[146,210],[156,202],[166,199],[176,202],[186,210],[189,226],[183,239],[166,244],[149,239]]),'red',{mat:'satin',r:19,soft:6,tex:scale,hi:8.4});
 for(const[y,h]of[[206,8],[212,6.4],[217,5]])draw(poly([[C-2.8,y],[C,y-h],[C+2.8,y]]),'orange',{r:2,ol:1.2,sh:1});
 draw(blob([[153,232],[166,226],[179,232],[178,240],[166,244.6],[154,240]]),'red',{mat:'satin',r:8,sh:2,ol:0,lo:4,hi:9});for(const s of[-1,1]){fill(oval(C+s*4.6,231.4,1.3,1),'ink',0);line([[C+s*17,214],[C+s*11,211.6],[C+s*4.6,215.6]],['red',1],2.6);eye(C+s*11.6,222,6,6.8,'gold',true);fill(oval(C+s*17,234,2.8,1.5),'orange',6)}
 line([[154,235],[159,239.6],[166,237.8],[173,239.6],[178,235]],['ink',0],1.9);for(const s of[-1,1])fill(poly([[C+s*8.6,238.6],[C+s*5.8,238.6],[C+s*7,242.4]]),'white',9);
 for(const[x,y,r]of[[140,247,1.2],[191,247,1],[137,266,1],[146,197,1],[188,196,1.3]]){fill(oval(x,y,r+1),'orange',4.6);fill(oval(x,y,r),'straw',9)}},

'pet/pet-dragon'(_,f=0){nudge(-4);const u=UP[f],t=TAIL[f];
 // A sheet of frost under its feet, with crystals growing out of it.
 fill(oval(C,294.6,38,4.2),'blue',(x,y)=>7+hash(x*2|0,y*2|0)*2);line([[132,295],[150,293],[170,296],[200,294]],['white',9],1.2);for(const[x,h,a]of[[133,13,-.3],[138,8,.1],[198,10,.2],[203,15,.35]]){const k=v=>place(x,296,a,v);draw(poly(k([[-3,0],[-2.6,-h*.7],[0,-h],[2.6,-h*.66],[3,0]])),'teal',{mat:'satin',r:3,lo:5,ol:1.4,sh:1});fill(poly(k([[-2,0],[-1.8,-h*.66],[0,-h*.9],[0,0]])),'white',9)}
 const tail=[[176,287],[192,290],[202,281],[199+t*.4,268],[190+t*.8,264],[186+t,256]];draw(tube(tail,q=>6.6-q*4.4),'blue',{mat:'satin',r:6,tex:scale});for(const[a,d]of[[-.8,8],[-.1,11],[.7,8]])draw(poly(place(186+t,257,a+t*.05,[[-2.6,0],[-2,-d*.6],[0,-d],[2,-d*.6],[2.6,0]])),'teal',{mat:'satin',r:2,lo:5,hi:9,ol:1.3,sh:1});
 // Wings of ice, cut like glass.
 for(const s of[-1,1]){const T=v=>place(0,0,s*u,v.map(([a,b])=>[s*a,b])).map(([a,b])=>[C+s*9+a*.76,252+b]),shard=(v,g)=>{const p=T(v);draw(poly(p),'blue',{mat:'satin',r:6,lo:5,hi:9,sh:2,ol:1.7});fill(poly([p[0],p[1],p[2]]),'white',(x,y)=>9);fill(poly([p[0],p[2],p[3]]),'teal',g);line([p[0],p[2]],['blue',9],1.2,{straight:true})};
  shard([[4,2],[20,-1],[31,4],[17,8]],8);shard([[5,-2],[25,-14],[32,-15],[22,-4]],7.4);shard([[7,-8],[24,-28],[33,-33],[24,-16]],8.2);shard([[8,-14],[16,-38],[25,-52],[21,-28]],7.2);
  draw(tube(T([[0,3],[9,-16],[14,-30]]),q=>3.6-q*1.6),'blue',{mat:'satin',r:3,ol:1.6,sh:2,tex:scale});const p=T([[14,-31]])[0];gem(p[0],p[1],3,4,'teal',{ol:1.4,sh:0})}
 draw(blob([[149,274],[153,254],[166,246],[179,254],[183,274],[180,289],[166,293],[152,289]]),'blue',{mat:'satin',r:16,soft:6,tex:scale});for(const s of[-1,1])draw(blob([[C+s*9,277],[C+s*18,274],[C+s*21,284],[C+s*17,293],[C+s*8,292]]),'blue',{mat:'satin',r:7,tex:scale,sh:4});
 draw(blob([[158,258],[166,253],[174,258],[176,275],[172,288],[166,290],[160,288],[156,275]]),'linen',{mat:'satin',r:9,sh:0,ol:1.4,lo:4});for(let i=0;i<5;i++)line([[156,262+i*5.8],[166,265+i*5.8],[176,262+i*5.8]],-2,1.6);
 for(const s of[-1,1]){draw(blob([[C+s*11,290],[C+s*16,286],[C+s*22,290],[C+s*21,296],[C+s*10,296]]),'blue',{mat:'satin',r:4,sh:3});claws(C+s*16,295.4,3,3.4)}
 // A thick ruff of frost around the neck.
 for(let i=0;i<9;i++){const a=(i-4)*.36,x=C+S(a)*19,y=244+Q(a)*8;draw(poly(place(x,y,-a,[[-4.4,-4],[0,10-Math.abs(i-4)*.5],[4.4,-4]])),'steel',{mat:'satin',r:4,lo:5.4,hi:9.4,ol:1.4,sh:3})}
 for(const s of[-1,1]){draw(tube([[C+s*13,208],[C+s*21,203],[C+s*25,192]],q=>4-q*3.2),'steel',{mat:'satin',r:4,lo:3});draw(poly([[C+s*18,220],[C+s*32,213],[C+s*27,221],[C+s*32,229],[C+s*18,231]]),'teal',{mat:'satin',r:4,lo:4,sh:3});for(const b of[215,228])line([[C+s*19,225],[C+s*30,b]],-2.2,1.4)}
 draw(blob([[143,226],[146,210],[156,202],[166,200],[176,202],[186,210],[189,226],[183,239],[166,245],[149,239]]),'blue',{mat:'satin',r:19,soft:6,tex:scale,hi:8.8});
 // A crown of ice grows out of its brow.
 for(const[x,h,w,a]of[[155,13,3.4,-.3],[177,13,3.4,.3],[166,23,4.4,0]]){const k=v=>place(x,208,a,v);draw(poly(k([[-w,0],[-w*.8,-h*.6],[0,-h],[w*.8,-h*.55],[w,0],[0,3]])),'teal',{mat:'satin',r:3,lo:4,hi:9,ol:1.6,sh:3});fill(poly(k([[-w*.7,-1],[-w*.6,-h*.56],[0,-h*.9],[0,1]])),'white',9)}
 draw(blob([[153,233],[166,227],[179,233],[178,241],[166,245.4],[154,241]]),'blue',{mat:'satin',r:8,sh:2,ol:0,lo:5,hi:9.4});for(const s of[-1,1]){fill(oval(C+s*4.6,232.4,1.2,.9),'ink',0);line([[C+s*17,214.6],[C+s*11,212.6],[C+s*5,215.6]],['blue',1.4],2.2);eye(C+s*11.6,222.6,6,7,'teal',true);fill(oval(C+s*17,235,2.8,1.5),'pink',7);sparkle(C+s*14,217.4+(s>0?-6:-5),1.2,'white')}
 line([[156,237.6],[161,240.6],[166,239],[171,240.6],[176,237.6]],['ink',0],1.8);
 for(const[x,y,r]of[[137,238,2.2],[196,238,1.6],[134,258,1.4],[145,196,2],[190,190,1.4]])sparkle(x,y,r,'white')},

'pet/pet-griffin'(_,f=0){nudge(-4);const u=UP[f],t=TAIL[f],fur=(X,Y,k)=>hash(X>>1,Y>>2)>.84?(k>4?-1:.8):0;
 draw(tube([[180,286],[196,288],[203,276],[199+t*.5,262],[202+t,252]],q=>3.6-q*1.2),'gold',{mat:'cloth',r:3,tex:fur});draw(blob([[202+t,255],[197+t,248],[200+t,242],[204+t*1.2,236],[206.4+t*.4,244],[206.6+t*.3,251]]),'leather',{mat:'hair',r:4});line([[201+t,253],[202+t,245],[204+t,239]],2,1.2);
 for(const s of[-1,1])feathers(s,C+s*9,254,u,[{n:7,from:-1.32,to:.2,len:50,w:6.4,ramp:'leather',tip:[['gold',.34],['straw',.13]],r0:5},{n:6,from:-1.24,to:.24,len:36,w:6,ramp:'straw',r0:4},{n:5,from:-1.1,to:.2,len:22,w:5.6,ramp:'linen',r0:3}]);
 // Lion behind, eagle in front.
 for(const s of[-1,1]){draw(blob([[C+s*6,272],[C+s*18,268],[C+s*24,281],[C+s*20,293],[C+s*7,293]]),'gold',{mat:'cloth',r:9,tex:fur});draw(blob([[C+s*12,291],[C+s*18,287],[C+s*25,291],[C+s*24,296.6],[C+s*12,296.6]]),'gold',{mat:'cloth',r:4,sh:3});for(const d of[-2.4,1.6])line([[C+s*18+d,293],[C+s*18+d,296]],-3,1.4)}
 draw(blob([[151,266],[154,250],[166,244],[178,250],[181,266],[177,284],[166,288],[155,284]]),'linen',{mat:'cloth',r:15,soft:5});for(let r=0;r<5;r++)for(let i=0;i<5-(r>3);i++){const x=C+(i-2+(r&1)*.5-(r>3?-.5:0))*5.4,y=257+r*5.6;if(Math.abs(x-C)<13-r)line([[x-2.6,y],[x,y+3],[x+2.6,y]],r%2?-2:-2.6,1.5)}
 for(const s of[-1,1]){draw(tube([[C+s*8,276],[C+s*8.6,288]],q=>4-q),'gold',{mat:'satin',r:3,sh:3});for(const d of[-3.6,0,3.6]){draw(oval(C+s*8.6+d,293,2,3.2),'gold',{mat:'satin',r:2,sh:1,ol:1.3});fill(poly([[C+s*8.6+d-1,295],[C+s*8.6+d+1,295],[C+s*8.6+d,297.8]]),'ink',0)}}
 // A golden collar with a stone, because it is noble and knows it.
 draw(tube([[152,248],[166,254],[180,248]],2.4),'gold',gold);gem(C,255.4,3.8,4.8,'teal',{set:['gold',1.2]});
 for(const s of[-1,1]){draw(blob([[C+s*8,210],[C+s*13,199],[C+s*20,190],[C+s*22,202],[C+s*19,214]]),'linen',{mat:'cloth',r:5,tex:fur});fill(blob([[C+s*12,208],[C+s*15,201],[C+s*18.8,195],[C+s*19.4,203],[C+s*17,210]]),'leather',4);line([[C+s*14,208],[C+s*17,202],[C+s*18.6,196]],2.4,1.4);
  for(const[y,l,a]of[[218,11,-.3],[226,12,.05],[234,10,.4]])draw(poly(place(C+s*17,y,s*a,[[0,-4],[s*l,1],[0,5]])),'linen',{mat:'cloth',r:4,sh:2})}
 draw(blob([[145,224],[148,209],[157,202],[166,200],[175,202],[184,209],[187,224],[181,238],[166,246],[151,238]]),'linen',{mat:'cloth',r:18,soft:5,tex:(X,Y,k)=>{const r=Math.floor(Y/10),a=(X+(r&1)*7)%14-7,b=Y%10;return Y<420&&Math.abs(Math.hypot(a,b-2)-6)<.8?-1:0}});
 for(const[x,h,a]of[[159,11,-.5],[173,11,.5],[166,15,0]])draw(blob(place(x,206,a,[[-3,1],[-2.4,-h*.6],[0,-h],[2.4,-h*.6],[3,1]])),'gold',{mat:'satin',r:3,ol:1.4});
 for(const s of[-1,1]){fill(blob([[C+s*4,214],[C+s*12,211],[C+s*20,217],[C+s*18,229],[C+s*10,231],[C+s*5,224]]),'straw',(x,y)=>6.6-(y-210)/12,{on:true});eye(C+s*11.4,221.4,5.8,6.4,'gold');draw(poly([[C+s*3,217.6],[C+s*11,212],[C+s*19.4,214],[C+s*11,215.4]]),'leather',{r:2,sh:1,ol:1})}
 draw(blob([[158.6,226],[162,221.4],[170,221.4],[173.4,226],[171,234],[166.6,244],[165.4,244],[161,234]]),'gold',{mat:'satin',r:7,sh:4,hi:9});line([[159.4,230],[166,233.6],[172.6,230]],['gold',1],1.6);for(const s of[-1,1])fill(oval(C+s*2.6,225,1,.8),'ink',0);line([[164,224],[163.6,229]],['white',9],1.4);
 for(const[x,y,r]of[[134,240,1.8],[199,226,2],[141,200,1.4],[192,198,1.8]])sparkle(x,y,r,'gold',9)},

'pet/pet-phoenix'(_,f=0){nudge(-4);const u=UP[f],t=TAIL[f];
 // A tail that is mostly fire.
 for(const[a,l,w]of[[-1.42,42,6],[1.42,42,6],[-1.08,41,6.6],[1.08,41,6.6],[-.72,34,6.6],[.72,34,6.6]]){const p=place(C,270,a*.96+t*.02,[[0,-w*.4],[-w,-0],[-w*1.1,l*.6],[0,l*.78],[w*1.1,l*.6],[w,0]]).map(([x,y])=>[x,Math.min(297,y)]),e=place(C,270,a*.96+t*.02,[[0,l*.58]])[0];draw(blob(p),'red',{mat:'satin',r:6,ol:1.7});fill(oval(e[0],e[1],w*.72,w*.86),'orange',7,{on:true});fill(oval(e[0],e[1],w*.42,w*.54),'straw',9,{on:true});fill(oval(e[0],e[1],w*.2,w*.28),'teal',5,{on:true})}
 for(const s of[-1,1])feathers(s,C+s*8,250,u,[{n:7,from:-1.36,to:.02,len:54,w:6.2,ramp:'red',tip:[['orange',.4],['straw',.16]],r0:4},{n:6,from:-1.26,to:.06,len:39,w:5.8,ramp:'orange',tip:[['gold',.2]],r0:4},{n:5,from:-1.1,to:.1,len:23,w:5.4,ramp:'gold',r0:3}]);
 draw(blob([[149,264],[153,248],[166,242],[179,248],[183,264],[178,281],[166,287],[154,281]]),'red',{mat:'satin',r:16,soft:6});const heart=blob([[156,262],[160,253],[166,256],[172,253],[176,262],[172,275],[166,282],[160,275]]);fill(heart,'orange',(x,y)=>8-Math.hypot(x-166,y-266)/5,{on:true});fill(oval(166,265,5.4,8),'straw',(x,y)=>9-Math.hypot(x-166,(y-265)*.7)/3,{on:true});for(let r=0;r<4;r++)for(const d of r%2?[-4,4]:[-8,0,8])if(Math.abs(d)<11-r*2)line([[C+d-3,258+r*6],[C+d,261+r*6],[C+d+3,258+r*6]],-2,1.4);
 for(const s of[-1,1]){draw(tube([[C+s*7,280],[C+s*7.4,290]],1.8),'gold',{mat:'metal',r:2,sh:2});for(const d of[-3.8,0,3.8]){draw(oval(C+s*8+d,293.4,2,2.8),'gold',{mat:'satin',r:2,sh:1,ol:1.3});fill(poly([[C+s*8+d-1,295],[C+s*8+d+1,295],[C+s*8+d,297.6]]),'ink',0)}}
 // The crest is a small bonfire.
 flame(155,207,4.6,17,-5+t*.4);flame(177,207,4.6,17,5+t*.4);flame(166,206,6,25,t*.6);
 for(const s of[-1,1])for(const[y,l,a]of[[218,11,-.45],[226,12,0],[234,9,.4]])draw(poly(place(C+s*17,y,s*a,[[0,-3.6],[s*l,0],[0,4.4]])),y==226?'gold':'orange',{mat:'satin',r:4,sh:2});
 draw(blob([[145,224],[148,210],[157,203],[166,201],[175,203],[184,210],[187,224],[181,238],[166,244],[151,238]]),'red',{mat:'satin',r:18,soft:6,hi:8.6});for(const s of[-1,1]){fill(blob([[C+s*4,213],[C+s*13,210],[C+s*20,217],[C+s*18,229],[C+s*9,232],[C+s*4,224]]),'gold',(x,y)=>7.6-(y-208)/9,{on:true});eye(C+s*11.4,221,6,6.8,'orange');line([[C+s*4,213.6],[C+s*11,210.6],[C+s*19,213]],['red',1],2.2);fill(oval(C+s*16.6,232.4,2.6,1.5),'pink',6)}
 gem(C,211.6,3.2,4.4,'straw',{set:['gold',1]});draw(blob([[160,226],[163,222],[169,222],[172,226],[169.6,232],[166.4,238],[165.6,238],[162.4,232]]),'gold',{mat:'satin',r:6,sh:4,hi:9});line([[161,228.6],[166,231],[171,228.6]],['gold',1],1.5);line([[164.4,224],[164,228]],['white',9],1.4);
 for(const[x,y,r]of[[136,246,1.2],[197,244,1.4],[133,268,1],[200,268,1.2],[139,192,1.4],[194,190,1.2]]){fill(oval(x,y,r+1),'orange',5);fill(oval(x,y,r),'straw',9)}},
};

// The other pets keep the picture they always had. These are the parts of it that move: an outline in picture pixels, the joint it turns on, and how many degrees it
// goes one way and the other. What lies within `root` of the joint also stays where it was, so nothing comes loose. `under` is painted where a part has moved off the body.
const green=v=>(v>>8&255)>=(v&255)||(v&255)<90; // the wings of the sprite, and not the brass they are fixed to
const swing=(area,joint,by,root=15,under=0,only=()=>true)=>({area,joint,by,root,under,only});
export const LIMBS={
 'pet-dog':[swing([[463,538],[485,530],[485,482],[512,478],[512,575],[463,577]],[466,560],[-17,4],17)],
 'pet-cat':[swing([[470,440],[512,440],[512,588],[480,588],[479,552],[485,525],[474,502],[469,480]],[482,574],[-8,2],16)],
 'pet-loaf':[swing([[483,500],[512,500],[512,582],[485,582]],[487,570],[-12,3],13)],
 'pet-owl':[swing([[350,497],[395,497],[395,578],[350,582]],[388,506],[8,0],10,0xff1c2c44),swing([[460,497],[510,497],[510,582],[460,578]],[468,506],[-8,0],10,0xff1c2c44)],
 'journey-owl':[swing([[330,488],[371,488],[371,572],[330,572]],[374,522],[8,-6],16),swing([[456,470],[512,470],[512,572],[456,572]],[454,522],[-8,4],16)],
 'journey-dragon':[swing([[472,392],[512,386],[512,482],[490,492],[464,534],[438,520],[450,480],[448,446],[464,428]],[446,512],[-9,3],20)],
 'journey-fox':[swing([[486,438],[500,424],[512,424],[512,572],[469,572],[461,556],[457,520],[469,482]],[468,566],[-9,2],20)],
 'journey-sprite':[swing([[345,424],[379,424],[379,494],[345,494]],[384,456],[14,-12],8,0,green),swing([[466,424],[512,424],[512,494],[464,494],[464,450]],[457,456],[-14,12],8,0,green)],
};
const within=(v,x,y)=>{let r=false;for(let i=0,j=v.length-1;i<v.length;j=i++){const a=v[i],b=v[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])r=!r}return r};
// Turns one picture into four: as it is, moved one way, half that, and the other way.
export function limber(px,limbs,w=512,h=608){const out=new Uint32Array(w*4*h),solid=(x,y)=>{let n=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if((i||j)&&px[(y+j)*w+x+i]>>>24)n++;return n>3};
 [0,1,2,3].forEach(f=>{const o=px.slice();if(f){const parts=limbs.map(l=>{const own=new Set();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(within(l.area,x+.5,y+.5)&&px[y*w+x]>>>24&&l.only(px[y*w+x])&&solid(x,y)){own.add(y*w+x);if(Math.hypot(x-l.joint[0],y-l.joint[1])>l.root)o[y*w+x]=l.under&&Math.abs(x-l.joint[0])<9?l.under:0}return own});
  limbs.forEach((l,n)=>{const a=[0,l.by[0],l.by[0]/2,l.by[1]][f]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),[jx,jy]=l.joint;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const u=x-jx,v=y-jy,i=Math.round(jy-u*s+v*c)*w+Math.round(jx+u*c+v*s);if(parts[n].has(i)&&(!(o[y*w+x]>>>24)||o[y*w+x]===l.under))o[y*w+x]=px[i]}})}
  for(let y=0;y<h;y++)out.set(o.subarray(y*w,y*w+w),y*w*4+f*w)});return out}
