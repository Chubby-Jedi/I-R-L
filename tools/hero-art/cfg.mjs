// Per item: which material a color is made of, and hand finishing after the shapes are down.
import {draw,fill,oval,cut,line,shade,sparkle,both,groove} from './kit.mjs';
const scales=(X,Y,t)=>{const u=((X+(Math.floor(Y/7)%2)*5)%10)-5,v=Y%7;return t>1&&Math.abs(Math.hypot(u,v-1)-5)<.7?-1.3:0};
const scaly={tex:{red:scales,blue:scales,night:scales}};
export const CFG={
 pet:{},'acc-drake':{mat:{red:'cloth',gold:'satin'},...scaly},'pet-dragon':{mat:{blue:'cloth'},...scaly},'pet-slime':{tex:{all:()=>0},mat:{teal:'satin',green:'satin'}},
 'pet-mimic':{metal:1,mat:{leather:'leather'},tex:{leather:(X,Y,t)=>Y%11==0?-1.6:Math.sin(X*.35+Math.sin(Y*.13)*3)>.86?-.8:0}},'journey-owl':{metal:1,dx:-8},'journey-sprite':{metal:1},
 'gloves-spell':{plain:1,mat:{teal:'glow'}},'acc-pan':{plain:1,mat:{gold:'satin'}},'hat-kraken':{plain:1,mat:{pink:'satin'}},'hat-frog':{tex:{all:()=>0}},'pants-flame':{},
 'relic-home':{mat:{orange:'satin'}},'hat-party':{plain:1},'hat-mushroom':{plain:1,mat:{red:'satin'}},'shoes-bunny':{},'face-clown':{plain:1},'back-butterfly':{plain:1,mat:{orange:'satin'}},'back-fairy':{plain:1}};
const dark=(b,k,r)=>shade({m:()=>true,b},k);
export const AFTER={
 'jacket/jacket-tux':()=>shadeRamp('steel',[0,3,.62]),'pants/pants-tux':()=>shadeRamp('steel',[0,3,.62]),
 'pants/pants-moon'(){for(const x of[63.5,97.5]){draw(oval(x,210.5,7,7),'steel',{mat:'metal',r:5,sh:3,ol:1});fill(cut(oval(x-.4,210.5,5.6),oval(x+2.4,209.4,4.7)),'blue',(u,v)=>v<210?5:3);sparkle(x+2.4,208.6,1.4,'white',9)}},
};
import {raw} from './kit.mjs';
function shadeRamp(n,[lo,hi,k]){const{A,S,ID}=raw();for(let i=0;i<A.length;i++)if(A[i]==ID[n])S[i]=Math.max(lo,Math.min(hi,S[i]*k))}
