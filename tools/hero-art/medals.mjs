// The painted medals: five for the tiers of a path, and ten for the titles of Spirit. 128 x 128, cut out of the usual canvas.
import {draw,poly,blob,oval,tube,join,cut,flip,fill,shade,line,lines,groove,gem,sparkle,begin,end} from './kit.mjs';
const S=Math.sin,Q=Math.cos,TAU=Math.PI*2,X=80,Y=62; // the middle of the medal, in template units. The picture is 64 units across
const at=(v,x=X,y=Y)=>v.map(([a,b])=>[x+a,y+b]),both=(s,ramp,o)=>{draw(s,ramp,o);draw(flip(s),ramp,o)};
const ngon=(n,r,r2=r,rot=0)=>Array.from({length:n},(_,i)=>{const a=rot+i*TAU/n-TAU/4,k=i%2?r2:r;return[X+Q(a)*k,Y+S(a)*k]});
// frame n, from plain to grand
const LOOK=[['leather','leather','green'],['steel','steel','teal'],['gold','gold','blue'],['gold','violet','violet'],['gold','orange','red'],['pink','gold','violet']];
function frame(n,field=LOOK[n][2]){const[metal,trim]=LOOK[n];
 if(n>3)for(let i=0;i<3;i++){const f=at([[-20,-6+i*8],[-30.6+i*1.6,-20+i*9],[-28.8+i*2,-6+i*9],[-19,4+i*7]]);both(blob(f),n>4?'white':'gold',{mat:n>4?'satin':'metal',r:4,sh:2,ol:1.6});both(poly(at([[-21,-3+i*8],[-28+i*1.6,-15+i*9],[-27.4+i*2,-9+i*9]])),n>4?'pink':'orange',{mat:'flat',ol:0,sh:0})}
 both(poly(at([[-15,14],[-3,20],[-8,31],[-12,26.4],[-19,28.5]])),trim=='steel'||trim=='leather'?field:trim,{mat:'satin',r:4,sh:3,ol:1.6});
 if(n==2||n==3)for(let i=0;i<5;i++){const a=-2.5+i*.52;both(oval(X+Q(a+TAU/2)*-24.4,Y+S(a+.55)*-22,5.6,2.6,a+1.9),n==3?'gold':'green',{mat:'satin',r:2.4,sh:1,ol:1.2})}
 const rim=n==0?oval(X,Y,21):n==1?blob(at([[0,-23],[14,-18],[21.5,-15],[20,4],[12,17],[0,23.5],[-12,17],[-20,4],[-21.5,-15],[-14,-18]])):n==2?poly(ngon(8,23.4,23.4,TAU/16)):poly(ngon(n>4?20:16,25.6,21.4));
 draw(rim,metal,{mat:'metal',r:5,sh:3,ol:2});if(n>2)for(let i=0;i<8;i++){const a=i*TAU/8-TAU/4;if(i!=4)gem(X+Q(a)*21.4,Y+S(a)*21.4,1.9,1.9,n>4?'teal':i%2?'pink':'teal',{ol:1,sh:0})}else if(n)for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;fill(oval(X+Q(a)*19.4,Y+S(a)*18.8,1),metal,9)}
 draw(oval(X,Y,16.8),metal,{mat:'metal',r:2.4,sh:0,ol:1,g:-.2});fill(oval(X,Y,15),field,(u,v)=>{const d=Math.hypot(u-X+5,v-Y+6);return Math.max(1,Math.min(6,5.6-d*.27))});
 if(n>1)for(let i=0;i<12;i++){const a=i*TAU/12+.13;line([[X+Q(a)*9,Y+S(a)*9],[X+Q(a)*14.6,Y+S(a)*14.6]],1.1,2,{taper:1})}}
const crown=(n)=>{if(n>4)draw(poly(at([[-8,-21],[-10.5,-29],[-4.6,-25.4],[0,-30],[4.6,-25.4],[10.5,-29],[8,-21]])),'gold',{mat:'metal',r:2.4,sh:2,ol:1.6}),gem(X,Y-24,1.8,1.8,'pink',{ol:1,sh:0})};
const M='metal',o={mat:M,r:3,sh:2,ol:1.5};
// ---- tiers: the same climb each time, one ledge higher
function tier(n){return()=>{frame(n-1);
 const steps=[[-13,9],[-8,9],[-8,5],[-3,5],[-3,1],[2,1],[2,-3],[7,-3],[7,-7],[12,-7]],shown=steps.slice(0,2*n),top=shown.at(-1);
 for(let i=0;i<5;i++){const x=-13+i*5,y=9-i*4,on=i<n;draw(poly(at([[x,y],[x+5.4,y],[x+5.4,12.4-(i==4?3:i==3?1:0)],[x,12.4-(i==0?2:0)]])),on?'gold':'night',{mat:on?M:'cloth',r:1.8,sh:1,ol:1})}
 const fx=X-13+(n-1)*5+2.6,fy=Y+9-(n-1)*4;line([[fx,fy],[fx,fy-10.5]],['white',9],2,{straight:true});draw(blob([[fx+.6,fy-10.6],[fx+4,fy-11.4],[fx+7.4,fy-9.6],[fx+5.6,fy-7.8],[fx+7,fy-5.6],[fx+3.6,fy-6.4],[fx+.6,fy-5]]),n==5?'red':'pink',{mat:'satin',r:2,sh:1,ol:1});
 if(n>2)sparkle(X-8,Y-8,2.4);if(n>3)sparkle(X-2.4,Y-11,1.8,'gold',9);if(n>4)sparkle(X-11,Y-1,1.6)}}
// ---- Spirit's titles. Each has its own picture
const face=(x,y,k,ramp,sad)=>{const v=a=>a.map(([p,q])=>[x+p*k,y+q*k]);draw(blob(v([[-8,-7.4],[0,-5.8],[8,-7.4],[8.4,1],[4.6,7.6],[0,9.4],[-4.6,7.6],[-8.4,1]])),ramp,{mat:'satin',r:5*k,sh:2,ol:1.5});
 for(const s of[-1,1])fill(poly(v(sad?[[s*1.6,-.6],[s*6,1.6],[s*5.4,-1.8],[s*2.4,-3]]:[[s*1.8,-1],[s*3.8,-3.6],[s*6.2,-1.2],[s*4,-1.8]])),'ink',0);fill(blob(v(sad?[[-3.6,6],[0,2.6],[3.6,6],[0,4.6]]:[[-4.6,2],[0,3.4],[4.6,2],[2.6,6],[0,6.8],[-2.6,6]])),'ink',0)};
const note=(x,y,ramp,k=1)=>{draw(join(oval(x-3*k,y+5*k,2.7*k,2.1*k,-.3),oval(x+4*k,y+3.6*k,2.7*k,2.1*k,-.3),poly([[x-1.3*k,y+5*k],[x-1.3*k,y-6*k],[x+6.7*k,y-7.6*k],[x+6.7*k,y+3.6*k],[x+4.9*k,y+3.6*k],[x+4.9*k,y-4.4*k],[x+.6*k,y-3.4*k],[x+.6*k,y+5*k]])),ramp,{mat:'satin',r:2,sh:1,ol:1.4})};
const lute=(k=1)=>{const v=a=>a.map(([p,q])=>[X+p*k,Y+q*k]);line(v([[3,-2],[10,-10]]),['leather',6],5,{straight:true});draw(poly(v([[8,-8],[10.4,-13.4],[13.6,-10.4],[11,-7]])),'gold',o);draw(blob(v([[4.6,-4],[5.6,2],[1,9],[-6,11],[-11,6.4],[-9.4,-.6],[-2.6,-5.4]])),'orange',{mat:'satin',r:6,sh:2,ol:1.6});fill(oval(X-2.6*k,Y+2.6*k,2.7*k),'ink',0);for(const d of[-1,0,1])line(v([[-7.4+d,6.4+d],[9.4+d*.6,-9.4+d*.6]]),['white',9],.9,{straight:true})};
const ART={
 5:[0,'teal',()=>{draw(poly(at([[-7,-10],[1,-10],[1.4,1],[8,3.4],[10,8.6],[-7.6,8.6]])),'leather',{mat:'leather',r:4,sh:2,ol:1.6});draw(poly(at([[-8.4,8],[10.6,8],[10.6,11],[-8.4,11]])),'orange',{mat:'leather',r:2,sh:0,ol:1.4});draw(poly(at([[-8,-12],[2,-12],[2,-8.4],[-8,-8.4]])),'straw',{mat:'cloth',r:2,sh:1,ol:1.3});for(const y of[-5,-1.6,1.6])line(at([[-2,y],[1.8,y-.6]]),['gold',8],1.6);sparkle(X+9,Y-7,2.6)}],
 10:[1,'violet',()=>{draw(cut(oval(X+7.4,Y+1,5.4,6),oval(X+7,Y+1,2.8,3.4)),'gold',o);draw(poly(at([[-8.6,-6],[6.4,-6],[5.6,10.4],[-7.8,10.4]])),'leather',{mat:'leather',r:5,sh:2,ol:1.6});for(const y of[-2.4,6.4])draw(poly(at([[-9,y],[7,y],[7,y+2.6],[-9,y+2.6]])),'gold',{mat:M,r:1.4,sh:0,ol:.9});for(const[x,y,r]of[[-6,-7.6,3.6],[-1,-9.4,4.2],[4.4,-7.4,3.4]])draw(oval(X+x,Y+y,r),'white',{mat:'satin',r:3,sh:1,ol:1.3});}],
 20:[1,'blue',()=>lute()],
 30:[2,'night',()=>{draw(cut(oval(X-1,Y,11.4),oval(X+4.6,Y-2.6,9.6)),'straw',{mat:'satin',r:4,sh:2,ol:1.6});line(at([[-1,1],[4,4],[2,8],[8,9]]),['pink',7],2.2);line(at([[1,-6],[6,-3],[4.6,1.4],[10.4,3]]),['teal',8],2.2);sparkle(X+6,Y-7,3);sparkle(X+9.4,Y-1.4,1.8,'gold',9)}],
 40:[2,'teal',()=>{both(blob(at([[0,-6],[-6,-9],[-12.4,-7],[-12.4,7],[-6,5.4],[0,8.6]])),'linen',{mat:'cloth',r:4,sh:2,ol:1.6});for(const y of[-4.6,-1.4,1.8])for(const s of[-1,1])line(at([[s*2.6,y+.6],[s*6,y-.8],[s*10,y-.4]]),-2.6,1.3);line(at([[0,-6],[0,8.4]]),['leather',3],2,{straight:true});draw(blob(at([[-2.2,7.6],[2.2,7.6],[2.6,13],[0,11],[-2.6,13]])),'red',{mat:'satin',r:2,sh:1,ol:1.2});for(const[x,y,r]of[[-6,-11.6,2],[1,-12.4,2.6],[7,-11.4,2]])sparkle(X+x,Y+y,r,'gold',9)}],
 50:[3,'violet',()=>{face(X+4.6,Y+2,.86,'blue',true);face(X-4.4,Y-1.2,.98,'gold',false)}],
 60:[3,'pink',()=>{for(const[p,r]of[[[[-7,-2],[-13,-10],[-12,2]],'teal'],[[[7,-2],[13,-10],[12,2]],'teal'],[[[-6,-3],[0,-14],[6,-3]],'orange']])draw(blob(at(p)),r,{mat:'satin',r:3,sh:1,ol:1.4});for(const[x,y]of[[-13,-9.6],[13,-9.6],[0,-13.4]])draw(oval(X+x,Y+y,2),'gold',{mat:M,r:2,sh:1,ol:1.1});face(X,Y+2.6,.96,'white',false)}],
 75:[4,'violet',()=>{lute(.92);note(X-8,Y-6.4,'pink',.8);sparkle(X+9,Y+5,2.6)}],
 90:[4,'pink',()=>{for(let i=0;i<10;i++){const a=i*TAU/10;draw(poly([[X+Q(a-.2)*8,Y+S(a-.2)*8],[X+Q(a)*(i%2?12.4:14.4),Y+S(a)*(i%2?12.4:14.4)],[X+Q(a+.2)*8,Y+S(a+.2)*8]]),'orange',{mat:'flat',r:2,sh:0,ol:1})}draw(oval(X,Y,9.4),'gold',{mat:'satin',r:7,sh:1,ol:1.6});for(const s of[-1,1])line(at([[s*5.4,-1.6],[s*3.6,-3.6],[s*1.8,-1.6]]),['ink',0],2);line(at([[-5,2],[0,5.6],[5,2]]),['ink',0],2.2);for(const s of[-1,1])fill(oval(X+s*6.2,Y+1.4,1.5,1),'pink',6)}],
 100:[5,'night',()=>{for(let i=0;i<8;i++){const a=i*TAU/8+.2;line([[X+Q(a)*8,Y+S(a)*8],[X+Q(a)*14.4,Y+S(a)*14.4]],[i%2?'pink':'teal',8],2.4,{taper:1})}draw(poly(ngon(10,12.6,6)),'gold',{mat:M,r:4,sh:2,ol:1.6});face(X,Y+.4,.72,'white',false);note(X-9.4,Y+8,'teal',.55);note(X+9,Y+8,'pink',.55)}],
};
const cutOut=f=>()=>{begin(false);f();const{w,px}=end(),o=new Uint32Array(128*128);for(let y=0;y<128;y++)for(let x=0;x<128;x++)o[y*128+x]=px[(y+Y*2-64)*w+x+X*2-64];return o};
export const medals={...Object.fromEntries([1,2,3,4,5].map(n=>['tier-'+n,cutOut(tier(n))])),...Object.fromEntries(Object.entries(ART).map(([l,[n,field,f]])=>['spirit-'+l,cutOut(()=>{frame(n,field);f();crown(n)})]))};
