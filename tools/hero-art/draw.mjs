// Draws the hero artwork from code, at 320 x 608 (512 x 608 for wide items).
//   node tools/hero-art/draw.mjs                  every picture, into assets/pixel (about a minute)
//   node tools/hero-art/draw.mjs hat-wizard       only the pictures whose path matches
//   OUT=folder node tools/hero-art/draw.mjs       somewhere else, to compare first
// races.mjs holds the features and skin textures of the wider set of races, features.mjs the other hair, beards, horns, markings, makeup and details, starters.mjs the free starting clothes, spirit.mjs what Spirit unlocks, friends.mjs the rewards for inviting friends, sets.mjs the pieces of the themed sets, firstsets.mjs the three sets for new players. look.mjs and items.mjs hold drawings made by hand for this size. Everything else comes from src/, the shapes behind the
// first set: port.mjs works each shape out again at this size and gives it cloth, leather, metal, stitching and engraving.
import {begin,end,raw,nudge,only} from './kit.mjs';import {port,compile,SRC} from './port.mjs';import {look} from './look.mjs';import {items as hands} from './items.mjs';import {spirit} from './spirit.mjs';import {friends} from './friends.mjs';import {together} from './together.mjs';import {sets} from './sets.mjs';import {firstsets} from './firstsets.mjs';import {pets} from './pets.mjs';const items={...hands,...spirit,...friends,...together,...sets,...firstsets,...pets,...gloves};import {CFG,AFTER} from './cfg.mjs';import {fx} from './fx.mjs';import {races,textures,muscle} from './races.mjs';import {features,faceTones} from './features.mjs';import {starters} from './starters.mjs';import {petgear} from './petgear.mjs';import {setPose} from './hand.mjs';import {gloves} from './gloves.mjs';import {medals} from './medals.mjs';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';import {readPng,packPng} from '../../tests/png.mjs';import {COSMETICS} from '../../js/data/cosmetics.js';import {OVER_SHOES,NO_GRIP,frameWidth} from '../../js/data/artwork.js';
const map=JSON.parse(readFileSync(new URL('map.json',import.meta.url))),PIX=new URL('../../assets/pixel/',import.meta.url).pathname,OUT=(process.env.OUT??PIX).replace(/\/?$/,'/'),F=new RegExp(process.argv[2]??'.');
const RK={starter:0,common:0,uncommon:1,rare:2,epic:3,legendary:4,mythic:5},rk=Object.fromEntries(COSMETICS.map(c=>[c.id,RK[c.rarity]])),cc={},INK=0xff38162a,W=320,H=608;
// touch-up passes only fixed low resolution pixels: go back to the drawing they were laid over
const PASS=/^(00984|01289|01402|01403|01404|01609|02354|02772|02773|02743|02744)/,SR=readdirSync(SRC).sort(),load=s=>cc[s]??=(()=>{const src=readFileSync(SRC+s,'utf8');return{src,fn:compile(src)}})();
const base=(s,fr)=>{if(!PASS.test(s))return load(s);const L=SR.filter(x=>x.split('_')[1]==s.split('_')[1]&&x<s&&!PASS.test(x)).reverse();for(const x of L){const c=load(x);if(!/\.rect\(0,0,/.test(c.src))continue;try{begin(true);c.fn(port(c.src,fr,/width|255/.test(c.src),{}).k,{frame:fr,width:256,height:304,t:0},port(c.src,fr,true,{}).X);const ok=raw().A.some(v=>v);begin(WIDEF);if(ok)return c}catch(e){}}throw Error('no base')};let WIDEF;
const save=(f,w,px)=>{mkdirSync(OUT+f.replace(/[^/]*$/,''),{recursive:true});writeFileSync(OUT+f,packPng(w,H,px))};
function drawing(f){const key=f.replace('.png',''),fw=frameWidth(f),wide=WIDEF=fw>W,n=JOB[f],id=key.split('/').pop().replace('.front',''),slot=key.startsWith('look')?'look':key.split('/')[1],hand=key.startsWith('look/')?look[key.slice(5)]:items[key.slice(6)],m=map[f],o=new Uint32Array(fw*n*H);
 for(let i=0;i<n;i++){begin(wide);if(hand)hand(i/n,i);else{const frame=n>1?Math.floor(m.fr/8)*8+i:m.fr,c=base(m.s,frame),p=port(c.src,frame,wide,{slot,id,rank:rk[id]??0,t:i/n,cfg:CFG[id]??CFG[slot]??{}});if(CFG[id]?.dx)nudge(CFG[id].dx);
   c.fn(p.k,{frame,width:wide?256:160,height:304,t:i/n},p.X);AFTER[key.slice(6)]?.(i/n,i)}const px=end().px;for(let y=0;y<H;y++)o.set(px.subarray(y*fw,y*fw+fw),y*fw*n+i*fw)}
 return{w:fw*n,px:o}}
// Pushes a shoe's outline out by the odd pixel where a bare foot or a trouser leg would peek past it.
let body,legs;function seal(f,s){if(!/items\/shoes/.test(f)||/sandal|flipflop|socks|slides/.test(f))return s;body??=drawing('look/body.png').px;const fill=i=>{if(!s.px[i])s.px[i]=INK};
 for(let i=560*W;i<H*W;i++)if(body[i]&&body[i]!==INK)fill(i);
 if(f.endsWith('shoes-tall.png')){legs??=Object.keys(map).filter(p=>p.startsWith('items/pants/')&&!OVER_SHOES.includes(p.slice(12,-4))).map(p=>drawing(p).px);for(let y=500;y<552;y++)for(let x=80;x<240;x++){const i=y*W+x;for(const l of[...legs,body])if(l[i]&&l[i]!==INK)fill(i)}}
 return s}
const FRAMES=JSON.parse(readFileSync(new URL('frames.json',import.meta.url))),JOB=Object.fromEntries(Object.keys(map).map(f=>[f,FRAMES[f]??1]));
let done=0;for(const f in map)if(F.test(f)){try{const s=seal(f,drawing(f));save(f,s.w,s.px);done++}catch(e){console.log('FAIL',f,e.message);process.exitCode=1}}
// Pets whose limbs move: what lies behind them, tail, wings and body, each drawn by itself.
for(const k of['pet/acc-drake','pet/pet-dragon','pet/pet-griffin','pet/pet-phoenix','pet/friend-dragon','pet/friend-whale'])if(F.test(`items/${k}.parts.png`)){const o=new Uint32Array(2048*H);['base','tail','wings','body'].forEach((n,i)=>{only(n);begin(true);items[k](0,0);const px=end().px;for(let y=0;y<H;y++)o.set(px.subarray(y*512,y*512+512),y*2048+i*512)});only(null);save(`items/${k}.parts.png`,2048,o);done++}
// The same gloves closed around a handle: only the hand on the right, from the wrist down. The cuff stays with the open glove, so a staff passes over it.
const GRIPS=Object.keys(map).filter(f=>f.startsWith('items/gloves/')&&!NO_GRIP.includes(f.slice(13,-4)));
for(const f of GRIPS){const g=f.replace('.png','.grip.png');if(!F.test(g))continue;setPose('grip');const s=drawing(f);setPose('rest');const open=drawing(f).px;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(y<374||x<196||((x-252.5)/31)**2+((y-398)/33)**2>1||(y<382&&x>=234&&s.px[y*W+x]===open[y*W+x]))s.px[y*W+x]=0;save(g,W,s.px);done++}
if(F.test('look/grip.png')){begin(false);look.grip();save('look/grip.png',W,end().px);done++}
for(const f in fx)if(F.test(f)){save(f,W*16,fx[f]());done++}
for(const k in starters)if(F.test(`items/${k}.png`)){begin(false);starters[k]();save(`items/${k}.png`,W,seal(`items/${k}.png`,{w:W,px:end().px}).px);done++}
// medals.mjs holds the medals for tiers and for Spirit, which are pictures of their own and not part of the hero.
for(const k in medals)if(F.test(`ui/${k}.png`)){mkdirSync(OUT+'ui',{recursive:true});writeFileSync(OUT+`ui/${k}.png`,packPng(128,128,medals[k]()));done++}
// Pet accessories: laid over the pet at the place data/pets.js gives.
for(const k in petgear)if(F.test(`items/petgear/${k}.png`)){begin(true);petgear[k]();save(`items/petgear/${k}.png`,512,end().px);done++}
const SHAPES={...races,...features};for(const k in SHAPES)if(F.test(`look/${k}.png`)){begin(false);SHAPES[k]();save(`look/${k}.png`,W,end().px);done++}
// Skin textures are gray pictures: 128 is no change, and every 12 is one tone lighter or darker.
for(const[k,f]of Object.entries({...textures,...faceTones,athletic:muscle(.7),muscular:muscle(1.25)}))if(F.test(`look/tone-${k}.png`)){const px=new Uint32Array(W*H);for(let y=70;y<600;y++)for(let x=0;x<W;x++){const d=Math.round(f(x,y));if(d){const v=128+12*d;px[y*W+x]=(255<<24|v<<16|v<<8|v)>>>0}}save(`look/tone-${k}.png`,W,px);done++}
console.log(done,'pictures drawn into',OUT);
