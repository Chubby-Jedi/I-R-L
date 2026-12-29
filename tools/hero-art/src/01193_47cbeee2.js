k.rect(0,0,255,303,null,{filled:true});const G=48,sp=(v)=>v.map(([x,y])=>[x+G,y]);
const P=(v,z)=>{let q=v;if(!z){q=[];v.forEach((b,i)=>{const n=v.length,a=v[(i+n-1)%n],c=v[(i+1)%n],d=v[(i+2)%n];for(let t=0;t<1;t+=.25){const h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}})}return(x,y)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r}};
const D=(m,r,bx,{R=14,l=0,h=6,o=2,g=0,s=3}={})=>{const X=bx[0]-3,Y=bx[1]-3,w=bx[2]-X+4,n=w*(bx[3]-Y+4),d=new Float32Array(n);let z=new Float32Array(n),i=0;
for(let y=Y;i<n;y++)for(let x=0;x<w;x++,i++)d[i]=m(X+x+.5,y+.5)?99:0;
for(i=w;i<n;i++)if(d[i])d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+1.4,d[i-w+1]+1.4);
for(i=n-w-1;i>=0;i--)if(d[i])d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w+1]+1.4,d[i+w-1]+1.4);
for(i=0;i<n;i++)if(d[i]){const e=R-Math.min(R,d[i]);z[i]=Math.sqrt(R*R-e*e)}
for(let t=0;t<s;t++){const b=z.slice();for(i=w+1;i<n-w-1;i++)if(d[i])z[i]=(b[i-w-1]+b[i-w]+b[i-w+1]+b[i-1]+b[i]+b[i+1]+b[i+w-1]+b[i+w]+b[i+w+1])/9}
const O={ink:[]},nb=[];for(let j=-o;j<=o;j++)for(let a=-o;a<=o;a++)if(a*a+j*j<=o*o&&(a||j))nb.push(j*w+a);
const w2=w*2;for(i=w2;i<n-w2;i++){const p=[X+i%w+G,Y+(i/w|0)];if(p[0]<0||p[0]>255||p[1]<0||p[1]>303)continue;if(d[i]){const a=(z[i-2]+z[i-1]-z[i+1]-z[i+2])/6,b=(z[i-w2]+z[i-w]-z[i+w]-z[i+w2])/6,v=(-.5*a-.68*b+.54)/Math.sqrt(a*a+b*b+1),t=Math.max(0,Math.min(1,(v+g+.35)/1.35));(O[r+'.'+Math.round(l+t*(h-l))]??=[]).push(p)}
else if(o)for(const e of nb)if(d[i+e]>0){O.ink.push(p);break}}
for(const c in O)for(let i=0;i<O[c].length;i+=4000)k.points(O[c].slice(i,i+4000),c)};
const bb=v=>{const a=v.map(p=>p[0]),b=v.map(p=>p[1]);return[Math.floor(Math.min(...a)-3),Math.floor(Math.min(...b)-3),Math.ceil(Math.max(...a)+3),Math.ceil(Math.max(...b)+3)]},mv=v=>v.map(([x,y])=>[160-x,y]);
const N=(v,r,o={})=>D(P(v,o.z),r,bb(v),o),NN=(v,r,o)=>{N(v,r,o);N(mv(v),r,o)},Z=(v,r,o)=>N(v,r,{z:1,...o});
const O=(x,y,a,b,r,o)=>D((X,Y)=>((X-x)/a)**2+((Y-y)/b)**2<=1,r,[Math.floor(x-a),y-b|0,x+a+1|0,y+b+1|0],{R:Math.min(a,b)+1,...o});
const L=(p,c,n=1)=>{for(let i=0;i<n;i++)k.curve(p.map(([x,y])=>[x+G,y+i]),c)},LL=(p,c,n)=>{L(p,c,n);L(p.map(([x,y])=>[159-x,y]),c,n)};
const star=(x,y,r,c)=>{x+=G;for(let i=-r;i<=r;i++){const t=Math.max(0,Math.round((r-Math.abs(i))/3));k.line(x+i,y-t,x+i,y+t,c);k.line(x-t,y+i,x+t,y+i,c)}};
const cape=(r,y,o={})=>{N([[56,116],[80,112],[104,116],[128,140],[136,190],[142,y-10],[118,y],[98,y-5],[80,y],[62,y-5],[42,y],[18,y-10],[24,190],[32,140]],r,{R:30,s:7,h:5,...o});LL([[34,160],[28,210],[26,y-10]],r+'.1');LL([[42,200],[38,240],[38,y-8]],r+'.1')};
const fe=(x,y,a,len,w,r)=>{const c=Math.cos(a),s=Math.sin(a),q=[[0,-w*.6],[len*.5,-w],[len*.88,-w*.7],[len,0],[len*.85,w*.7],[len*.5,w],[0,w*.6]].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c]);NN(q,r,{R:w+3,s:2,g:.05})};
const wings=(A,B2,C2)=>{const at=t=>[54-t*52,146-Math.sin(t*1.57)*68];
for(let i=0;i<=8;i++){const t=i/8,[x,y]=at(t);fe(x,y,1.65+t*1.85,46+t*(i>7?-4:6)+Math.sin(t*3)*14,6.5,A)}
for(let i=0;i<=7;i++){const t=i/7,[x,y]=at(t);fe(x,y,1.6+t*1.75,30+t*4,5.5,B2)}
NN([[58,152],[46,146],[28,120],[14,92],[0,76],[-4,70],[4,67],[20,78],[36,98],[50,122],[60,136]],C2,{R:8})};
[()=>{N([[42,124],[80,116],[118,124],[126,150],[124,192],[80,202],[36,192],[34,150]],'leather',{R:18,s:5,h:5});N([[36,112],[80,106],[124,112],[126,126],[80,130],[34,126]],'red',{R:9});for(const x of[28,132])O(x,117,9,10,'red');for(const x of[28,132])k.ellipse(x+G-4,113,x+G+4,121,'red.1');NN([[20,152],[34,146],[40,164],[38,188],[24,190],[16,170]],'leather',{R:9});LL([[18,165],[28,168],[38,165]],'straw.4',2)},
()=>{cape('red',280);for(let i=0;i<3;i++)LL([[20,264+i],[42,274+i],[60,270+i],[79,274+i]],i==2?'gold.1':'gold.4')},
()=>{cape('steel',286,{h:2});for(let j=5;j>=0;j--)for(let i=0;i<13;i++){const x=20+i*9.6+(j%2)*4.8,y=150+j*22;if(x>134||(j<1&&(x<30||x>128)))continue;N([[x-5,y],[x,y-5],[x+5,y],[x+4,y+16],[x,y+24],[x-4,y+16]],(i+j)%3?'steel':'violet',{R:7,h:2,o:1,s:1})}},
()=>{wings('red','gold','red');for(const[x,y]of[[-30,40],[190,40],[-34,150],[194,150],[6,214],[154,214]])star(x,y,4,'gold.5')},
()=>{Z([[136,8],[142,8],[142,294],[136,294]],'leather',{R:4});O(139,8,7,7,'gold');N([[136,18],[156,14],[176,22],[202,16],[196,46],[203,76],[178,82],[156,74],[136,80]],'violet',{R:16,s:5});for(let i=0;i<6;i++){const a=i*1.047-1.57;star(Math.round(168+18*Math.cos(a)),Math.round(48+18*Math.sin(a)),4,'gold.5')}O(168.5,48.5,6,6,'gold');for(let i=0;i<3;i++)L([[137,74+i],[156,68+i],[178,76+i],[200,70+i]],'gold.4')},
()=>{cape('blue',286,{l:2,h:6});for(const[x,y,r]of[[30,190,4],[36,232,3],[26,256,4],[130,200,3],[124,240,4],[136,262,3],[28,160,3],[132,168,4]])star(x,y,r,'white');for(let i=0;i<2;i++)LL([[20,270+i],[42,280+i],[62,275+i],[79,280+i]],'violet.4')},
()=>{cape('blue',262,{h:4});NN([[27,152],[43,142],[51,200],[45,240],[28,244],[20,200]],'gold',{R:10,h:5});for(const y of[172,196,220]){star(33,y,5,'red.3');star(126,y,5,'red.3')}},
()=>{N([[18,140],[34,132],[80,130],[126,132],[142,140],[142,160],[126,168],[80,170],[34,168],[18,160]],'green',{R:15,s:4});for(const x of[18,142]){O(x,150,11,19,'green');for(const r of[13,8,3])k.ellipse(x+G-r*.55,150-r,x+G+r*.55,150+r,'green.1')}for(const x of[36,124])Z([[x-4,130],[x+4,130],[x+4,170],[x-4,170]],'leather',{R:4});N([[58,170],[102,170],[108,196],[80,202],[52,196]],'straw',{R:9})},
()=>{wings('linen','straw','gold');for(const[x,y]of[[-28,44],[188,44],[-34,152],[194,152]])star(x,y,4,'gold.6')}][f.frame]();