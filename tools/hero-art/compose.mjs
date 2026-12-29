// Preview-only copy of the hero stacker at twice the size. Order comes from the live rules, untouched.
import {readFileSync,existsSync} from 'fs';import {layersOf,rampFor} from '../../js/core/avatar.js';import {RAMPS} from '../../js/data/artwork.js';import {DEFAULT_LOOK} from '../../js/data/character.js';
import {mix7,RGB} from './kit.mjs';
const W=576,H=608,MID=288,pack=([r,g,b])=>(255<<24|b<<16|g<<8|r)>>>0;
const ROWS=[122,135,165,185,199,215,239,278,296],BUILD={slender:[0,-2,-3,-3,-2,-2,-2,-1,0],sturdy:[0,4,4,3,3,3,2,2,2],stout:[0,3,8,11,9,7,4,2,2]},FRAME={feminine:[0,-3,-3,-2,1,1,0,0,0],masculine:[0,4,2,0,0,0,0,0,0]};
const spread=(l,y)=>{let n=0;for(const t of[BUILD[l.build],FRAME[l.frame]])if(t){let i=1;while(i<ROWS.length-1&&y>ROWS[i])i++;n+=t[i-1]+(t[i]-t[i-1])*Math.min(1,Math.max(0,(y-ROWS[i-1])/(ROWS[i]-ROWS[i-1])))}return Math.round(n*2)};
const hand=(x,y)=>y>=378&&((x-252)/25.2)**2+((y-399)/26)**2<=1;
export function compose(who,eq,read,{frame=0,miss}={}){const look={...DEFAULT_LOOK,...who},out=new Uint32Array(W*H);
 for(const L of layersOf(look,eq)){const f=read(L.path);if(!f){miss?.(L.path);continue}
  const wide=/items\/(back|held|face|neck|pet|aura)\//.test(L.path),fw=wide?512:320,left=MID-fw/2,cnt=Math.max(1,f.w/fw|0),skip=fw*(frame%cnt);let sw=null;
  if(L.tint){const[k,h]=L.tint=='skin'?['skin',look.skin]:L.tint=='eye'?['eye',look.eyeColor]:['hair',look.hairColor],to=mix7(rampFor(k,h));sw=new Map(RGB[k].map((c,i)=>[pack(c),pack(to[i])]))}
  let side=1;if(L.fit=='beside'){let s=0;f.px.forEach((v,i)=>{if(v)s+=i%f.w%fw-fw/2});side=Math.sign(s)||1}
  const rig=L.fit=='hand'?spread(look,199):L.fit=='beside'?side*Math.max(0,spread(look,185)):0;
  for(let y=(L.from??0)*2;y<Math.min(H,(L.to??304)*2);y++){const s=L.fit=='body'?spread(look,y/2):L.fit=='shoulders'?spread(look,135):0;
   for(let x=0;x<W;x++){let sx=x-rig;if(s){const d=x+.5-MID,a=Math.abs(d);if(a>=48+s)sx=x-Math.sign(d)*s;else if(a>16)sx=Math.floor(MID+Math.sign(d)*(16+(a-16)*32/(32+s)))}
    const fx=sx-left;if(fx<0||fx>=fw)continue;if(L.only&&!hand(sx-(MID-160),y))continue;const v=f.px[y*f.w+skip+fx];if(v)out[y*W+x]=sw?.get(v)??v}}}
 return out}
