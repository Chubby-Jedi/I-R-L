// The one hand everybody has, in any material: at rest, or closed around something. Gloves are this same hand in cloth, leather or steel, so they always fit it.
// Drawn for the hand on the left of the picture; m turns it around. Outside is where x is small, the body is where x is large.
import {draw,blob,oval,limb,tube,join,line,both,flip} from './kit.mjs';
let pose='rest';export const setPose=p=>{pose=p},poseNow=()=>pose;
const REST=[[26.9,201,206.3],[31.2,201.4,208.2],[35.6,201.4,208.4],[39.7,200.8,206.6]],GRIP=[[192.6,41.6],[197.1,43],[201.6,42.6],[205.9,40.8]];
export function fist(m,ramp,o={}){const k={r:8,soft:4,...o,sh:0},f={...o,r:3.6,soft:2,ol:1,sh:2,tex:undefined},big=o.big??0,skin=ramp=='skin';delete k.big;delete f.big;
 if(pose=='grip'){
  // the back of the hand is outside; four fingers come around the front, one above the other, and the thumb closes over them
  const back=blob([[25.2,190.4],[30,186.4],[38,186.2],[42.4,189.6],[44.2,197],[43.4,205.4],[37,209.6],[28.6,209.4],[24,203.6],[23.2,196.4]]);
  draw(m(join(back,...GRIP.map(([y,x])=>limb([28,y,2.4,x,y+.4,2.3])))),ramp,k);
  for(const[y,x]of[...GRIP].reverse()){draw(m(limb([28.4,y,2.5+big,x,y+.5,2.35+big])),ramp,f);line(m([[31,y-1.1],[36,y-1.2],[40,y-.8]]),1.3,1.6,{taper:2})}
  draw(m(tube([[33.4,188.6],[38.6,190],[42.6,193.8]],t=>2.7+big-t*.55)),ramp,{...f,r:3.4,sh:3,ol:1.6});if(skin)line(m([[40.4,190.8],[42.4,192.6]]),1.8,1.6,{taper:2});return}
 // the back of the hand narrows at the wrist, four fingers are folded under it, and the thumb hangs along the first of them
 const back=blob([[27.6,188.4],[33.4,186.4],[39.8,187.2],[42.4,190.8],[43,197],[41.6,202.4],[34,204.4],[25.8,202.4],[23.9,196.6],[24.6,191.4]]);
 draw(m(join(back,...REST.map(([x,a,b])=>limb([x,a,2.5,x+.2,b-2.3,2.35])),limb([43,192.6,2.3,44.2,199.6,2.1]))),ramp,k);
 for(const[x,a,b]of REST){draw(m(limb([x,a-.4,2.5+big,x+.2,b-2.3,2.35+big])),ramp,f);line(m([[x-.7,a-.6],[x-.6,a+2.8]]),1.4,1.5,{taper:2})}
 // the knuckles cover where the fingers begin
 draw(m(blob([[25.4,193],[30,190.4],[37,190.2],[41.6,192.6],[42.2,198.4],[39.8,201],[37.6,200],[35.6,201.5],[33.4,200.2],[31.2,201.5],[29,200.2],[26.8,201],[24.8,198.6]])),ramp,{...o,r:9,soft:5,ol:0,sh:0});
 for(const[x,a]of REST)line(m([[x-1.6,a-.3],[x,a+.5],[x+1.6,a-.3]]),-1.9,1.4,{taper:1});
 draw(m(tube([[41.8,189.6],[44.6,194.4],[43.7,200.4]],t=>2.55+big-t*.5)),ramp,{...f,r:3.6,sh:3,ol:1.6});line(m([[42.8,191.6],[44.2,194.6],[43.7,198.6]]),1.3,1.5,{taper:2});if(skin)line(m([[42.8,200.8],[44.4,201]]),1.6,1.3)}
export const hands=(ramp,o)=>both(m=>fist(m,ramp,o));
