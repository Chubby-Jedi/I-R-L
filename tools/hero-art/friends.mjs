// The rewards for inviting friends: a hatchling, a cape, wings, a sky whale and the mythic aura.
import {part,nudge,draw,poly,blob,oval,tube,cut,meet,both,fill,line,hash,gem,sparkle,place,seam} from './kit.mjs';
const S=Math.sin,Q=Math.cos,TAU=Math.PI*2,gold={mat:'metal',r:4,sh:3,ol:1.6};
const mist=(s,thin)=>({m:(x,y)=>(thin?Math.floor(x*2)%2==0&&Math.floor(y*2)%2==0:(Math.floor(x*2)+Math.floor(y*2))%2==0)&&s.m(x,y),b:s.b});
const eye=(x,y,a,b,ramp)=>{fill(oval(x,y,a+1.1,b+1.1),'ink',0);fill(oval(x,y,a,b),ramp,(u,v)=>v<y-b*.2?2.4:v<y+b*.4?5:7.4);fill(oval(x+a*.05,y+b*.05,a*.5,b*.62),'ink',0);fill(oval(x-a*.34,y-b*.42,a*.36,b*.3),'white',9);fill(oval(x+a*.38,y+b*.46,a*.18,b*.15),'white',9)};
const scale=(X,Y,t)=>{const r=Math.floor(Y/7),u=(X+(r&1)*5)%10-5,v=Y%7;return t>1.2&&Math.abs(Math.hypot(u,v-1)-5)<.7?-1.2:0};
const star=(x,y,r,ramp='gold')=>draw(poly(Array.from({length:10},(_,i)=>{const a=-TAU/4+i*TAU/10,k=i%2?r*.45:r;return[x+Q(a)*k,y+S(a)*k]})),ramp,{mat:'satin',r:r*.5,lo:4,hi:9,sh:0,ol:1});
export const friends={
'pet/friend-dragon'(_,f=0){const flap=[0,-.34,-.17,.3][f],sway=[0,3,1.5,-2.4][f];
 // tail and wings behind the shell
part('tail'); draw(tube([[186,284],[198,282],[203+sway*.3,270],[199+sway,260]],t=>5-t*3.4),'green',{mat:'satin',r:5,tex:scale});draw(poly([[199,262],[193.6,256],[199,247],[205,255]].map(([x,y])=>[x+sway,y])),'gold',{r:3,sh:1});
part('wings'); for(const s of[-1,1]){const m=v=>place(0,0,flap,v.map(([x,y])=>[x-15,y-254])).map(([x,y])=>[172+s*(15+x),254+y]);draw(blob(m([[15,250],[21,235],[33,229],[31,240],[35,247],[27,250],[27,257],[17,259]])),'orange',{mat:'satin',r:6,ol:1.8});for(const p of[[[16,253],[23,240],[31,232]],[[17,256],[25,248],[33,247]]])line(m(p),-2.4,1.5)}
 // body, then the shell it has not quite left
part('body'); draw(blob([[153,262],[158,250],[172,246],[186,250],[191,262],[190,284],[172,290],[154,284]]),'green',{mat:'satin',r:14,soft:5,tex:scale});draw(blob([[162,258],[172,254],[182,258],[183,280],[172,284],[161,280]]),'straw',{mat:'cloth',r:10,sh:0,ol:1.2,lo:2.4});
 const zig=[[147,266],[152,271],[157,264],[163,272],[169,265],[175,273],[181,265],[187,271],[192,264],[197,267]];
 draw(poly([...zig,[198,276],[194,288],[186,295],[172,297.4],[158,295],[150,288],[146,276]]),'linen',{mat:'satin',r:16,soft:6,sh:5});line(zig,['white',9],1.6,{straight:true,dy:1.6});
 for(const[x,y,a,b]of[[156,281,3.6,3],[170,287,4.4,3.2],[184,280,3.4,4],[164,276.6,1.8,1.6],[192,275,1.8,2],[178,291,2,1.6]])fill(oval(x,y,a,b),'pink',(u,v)=>u+v<x+y-1?5.4:3.6,{on:true});line([[176,274],[179,280],[176,285],[180,290]],-3,1.5,{straight:true});
 for(const x of[161,183]){draw(oval(x,267,4.4,3.6),'green',{mat:'satin',r:3,sh:2,ol:1.5});for(const d of[-2.4,0,2.4])fill(oval(x+d,269.4,.8,1.1),'straw',8)}
 // head: too big for the rest of it, as is right at that age
 for(const s of[-1,1])draw(blob([[172+s*21,229],[172+s*32,221],[172+s*30,232],[172+s*33,238],[172+s*21,239]]),'orange',{mat:'satin',r:4,ol:1.6});
 draw(blob([[149,232],[151,216],[161,206],[172,203],[183,206],[193,216],[195,232],[189,245],[172,250],[155,245]]),'green',{mat:'satin',r:19,soft:6,tex:scale,hi:8.2});
 draw(blob([[160,238],[172,232.6],[184,238],[183,246],[172,249],[161,246]]),'green',{mat:'cloth',r:9,sh:0,ol:0,lo:5,hi:9});for(const x of[167.6,176.4])fill(oval(x,238.4,1,.8),'ink',0);line([[165,243],[169,245.6],[172,244],[175,245.6],[179,243]],['ink',0],1.7);fill(poly([[176,244.6],[178.6,243.6],[177.6,247]]),'white',9);
 for(const s of[-1,1]){eye(172+s*11.4,227,6,7,'orange');fill(oval(172+s*17.6,238,2.8,1.6),'pink',6)}
 // a piece of egg it wears as a hat
 const cap=[[155,213],[159,207.6],[163,213],[168,207],[172,213],[177,207],[181,213],[186,207.6],[190,213]];draw(poly([[155,213],[157,203],[164,195],[172,192],[181,195],[188,203],...[...cap].reverse()]),'linen',{mat:'satin',r:12,soft:5,sh:4});fill(oval(166,201,3.2,2.6),'pink',5,{on:true});fill(oval(180,204,2.4,2),'pink',4.4,{on:true});
 // the sneeze
 for(const[x,y,r]of[[146,246,2.6],[141,241,1.8],[143,234,1.2]]){fill(oval(x,y,r+1),'orange',4);fill(oval(x,y,r),'straw',8.6)}},
'pet/friend-whale'(_,f=0){nudge(-6);const wag=[0,.2,.1,-.16][f],tw=v=>place(190,254,wag,v.map(([x,y])=>[x-190,y-254]));
part('base'); fill(mist(oval(173,247,38,38),true),'blue',6);
 // a cloud to rest on
 for(const[x,y,a,b]of[[150,284,12,8],[196,284,11,7],[173,287,20,8.6],[162,280,11,8],[185,280,11,8]])draw(oval(x,y,a,b),'steel',{mat:'cloth',r:9,lo:5,hi:9.4,sh:0,ol:1.8});for(const[x,y,a,b]of[[152,283,9,5.6],[173,285,17,6],[194,283,8,5]])fill(oval(x,y,a,b),'steel',(u,v)=>v<y-1?9:8,{on:true});
 // tail
part('tail'); draw(tube(tw([[186,256],[197,248],[199,236]]),t=>10-t*6.4),'blue',{mat:'satin',r:9,sh:0});for(const s of[-1,1])draw(blob(tw([[199,238],[199+s*4,227],[199+s*(s<0?17:8),218],[199+s*(s<0?14:8),230],[199+s*5,239]])),'blue',{mat:'satin',r:5,sh:3});
part('body'); draw(blob([[138,248],[141,232],[153,222],[170,220],[186,228],[195,243],[193,258],[180,270],[160,273],[144,266]]),'blue',{mat:'satin',r:24,soft:6,lo:.8,hi:8});
 const belly=blob([[138,253],[150,259],[166,259],[178,255],[186,262],[176,270],[160,272.6],[145,266.6]]);fill(meet(belly,blob([[139,248],[141,232],[153,222],[170,220],[186,228],[195,243],[193,258],[180,269.4],[160,272.2],[144,265.4]])),'linen',(u,v)=>v>267?5:v>262?7:8.4,{on:true});for(let i=0;i<4;i++)line([[142+i*3,257+i*2.6],[156,262+i*2.6],[175-i*2,259+i*3]],-2,1.3);
 // the night it carries on its back
 for(const[x,y,r]of[[157,229,2],[168,226,1.2],[178,234,2.4],[187,243,1.4],[166,236,1],[149,235,1],[185,254,1]])sparkle(x,y,r,'white');line([[157,229],[168,226],[178,234],[187,243]],['teal',7],1,{straight:true});for(const[x,y,r]of[[157,229,2],[178,234,2.4]])sparkle(x,y,r,'white');
 eye(150.6,248,4.2,5,'gold');fill(oval(145,256.4,2.8,1.5),'pink',6);line([[139.6,254.6],[144,258],[151,258.4]],['ink',0],1.7);
 draw(blob([[166,256],[176,258],[181,270],[174,277],[166,270],[162,262]]),'blue',{mat:'satin',r:6,sh:4});line([[168,260],[174,268],[174,274]],1.8,1.4,{taper:1});
 // collar and lantern
 line([[159,221.6],[163,238],[161,257],[157,272]],['gold',3],3.6);line([[158.6,221.6],[162.4,238],[160.4,257],[156.4,272]],['gold',7.6],1.8);draw(oval(162.6,240,4,4),'gold',{mat:'metal',r:3,sh:2,ol:1.6});fill(oval(162.6,240,2.4),'straw',9);
 // a spout of stars
 line([[165,220],[164,211],[157,206]],['teal',7.4],2.4,{free:true,taper:1});line([[165,220],[167,210],[174,206]],['teal',7.4],2.4,{free:true,taper:1});for(const[x,y,r]of[[155,204,2.6],[176,203,2.4],[166,204,3.4]])star(x,y,r+1.4);nudge(6)},
'back/friend-cape'(){const c=[[56,116],[80,112],[104,116],[128,140],[136,190],[143,280],[119,291],[99,285],[80,291],[61,285],[41,291],[17,280],[24,190],[32,140]],B=blob(c);
 draw(B,'violet',{mat:'satin',r:26,soft:6,lo:.4,hi:6.6,folds:[-3,-2,-1,1,2,3].map(i=>[[[80+i*9,150],[80+i*14,215],[80+i*18,284]],3.2,i%2?2.4:-2])});
 // dusk to dawn: the hem brightens into teal, in broken rows
 for(const[y,r,t]of[[262,'blue',4.6],[272,'teal',5]])fill(meet(mist(poly([[0,y],[160,y],[160,300],[0,300]]),y<270),B),r,(u,v)=>t+(hash(Math.floor(u),3)>.5?1:0),{on:true});
 // friends, hand in hand along the hem
 for(let i=0;i<9;i++){const x=27+i*13.25,y=268-S(i*1.9)*1.6;line([[x-6.6,y-1],[x-3,y-4.6],[x,y-5.4],[x+3,y-4.6],[x+6.6,y-1]],['gold',7.4],1.8);fill(oval(x,y-10,2.6),'gold',8.4,{on:true});fill(poly([[x-2.2,y-7],[x+2.2,y-7],[x+3.4,y+3],[x-3.4,y+3]]),'gold',(u,v)=>u<x?8:6,{on:true});for(const d of[-1.6,1.6])line([[x+d,y+3],[x+d*1.2,y+8]],['gold',6.6],2)}
 // their stars, joined into one figure
 const P=[[50,226],[62,196],[45,170],[72,160],[80,206],[98,178],[88,150],[116,166],[108,206],[118,232],[80,238]];for(const[a,b]of[[0,1],[1,2],[1,3],[3,6],[3,4],[4,5],[5,6],[5,7],[5,8],[8,9],[4,10],[10,0],[10,9]])line([P[a],P[b]],['teal',7],1.3,{straight:true});P.forEach(([x,y],i)=>star(x,y,i%3?4:5.6,i%2?'straw':'gold'));for(let i=0;i<34;i++){const x=30+hash(i)*100,y=140+hash(i,2)*112;fill(oval(x,y,i%5?.6:1),'white',9,{on:true,within:B})}
 line([...c.slice(3),[128,140]].slice(0,11),['gold',3],3.4);line([...c.slice(3),[128,140]].slice(0,11),['gold',7.6],1.8)},
'back/friend-cape.front'(){both(m=>{draw(m(blob([[34,127],[47,117],[60,113],[70,119],[78,130],[62,136],[44,143],[36,137]])),'violet',{mat:'satin',r:9,soft:5,hi:7,folds:[[m([[42,130],[56,124],[68,121]]),2.4,1]]});line(m([[36.6,137.4],[45,141.4],[61,134.6],[76,129.4]]),['gold',3],3.8);line(m([[36.6,136.6],[45,140.6],[61,133.8],[76,128.6]]),['gold',7.6],2);star(...m([49,128]),4.6,'gold');star(...m([62,123]),3,'straw')});draw(oval(80,131,7,7),'gold',gold);gem(80,131,4,4,'teal',{kind:'o',ol:1,sh:0})},
'back/friend-wings'(){
 const plume=(m,s,x,y,a,most,w,ramp,o={})=>{const c=Q(a),len=c<0?Math.min(most,(x+44-w)/-c):most;const b=[[0,-w*.4],[len*.45,-w],[len*.86,-w*.72],[len,0],[len*.86,w*.62],[len*.45,w*.8],[0,w*.4]],P=v=>m(place(x,y,a,v));draw(blob(P(b)),ramp,{mat:'satin',r:w*.9,sh:3,ol:1.7,...o});line(P([[len*.06,0],[len*.9,-w*.05]]),2.6,1.4,{taper:1});for(let i=1;i<5;i++)line(P([[len*i*.17,0],[len*(i*.17+.1),w*.55]]),-1.6,1.1)};
 both((m,s)=>{
  // three rows: deep night at the rim, blue, then dawn at the shoulder
  for(let i=0;i<9;i++){const t=i/8;plume(m,s,50-t*34,150-t*66,1.75+t*2.3,Math.min(66+S(t*3.1)*18,96),7.4,i%2?'night':'violet',{lo:i%2?2:1.2,hi:8})}
  for(let i=0;i<8;i++){const t=i/7;plume(m,s,51-t*33,148-t*62,1.7+t*2.15,50+S(t*3.1)*12,6.4,'blue',{lo:1.4,hi:8.6})}
  for(let i=0;i<7;i++){const t=i/6;plume(m,s,52-t*32,146-t*58,1.65+t*2,31+S(t*3.1)*7,5.4,i%2?'teal':'linen',{lo:3,hi:9})}
  // the arm of the wing is a crescent moon
  draw(m(cut(blob([[64,160],[48,150],[28,122],[14,92],[10,68],[20,54],[24,76],[36,104],[52,128],[66,144]]))),'gold',{mat:'metal',r:7,sh:6});line(m([[60,155],[46,143],[29,116],[17,88],[14.6,68]]),['gold',8.6],1.6);
  for(const[x,y,r]of[[51,139.6,3.8],[33,112,3.4],[19,80,3]])gem(...m([x,y]),r,r*1.2,'teal',{kind:'o',set:['gold',1.5],sh:1});
  star(...m([17,52]),6.4);
  // constellations running out over the feathers
  const C=[[-6,92],[-22,110],[-10,132],[8,150],[-4,176],[18,190],[34,204]];for(let i=1;i<C.length;i++)line(m([C[i-1],C[i]]),['teal',7.6],1.2,{straight:true});for(const[x,y]of C)sparkle(...m([x,y]),3,'white');
  for(const[x,y,r]of[[-38,72,4],[-42,140,3],[-26,196,4],[6,232,3.4],[38,240,2.6],[-20,46,3]])sparkle(...m([x,y]),r,'gold',8.6)})},
// Twenty-five lights climb one winding road to the same star. Each walks into the next one's place, so the loop never ends.
'aura/friend-aura':Object.assign(function(t){
 const at=u=>{const a=-TAU*.2+u*TAU*2.25,w=96-u*26;return[80+Q(a)*w,284-u*236+S(a)*(13-u*5)]};
part('base'); fill(mist(oval(80,150,104,138),true),'violet',4);fill(mist(oval(80,120,72,96),true),'blue',4.6);
 // northern lights
 for(let i=0;i<64;i++){const x=-44+i*3.94,k=S(TAU*(i/21+t))*13+S(TAU*(i/9-t))*5,top=78+k+Math.abs(i-32)*.9,h=(62+18*S(TAU*(i/13+t)))*Math.sqrt(Math.max(0,1-((i-31.5)/32)**2));fill(mist(poly([[x,top],[x+4,top],[x+4,top+h],[x,top+h]]),(i+1)%3==0),i%16<8?'teal':'pink',(u,v)=>{const q=(v-top)/h;return q<.15?8:q<.45?6:q<.75?4.4:3},{})}
 for(let i=0;i<40;i++){const x=-44+hash(i)*248,y=16+hash(i,4)*190,k=(i+Math.round(t*8))%8;if(k)sparkle(x,y,k<3?1.8:.8,i%4?'white':'gold',9)}
 // the star they are all walking to
 const X=80,Y=33;for(let i=0;i<16;i++){const a=TAU*(i+t)/16,L=i%2?26:37+3*S(TAU*(t+i/4));fill(mist(poly(place(X,Y,a,[[8,-3.4],[L,-.4],[L,.4],[8,3.4]])),i%2>0),'gold',i%2?6:8)}
 draw(oval(X,Y,17,17),'gold',{...gold,ol:2});draw(oval(X,Y,13.4,13.4),'violet',{mat:'satin',r:9,sh:0,ol:1});draw(poly(Array.from({length:16},(_,i)=>{const a=-TAU/4+i*TAU/16+TAU*t/8,k=i%2?4.6:i%4?8.4:12.4;return[X+Q(a)*k,Y+S(a)*k]})),'straw',{mat:'satin',r:4,lo:5,hi:9.4,sh:1,ol:1});fill(oval(X,Y,2.6),'white',9);
 // the road, far side first
 const road=(from,to)=>{for(let j=0;j<240;j++){const u=j/240,[x,y]=at(u),back=S(-TAU*.2+u*TAU*2.25)<0;if(back!=from)continue;fill(mist(oval(x,y+3,5.4-u*1.6,2.4)),back?'violet':'teal',back?6:7.6);if(j%6==0)fill(oval(x,y+3,1.6,.9),'gold',back?5:8.4)}};
 const walker=(i,back)=>{const u=(i+t)/25,[x,y]=at(u);if((S(-TAU*.2+u*TAU*2.25)<0)!=back)return;const k=(1.16-u*.42)*(back?.82:1),b=Math.abs(S(TAU*(t+i*.31)))*1.4,c=u<.34?'orange':u<.67?'pink':'teal',V=v=>v.map(([p,q])=>[x+p*k,y-b+q*k]);
 part('base'); fill(mist(oval(x,y-b-6*k,10*k,11*k)),'gold',7);draw(blob(V([[-3.4,2],[-3.8,-5],[0,-8.4],[3.8,-5],[3.4,2]])),c,{mat:'satin',r:3*k,lo:2.4,sh:0,ol:1.3});draw(oval(x,y-b-10.4*k,3*k),'straw',{mat:'satin',r:2.6*k,lo:4,sh:0,ol:1.2});
  line(V([[3,-5],[6.4,-9]]),['ink',0],1.5,{free:true,straight:true});fill(oval(x+6.6*k,y-b-8*k,2.6*k,3*k),'orange',5);fill(oval(x+6.6*k,y-b-8*k,1.7*k,2.1*k),'white',9)};
 road(true);for(let i=24;i>=0;i--)walker(i,true);road(false);for(let i=24;i>=0;i--)walker(i,false);
 // where the road begins
 draw(cut(oval(80,288,110,11.6),oval(80,285.6,101,8)),'gold',{...gold,r:3});for(let i=0;i<13;i++){const a=TAU*(i+.5)/26,x=80+Q(a)*105.4,y=287+S(a)*10,on=(i+Math.round(t*8))%4==0;fill(oval(x,y,on?3:2.2),on?'straw':'teal',on?9:6);if(on)sparkle(x,y-1,4.4,'straw',9)}
},{frames:8}),
};
