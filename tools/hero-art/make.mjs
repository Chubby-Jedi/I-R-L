// Draws the 320 x 608 hero layers from code. node tools/hero-art/make.mjs [outfit ids]
// Writes art-tests/hd-preview only. The game does not read that folder: this art waits for approval.
import {begin,end} from './kit.mjs';import {look} from './look.mjs';import {outfits} from './outfits.mjs';import {compose} from './compose.mjs';import {PRESETS} from '../../js/data/character.js';import {writeFileSync,mkdirSync} from 'fs';import {writePng} from '../../tests/png.mjs';
import {items} from './items.mjs';
const OUT=new URL('../../art-tests/hd-preview',import.meta.url).pathname;mkdirSync(OUT,{recursive:true});
const WIDE=/^items\/(back|held|face|neck|pet|aura)\//,cache={};
export const layer=p=>{if(p in cache)return cache[p];const key=p.replace(/\.png$/,''),d=key.startsWith('look/')?look[key.slice(5)]:items[key.slice(6)];if(!d)return cache[p]=null;const wide=WIDE.test(p),n=d.frames??1,fr=[];for(let i=0;i<n;i++){begin(wide);d(i/n,i);fr.push(end())}
 const w=fr[0].w,o=new Uint32Array(w*n*608);fr.forEach((f,i)=>{for(let y=0;y<608;y++)o.set(f.px.subarray(y*w,y*w+w),y*w*n+i*w)});return cache[p]={w:w*n,h:608,px:o}};
const only=process.argv.slice(2),miss=new Set();
for(const o of outfits)if(!only.length||only.includes(o.id)){const px=compose({...PRESETS[o.who].look,...o.look},o.eq,layer,{frame:2,miss:p=>miss.add(p)});writeFileSync(`${OUT}/${o.who}-${o.id}.png`,writePng(576,608,px))}
for(const p in cache)if(cache[p]){const f=`${OUT}/layers/${p}`;mkdirSync(f.replace(/\/[^/]*$/,''),{recursive:true});writeFileSync(f,writePng(cache[p].w,608,cache[p].px))}
if(miss.size)console.log('not drawn yet:',[...miss].join(' '));
