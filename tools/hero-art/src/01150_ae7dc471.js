const W=160,H=304;k.rect(0,0,159,303,null,{filled:true});
const P=(v,z)=>{let q=v;if(!z){q=[];v.forEach((b,i)=>{const n=v.length,a=v[(i+n-1)%n],c=v[(i+1)%n],d=v[(i+2)%n];for(let t=0;t<1;t+=.25){const h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}})}return(x,y)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r}};
const D=(m,r,bx,{R=14,l=0,h=6,o=2,g=0,s=3}={})=>{const X=bx[0]-3,Y=bx[1]-3,w=bx[2]-X+4,n=w*(bx[3]-Y+4),d=new Float32Array(n);let z=new Float32Array(n),i=0;
for(let y=Y;i<n;y++)for(let x=0;x<w;x++,i++)d[i]=m(X+x+.5,y+.5)?99:0;
for(i=w;i<n;i++)if(d[i])d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+1.4,d[i-w+1]+1.4);
for(i=n-w-1;i>=0;i--)if(d[i])d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w+1]+1.4,d[i+w-1]+1.4);
for(i=0;i<n;i++)if(d[i]){const e=R-Math.min(R,d[i]);z[i]=Math.sqrt(R*R-e*e)}
for(let t=0;t<s;t++){const b=z.slice();for(i=w+1;i<n-w-1;i++)if(d[i])z[i]=(b[i-w-1]+b[i-w]+b[i-w+1]+b[i-1]+b[i]+b[i+1]+b[i+w-1]+b[i+w]+b[i+w+1])/9}
const O={ink:[]},nb=[];for(let j=-o;j<=o;j++)for(let a=-o;a<=o;a++)if(a*a+j*j<=o*o&&(a||j))nb.push(j*w+a);
const w2=w*2;for(i=w2;i<n-w2;i++){const p=[X+i%w,Y+(i/w|0)];if(p[0]<0||p[0]>159||p[1]<0||p[1]>303)continue;if(d[i]){const a=(z[i-2]+z[i-1]-z[i+1]-z[i+2])/6,b=(z[i-w2]+z[i-w]-z[i+w]-z[i+w2])/6,v=(-.5*a-.68*b+.54)/Math.sqrt(a*a+b*b+1),t=Math.max(0,Math.min(1,(v+g+.35)/1.35));(O[r+'.'+Math.round(l+t*(h-l))]??=[]).push(p)}
else if(o)for(const e of nb)if(d[i+e]>0){O.ink.push(p);break}}
for(const c in O)for(let i=0;i<O[c].length;i+=4000)k.points(O[c].slice(i,i+4000),c)};
const bb=v=>{const a=v.map(p=>p[0]),b=v.map(p=>p[1]);return[Math.min(...a)-3|0,Math.min(...b)-3|0,Math.max(...a)+3|0,Math.max(...b)+3|0]},mv=v=>v.map(([x,y])=>[160-x,y]);
const N=(v,r,o={})=>D(P(v,o.z),r,bb(v),o),NN=(v,r,o)=>{N(v,r,o);N(mv(v),r,o)},Z=(v,r,o)=>N(v,r,{z:1,...o}),ZZ=(v,r,o)=>{Z(v,r,o);Z(mv(v),r,o)};
const O=(x,y,a,b,r,o)=>D((X,Y)=>((X-x)/a)**2+((Y-y)/b)**2<=1,r,[x-a|0,y-b|0,x+a+1|0,y+b+1|0],{R:Math.min(a,b)+1,...o}),OO=(x,y,a,b,r,o)=>{O(x,y,a,b,r,o);O(160-x,y,a,b,r,o)};
const L=(p,c,n=1)=>{for(let i=0;i<n;i++)k.curve(p.map(([x,y])=>[x,y+i]),c)},LL=(p,c,n)=>{L(p,c,n);L(p.map(([x,y])=>[159-x,y]),c,n)};
const calm=(ram,y0,y1,N=9)=>{const g={};for(let x=40;x<120;x++){const c=[];for(let y=y0;y<=y1;y++)c.push(k.get(x,y));for(let i=0;i<c.length;i++){if(!c[i]||!c[i].startsWith(ram+'.'))continue;const n={};for(let j=Math.max(0,i-N);j<=Math.min(c.length-1,i+N);j++)if(c[j]&&c[j].startsWith(ram+'.'))n[c[j]]=(n[c[j]]||0)+1;let b=c[i],m=0;for(const q in n)if(n[q]>m){m=n[q];b=q}if(b!==c[i])(g[b]??=[]).push([x,y0+i])}}for(const c in g)k.points(g[c],c)};
const band=(r='leather',b='gold')=>{Z([[53,181],[107,181],[108,189],[52,189]],r,{R:5,h:4});if(b)Z([[77,181],[83,181],[83,189],[77,189]],b,{R:4,o:1,s:1})};
const legs=(r,o)=>{ZZ([[53,182],[81,182],[81,214],[78.5,240],[76,278],[51,278],[49.500,240],[47.500,214],[49,196]],r,{R:12,s:9,...o});calm(r,191,266)};
const folds=r=>{LL([[52,204],[56,211],[63,214]],r+'.1');LL([[54,239],[60,243],[68,241]],r+'.1');LL([[57,247],[63,249]],r+'.1')};
const cuff=r=>ZZ([[51,270],[76,270],[76,278],[51,278]],r,{R:5,h:5});
const greave=(r,t)=>{NN([[49,248],[63,244],[77,248],[76,276],[63,280],[51,276]],r,{R:11});LL([[63,250],[63,275]],r+'.5');NN([[49,234],[63,228],[78,234],[77,247],[63,252],[50,247]],t,{R:9});NN([[47,196],[60,192],[74,196],[75,220],[62,227],[48,220]],r,{R:11})};
const sole=(r,y,h=4)=>ZZ([[43,y],[79,y],[79,296],[43,296]],r,{R:3,h,s:1});
const boot=(r,y,o)=>NN([[50,y],[77,y],[77,282],[78,293],[60,294],[42,293],[43,285],[50,279]],r,{R:11,...o});
const low=(r,o)=>NN([[53,279],[63,281],[73,279],[78,286],[78,293],[60,294],[44,293],[45,286]],r,{R:9,...o});
[()=>{legs('steel',{h:4});folds('steel');cuff('steel');band()},
()=>{legs('green',{h:5});folds('green');for(let y=254;y<274;y+=7)LL([[51,y],[63,y+4],[76,y]],'leather.3',2);band()},
()=>{N([[54,182],[80,184],[106,182],[114,214],[120,240],[100,247],[80,248],[60,247],[40,240],[46,214]],'red',{R:18,s:6});LL([[62,196],[58,222],[54,240]],'red.1');LL([[72,198],[71,226],[70,243]],'red.1');for(let i=0;i<4;i++)L([[42,233+i],[60,239+i],[80,240+i],[100,239+i],[118,233+i]],i==3?'gold.1':i?'gold.4':'gold.5');band()},
()=>{legs('leather',{h:4});greave('steel','leather');band()},
()=>{legs('blue',{h:3});greave('steel','steel');LL([[53,238],[63,234],[73,238]],'blue.4',2);for(const x of[63,97]){k.disc(x,210,5,'blue.3');k.disc(x+2,209,4,'steel.5')}band('steel','blue')},
()=>{legs('leather',{h:3});greave('gold','red');LL([[58,206],[62,211],[69,202]],'gold.1',2);band('red')},
()=>{boot('leather',262,{h:5});LL([[52,281],[58,284],[66,284]],'leather.1');NN([[49,261],[63,259],[78,261],[78,267],[63,270],[49,267]],'leather',{R:5});LL([[56,274],[66,277]],'linen.4');LL([[66,274],[56,277]],'linen.4');Z([[44,286],[50,285],[51,290],[45,291]],'straw',{R:3,o:1,s:1});sole('leather',291,3)},
()=>{ZZ([[43,289],[79,289],[79,296],[43,296]],'leather',{R:4,h:5});NN([[45,284],[54,280],[62,290],[56,293],[45,292]],'leather',{R:5});NN([[77,284],[68,280],[60,290],[68,293],[78,292]],'leather',{R:5});NN([[53,272],[74,272],[74,278],[53,278]],'leather',{R:4});OO(63,284,3,3,'gold',{o:1,s:0})},
()=>{low('violet');NN([[50,277],[63,274],[77,277],[77,284],[63,286],[50,284]],'linen',{R:6,l:2});OO(48,287,4.5,4.500,'linen',{l:2});sole('violet',292,3)},
()=>{boot('leather',262);LL([[56,280],[66,283]],'leather.1',2);NN([[46,261],[54,256],[63,259],[72,256],[80,261],[79,270],[72,274],[63,271],[54,275],[47,270]],'linen',{R:8,l:1});LL([[52,264],[54,269]],'linen.1');LL([[62,264],[62,268]],'linen.1');LL([[72,264],[71,269]],'linen.1');NN([[43,284],[60,286],[78,284],[78,291],[60,292],[43,291]],'linen',{R:4,l:1});sole('leather',292,3)},
()=>{boot('blue',258);NN([[49,256],[63,259],[78,256],[78,264],[63,267],[49,264]],'gold',{R:5});NN([[52,272],[38,262],[24,244],[26,258],[30,264],[25,264],[32,272],[29,273],[40,281],[52,282]],'linen',{R:7,l:2});LL([[50,275],[40,268],[32,258]],'linen.2');LL([[50,279],[41,275],[35,270]],'linen.2');sole('gold',291)},
()=>{boot('gold',250);NN([[47,250],[63,244],[80,250],[78,262],[63,267],[49,262]],'gold',{R:8});for(const y of[271,277])LL([[50,y],[63,y+3],[77,y]],'gold.1',2);LL([[45,287],[60,284],[77,286]],'gold.1',2);OO(63,255,4.500,4.500,'red',{s:1});sole('gold',291,3)},
()=>{boot('green',254);ZZ([[49,266],[77,262],[77,268],[50,272]],'straw',{R:4,o:1,s:1});LL([[47,288],[56,279],[66,288]],'straw.5',2);NN([[49,252],[63,255],[78,252],[78,260],[63,263],[49,260]],'leather',{R:5});for(let i=0;i<3;i++)LL([[42-i*2,276+i*5],[34-i*2,276+i*5]],'straw.5');sole('straw',291,5)}][f.frame]();