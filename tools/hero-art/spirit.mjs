// Spirit's own wardrobe: the reveler's half mask, the collar of bells, the sceptre of two faces and the mythic aura.
import {draw,poly,blob,oval,tube,cut,flip,both,fill,line,lines,hash,gem,sparkle,place} from './kit.mjs';
const S=Math.sin,Q=Math.cos,TAU=Math.PI*2,gold={mat:'metal',r:4,sh:3,ol:1.6};
const face=(x,y,k,ramp,sad,rot=0)=>{const v=a=>place(x,y,rot,a.map(([p,q])=>[p*k,q*k]));draw(blob(v([[-8,-7.4],[0,-5.8],[8,-7.4],[8.4,1],[4.6,7.6],[0,9.4],[-4.6,7.6],[-8.4,1]])),ramp,{mat:'satin',r:5*k,sh:3,ol:1.7});
 for(const s of[-1,1])fill(poly(v(sad?[[s*1.6,-.6],[s*6,1.6],[s*5.4,-1.8],[s*2.4,-3]]:[[s*1.8,-1],[s*3.8,-3.8],[s*6.2,-1.2],[s*4,-1.8]])),'ink',0);fill(blob(v(sad?[[-3.8,6],[0,2.4],[3.8,6],[0,4.4]]:[[-4.8,1.8],[0,3.2],[4.8,1.8],[2.8,6],[0,7],[-2.8,6]])),'ink',0)};
const note=(x,y,ramp,k=1,two=true)=>{const v=a=>a.map(([p,q])=>[x+p*k,y+q*k]),o={mat:'satin',r:2.6*k,sh:2,ol:1.5};draw(poly(v(two?[[-1.6,5],[-1.6,-7],[7,-9],[7,3.6],[5,3.6],[5,-4.6],[.4,-3.6],[.4,5]]:[[-1.6,5],[-1.6,-9],[1,-9],[6,-4],[5,0],[.4,-4],[.4,5]])),ramp,o);draw(oval(x-3.2*k,y+5*k,3.2*k,2.5*k,-.3),ramp,o);if(two)draw(oval(x+3.6*k,y+3.6*k,3.2*k,2.5*k,-.3),ramp,o)};
const mist=(s,thin)=>({m:(x,y)=>(thin?Math.floor(x*2)%2==0&&Math.floor(y*2)%2==0:(Math.floor(x*2)+Math.floor(y*2))%2==0)&&s.m(x,y),b:s.b}); // every other pixel, or one in four, so what is behind shows through
export const spirit={
'face/face-revel'(){both((m,s)=>{const eye=m(blob([[53,91],[60,83.4],[69.4,85],[73.4,91],[67,96.6],[58,96.4]]));
  // plumes first, so the mask sits on them
  for(const[p,r]of[[[[47,82],[37,70],[34,57],[42,62],[52,78]],'teal'],[[[51,80],[46,66],[48,53],[54,62],[57,78]],'pink']])draw(m(blob(p)),r,{mat:'satin',r:4,sh:2,ol:1.6}),line(m([p[0],p[1],p[2]].map(([x,y])=>[x+2,y+2])),2,1.4,{taper:1});
  draw(cut(m(blob([[80.6,84],[72,79],[60,76.4],[46,78],[41,86],[45,97],[54,103],[66,102.4],[75,97.6],[80.6,96]])),eye),'violet',{mat:'satin',r:8,sh:4,ol:2});
  line(m([[79,86.4],[71,82],[60,79.6],[49,81],[44.6,87],[48,95.4],[55,100],[66,99.4],[74,95]]),['gold',7.4],1.8);line(m([[54,92],[60,86],[68,87],[72.4,91]]),['gold',4],1.6);
  for(const[x,y]of[[49,88],[52.6,97.6]])gem(...m([x,y]),1.6,1.6,s>0?'teal':'pink',{ol:1,sh:0})});
  gem(80,84,3.4,4.2,'pink',{set:['gold',1.6],sh:2})},
'neck/neck-bells'(){draw(tube([[57,121],[66,131],[80,135],[94,131],[103,121]],4.6),'violet',{mat:'satin',r:4,sh:4,ol:1.8});line([[58.6,121],[67,130],[80,133.6],[93,130],[101.4,121]],['gold',7],1.6);
  for(const[x,y,r]of[[60,130,4.4],[69.4,138,5],[80,141.6,6],[90.6,138,5],[100,130,4.4]]){draw(oval(x,y-r,1.8),'gold',{mat:'metal',r:1.4,sh:0,ol:1});draw(oval(x,y,r),'gold',{mat:'metal',r:r*.9,sh:2,ol:1.6});line([[x-r*.8,y+.6],[x,y+1.4],[x+r*.8,y+.6]],-3,1.3);line([[x,y+1.6],[x,y+r*.8]],['ink',0],1.5,{straight:true});fill(oval(x,y+1.8,1),'ink',0)}},
'held/relic-fun'(){const X=137,D=X-127;draw(tube([[124,262],[126,199],[X,104]],t=>3.2),'violet',{mat:'satin',r:3,sh:3,ol:1.8});for(let i=0;i<13;i++){const y=112+i*11.6,x=y<199?X-(y-104)*D/95*1.05:126-(y-199)*.03;line([[x-4.2,y],[x+3.6,y+6]],['gold',7.6],2.2,{straight:true})}
  for(const y of[188,212])draw(poly([[121,y],[131.4,y],[131.4,y+4.4],[121,y+4.4]]),'gold',gold);draw(blob([[121,259],[131,259],[133,267],[126,275],[119,267]]),'gold',gold);gem(126,266.4,2.4,3,'pink',{ol:1,sh:0});
  // ribbons, then the crown they hang from
  for(const[p,r]of[[[[121+D,104],[111+D,112],[114+D,124],[106+D,136]],'pink'],[[[133+D,104],[143+D,112],[140+D,124],[148+D,136]],'teal']])draw(tube(p,t=>3-t*1.4),r,{mat:'satin',r:2.6,sh:2,ol:1.6});
  draw(poly([[113+D,94],[141+D,94],[137+D,107],[117+D,107]]),'gold',gold);for(const x of[118,127,136])gem(x+D,100.6,1.9,1.9,x==127?'pink':'teal',{ol:1,sh:0});
  for(const[a,r]of[[-.75,'gold'],[-.38,'orange'],[0,'gold'],[.38,'orange'],[.75,'gold']])draw(poly(place(X,82,a,[[-3,-14],[0,-31],[3,-14]])),r,{mat:'metal',r:2.6,sh:2,ol:1.6});
  face(X+7.4,82,1.42,'blue',true,.16);face(X-7,78.6,1.62,'white',false,-.12);sparkle(107+D,60,4);sparkle(150+D,64,3,'gold',9);sparkle(146+D,96,2.4)},
// The mythic aura: a theater rises out of the air. Velvet curtains breathe, the footlights chase each other, notes ride a ring of light and confetti comes down.
'aura/ascend-fun':Object.assign(function(t){
  // stage light: a night sky with beams that swing
  fill(mist(oval(80,146,72,98),true),'violet',4.4);fill(mist(oval(80,120,42,46)),'violet',4.6);
  for(const s of[-1,1])for(const k of[0,1]){const a=s*(.32+k*.42)+.1*S(TAU*t+k*2+s),x=80+s*(20+k*26);fill(mist(poly([[x-3,26],[x+3,26],[80+S(a)*230+17,290],[80+S(a)*230-17,290]]),true),k?'pink':'gold',(q,y,u,v)=>(u+v*2)%4==0?8:(u+v)%2?5.4:k?3.4:4.2,{within:poly([[-22,26],[182,26],[182,286],[-22,286]])})}
  for(let i=0;i<26;i++){const x=80+(hash(i)-.5)*150,y=34+hash(i,3)*150;if((i+Math.round(t*8))%4)sparkle(x,y,(i%3)+.6+(((i+Math.round(t*8))%4)==2?1:0),i%4?'white':'gold',9)}
  // curtains, in deep folds that sway
  const w=S(TAU*t);both((m,s)=>{const W=v=>v.map(([x,y])=>[x+w*1.6*Math.max(0,(y-60)/230),y]);
   draw(m(poly(W([[-40,26],[6,26],[1,80],[-7,130],[-16,168],[-13,215],[-8,262],[-5,290],[-42,290]]))),'red',{mat:'satin',r:12,sh:6,ol:2.2});
   for(let i=0;i<6;i++){const x=-34+i*7;line(m(W([[x+2,30],[x-1-i*1.2,95],[-32+i*3.2,166]])),-2.6,3.4,{taper:1});line(m(W([[x+5,30],[x+2.4-i*1.2,95],[-30+i*3.2,164]])),2,2,{taper:1});line(m(W([[-32+i*3.2,176],[-35+i*5.4,230],[-37+i*6,288]])),-2.6,3.2,{taper:1});line(m(W([[-30+i*3.2,178],[-32+i*5.4,230],[-34+i*6,288]])),1.8,1.8,{taper:1})}
   draw(m(tube(W([[-41,166],[-26,175],[-11,170]]),3.6)),'gold',{...gold,r:3});for(let i=0;i<4;i++)line(m(W([[-13+i*2,174],[-14+i*2.6+w,190-i]])),['gold',i%2?8:5],2,{straight:true});gem(...m([-13+w*1.2,171]),4,4,'teal',{set:['gold',1.4],sh:2})
   draw(m(poly(W([[-42,284],[-4,284],[-4,291],[-42,291]]))),'gold',{...gold,r:3})});
  // valance and gilded arch
  for(let i=0;i<7;i++){const x=-16+i*32;draw(blob([[x-17,20],[x+17,20],[x+14,42],[x,52+(i%2)*3+S(TAU*t+i)*1.2],[x-14,42]]),i%2?'pink':'red',{mat:'satin',r:9,sh:4,ol:2});line([[x-13,42],[x,50+(i%2)*3+S(TAU*t+i)*1.2],[x+13,42]],['gold',7.6],2.4);for(const d of[-6,0,6])line([[x+d,29],[x+d*.6,45]],-1.8,1.8,{taper:1})}
  draw(poly([[-46,12],[206,12],[206,25],[-46,25]]),'gold',{...gold,r:5,ol:2.2});for(let i=0;i<15;i++){const on=(i+Math.round(t*8))%2;fill(oval(-38+i*16.9,18.6,3),'ink',1);fill(oval(-38+i*16.9,18.6,2.3),on?'straw':'orange',on?9:4)}
  for(const s of[-1,1])draw(poly([[80+s*20,14],[80+s*36,14],[80+s*30,3],[80+s*22,7]]),'gold',gold);draw(oval(80,20,19,17),'gold',{...gold,ol:2});draw(oval(80,20,15,13.4),'violet',{mat:'satin',r:9,sh:1,ol:1});face(86,21,.92,'blue',true,.16);face(74.4,19,1.02,'gold',false,-.12);
  // notes on a ring of light
  for(let i=0;i<8;i++){const a=TAU*(i+t)/8,x=80+Q(a)*73,y=128+S(a)*62;note(x-1.4,y,['pink','teal','gold','white'][i%4],.95+.18*S(a),i%2==0)}
  // confetti
  for(let i=0;i<26;i++){const u=(hash(i,5)+t)%1,x=-2+hash(i,7)*164+S(TAU*(u*2+hash(i)))*4,y=56+u*226;fill(poly(place(x,y,i+TAU*t,[[-1.8,-1],[1.8,-1],[1.8,1],[-1.8,1]])),['pink','teal','gold','blue','orange','white'][i%6],7.4)}
  // footlights, chasing
  draw(cut(oval(80,287,112,13),oval(80,284,103,9)),'gold',{...gold,r:3});for(let i=0;i<13;i++){const a=TAU*(i+.5)/26,x=80+Q(a)*107,y=286+S(a)*11.4,on=(i-Math.round(t*8)+16)%4==0;fill(oval(x,y,on?3.4:2.6),on?'straw':'orange',on?9:5);if(on)sparkle(x,y-1,5,'straw',9)}
 },{frames:8}),
};
