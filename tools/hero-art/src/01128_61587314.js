const W=160,H=304;k.rect(0,0,159,303,null,{filled:true});
const C=(a,b,p,c,d,q)=>{const e=c-a,g=d-b,l=e*e+g*g||1;return(x,y)=>{let t=((x-a)*e+(y-b)*g)/l;t=t<0?0:t>1?1:t;const m=x-a-e*t,n=y-b-g*t,r=p+(q-p)*t;return m*m+n*n<=r*r}};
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
const K=(c,r,o={})=>D((x,y)=>c.some(q=>C(...q)(x,y)),r,bb(c.flatMap(q=>[[q[0]-q[2],q[1]-q[2]],[q[0]+q[2],q[1]+q[2]],[q[3]-q[5],q[4]-q[5]],[q[3]+q[5],q[4]+q[5]]])),o),KK=(c,r,o)=>{K(c,r,o);K(c.map(q=>[160-q[0],q[1],q[2],160-q[3],q[4],q[5]]),r,o)};
const L=(p,c,n=1)=>{for(let i=0;i<n;i++)k.curve(p.map(([x,y])=>[x,y+i]),c)},LL=(p,c,n)=>{L(p,c,n);L(p.map(([x,y])=>[159-x,y]),c,n)};
const star=(x,y,r,c)=>{for(let i=-r;i<=r;i++){const t=Math.max(0,Math.round((r-Math.abs(i))/3));k.line(x+i,y-t,x+i,y+t,c);k.line(x-t,y+i,x+t,y+i,c)}};
const dye=(t,from,to,x0=20,y0=110,x1=140,y1=300)=>{const g={};for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){if(!t(x,y))continue;const c=k.get(x,y);if(c&&c.startsWith(from+'.'))(g[to+c.slice(from.length)]??=[]).push([x,y])}for(const c in g)k.points(g[c],c)};
const arc=(p,r)=>{for(let y=p[1];y<p[3];y+=6)for(let x=p[0]+((y/6|0)%2)*4;x<p[2];x+=8){for(const[a,b]of[[0,0],[1,2],[2,3],[3,3],[4,3],[5,2],[6,0]]){const c=k.get(x+a,y+b);if(c&&c.startsWith(r+'.'))k.px(x+a,y+b,r+'.'+Math.max(0,+c.slice(-1)-2))}}};
const skirt=(r,o)=>N([[57,176],[80,174],[103,176],[111,197],[96,202],[80,203],[64,202],[49,197]],r,{R:16,...o}),robe=(r,y,o)=>N([[57,174],[80,172],[103,174],[111,205],[116,y-6],[98,y],[80,y+1],[62,y],[44,y-6],[49,205]],r,{R:20,s:6,...o});
const slv=(r,o)=>KK([[49,135,14.5,39,162,13]],r,{R:13,...o}),cuff=(r,o)=>NN([[25,160],[38,168],[54,168],[53,176],[38,177],[24,169]],r,{R:5,...o}),wide=(r,o)=>KK([[49,135,14.5,37,176,14]],r,{R:13,...o});
const chest=(r,o)=>N([[61,119],[80,122],[99,119],[110,131],[107,154],[104,178],[80,181],[56,178],[53,154],[50,131]],r,{R:20,s:5,...o});
const collar=(r,o)=>{Z([[60,118],[70,116],[80,132],[90,116],[100,118],[96,130],[80,145],[64,130]],r,{R:5,s:1,...o});Z([[69,116],[91,116],[80,134]],'linen',{R:6,h:4,o:1})},round=(r,o)=>N([[62,117],[80,124],[98,117],[95,127],[80,133],[65,127]],r,{R:5,s:1,...o});
const belt=(r='leather',b='gold')=>{const q=x=>(x-80)*(x-80)*-.003;D((x,y)=>x>53&&x<107&&y>171+q(x)&&y<181+q(x),r,[53,167,107,182],{R:7});if(b){Z([[72,168],[88,168],[88,184],[72,184]],b,{R:5});k.rect(77,173,83,179,'leather.1',{filled:true})}};
const hem=(c,y=194)=>{for(let i=0;i<3;i++)k.curve([[51,y+i],[64,y+3+i],[80,y+4+i],[95,y+3+i],[108,y+i]],c+(i==2?'.1':i?'.3':'.5'))};
const plain=(r,c,o)=>{skirt(r,o);LL([[64,182],[62,190],[59,198]],r+'.1');slv(r,o);cuff(c,o&&{});chest(r,o)};
const lace=(c)=>{for(let i=0;i<4;i++){k.line(76,136+i*6,83,140+i*6,c);k.line(83,136+i*6,76,140+i*6,c)}};
[()=>{plain('linen','linen',{l:0,h:5});round('leather',{h:5});lace('leather.1');belt()},
()=>{plain('green','leather');round('straw');NN([[62,136],[72,132],[73,148],[66,152]],'leather',{R:5,o:1});belt();for(const x of[58,68,91,101])L([[x,190],[x+2,187],[x+3,191]],'green.6')},
()=>{plain('blue','gold');hem('gold');collar('gold');belt()},
()=>{plain('linen','blue');dye((x,y)=>y%12<6,'linen','blue');round('blue');belt('straw',null);NN([[80,173],[92,184],[86,196],[80,182]],'straw',{R:4,o:1})},
()=>{skirt('red');hem('gold');slv('red');NN([[33,122],[52,118],[66,126],[62,142],[44,148],[31,140]],'leather',{R:10});cuff('leather');chest('red');Z([[72,122],[88,122],[90,176],[70,176]],'leather',{R:8,o:1});for(let y=132;y<168;y+=10)O(80.5,y,3,3,'gold',{o:1,s:0});round('gold');belt()},
()=>{robe('violet',262);LL([[66,190],[62,225],[58,254]],'violet.1');Z([[73,184],[87,184],[92,264],[68,264]],'blue',{R:8,l:0,h:4,o:1});for(let i=0;i<4;i++){const y=196+i*17;star(80,y,5,'blue.6');k.line(76,y+7,84,y+7,'blue.5')}wide('violet');NN([[23,176],[37,183],[52,180],[51,188],[37,192],[22,186]],'gold',{R:5});chest('violet');collar('gold');for(const x of[62,97])star(x,158,4,'blue.6');belt('gold','blue')},
()=>{skirt('green');arc([48,176,112,202],'green');hem('gold');slv('green');arc([22,120,64,176],'green');arc([96,120,138,176],'green');cuff('gold');NN([[31,128],[42,117],[58,117],[66,128],[56,140],[40,143]],'gold',{R:9});chest('green');arc([50,120,110,180],'green');round('gold');Z([[80,138],[90,150],[80,164],[70,150]],'red',{R:8,s:1});belt()},
()=>{skirt('steel');slv('steel');arc([22,120,64,176],'steel');arc([96,120,138,176],'steel');cuff('leather');chest('steel');Z([[63,120],[97,120],[98,205],[80,214],[62,205]],'blue',{R:12,s:4});LL([[66,122],[66,204]],'gold.4',1);Z([[80,136],[90,141],[89,154],[80,163],[71,154],[70,141]],'gold',{R:7,s:1});star(80,149,6,'gold.6');belt()},
()=>{plain('straw','linen',{h:5});N([[63,132],[80,136],[97,132],[103,170],[108,204],[80,211],[52,204],[57,170]],'red',{R:16,s:5});LL([[64,133],[62,122]],'red.2',3);Z([[69,184],[91,184],[89,200],[71,200]],'linen',{R:6});O(80.5,192,4,4,'red',{o:0});star(80,152,6,'gold.5');round('straw');belt('red',null)},
()=>{N([[56,176],[80,174],[104,176],[113,199],[96,206],[80,208],[64,206],[47,199]],'steel',{R:14});LL([[52,190],[66,194],[79,195]],'steel.1');slv('steel');LL([[30,150],[40,154],[52,152]],'steel.1');cuff('gold');NN([[26,130],[36,116],[56,114],[67,126],[58,140],[40,145],[27,143]],'steel',{R:12});LL([[29,141],[42,142],[57,137]],'gold.4',2);chest('steel');L([[80,128],[80,168]],'steel.1');LL([[58,152],[68,160],[79,161]],'steel.2');round('gold');N([[80,155],[72,147],[74,139],[80,142],[86,139],[88,147]],'red',{R:7,s:1});belt()}][f.frame]();