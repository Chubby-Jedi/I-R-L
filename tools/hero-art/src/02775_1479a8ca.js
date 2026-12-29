const W=f.width,G=W-160>>1,SQ=.8;k.rect(0,0,W-1,303,null,{filled:true});
const P=v=>{const q=[];v.forEach((b,i)=>{const n=v.length,a=v[(i+n-1)%n],c=v[(i+1)%n],d=v[(i+2)%n];for(let t=0;t<1;t+=.25){const h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}});let U=-1e9,X=[];return(x,y)=>{if(y!==U){U=y;X=[];for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y))X.push((c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])}}let r=false;for(const c of X)if(x<c)r=!r;return r}};
const D=(m,r,bx,{R=14,l=0,h=6,o=2,g=0,s=3}={})=>{const X=bx[0]-3,Y=bx[1]-3,w=bx[2]-X+4,n=w*(bx[3]-Y+4),d=new Float32Array(n);let z=new Float32Array(n),i=0;
for(let y=Y;i<n;y++)for(let x=0;x<w;x++,i++)d[i]=m(X+x+.5,y+.5)?99:0;
for(i=w;i<n;i++)if(d[i])d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+1.4,d[i-w+1]+1.4);
for(i=n-w-1;i>=0;i--)if(d[i])d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w+1]+1.4,d[i+w-1]+1.4);
for(i=0;i<n;i++)if(d[i]){const e=R-Math.min(R,d[i]);z[i]=Math.sqrt(R*R-e*e)}
for(let t=0;t<s;t++){const b=z.slice();for(i=w+1;i<n-w-1;i++)if(d[i])z[i]=(b[i-w-1]+b[i-w]+b[i-w+1]+b[i-1]+b[i]+b[i+1]+b[i+w-1]+b[i+w]+b[i+w+1])/9}
const O={ink:[]},nb=[];for(let j=-o;j<=o;j++)for(let a=-o;a<=o;a++)if(a*a+j*j<=o*o&&(a||j))nb.push(j*w+a);
const w2=w*2;for(i=w2;i<n-w2;i++){const p=[X+i%w+G,Y+(i/w|0)];if(p[0]<0||p[0]>=W||p[1]<0||p[1]>303)continue;if(d[i]){const a=(z[i-2]+z[i-1]-z[i+1]-z[i+2])/6,b=(z[i-w2]+z[i-w]-z[i+w]-z[i+w2])/6,v=(-.5*a-.68*b+.54)/Math.sqrt(a*a+b*b+1),t=Math.max(0,Math.min(1,(v+g+.35)/1.35));(O[r+'.'+Math.round(l+t*(h-l))]??=[]).push(p)}
else if(o)for(const e of nb)if(d[i+e]>0){O.ink.push(p);break}}
for(const c in O)for(let i=0;i<O[c].length;i+=4000)k.points(O[c].slice(i,i+4000),c)};
const sx=x=>80+(x-80)*SQ,bb=v=>{const a=v.map(p=>p[0]),b=v.map(p=>p[1]);return[Math.floor(Math.min(...a)-3),Math.floor(Math.min(...b)-3),Math.ceil(Math.max(...a)+3),Math.ceil(Math.max(...b)+3)]};
const N=(v,r,o={})=>{v=v.map(([x,y])=>[sx(x),y]);D(P(v),r,bb(v),o)},NN=(v,r,o)=>{N(v,r,o);N(v.map(([x,y])=>[160-x,y]),r,o)};
const O=(x,y,a,b,r,o)=>{x=sx(x);D((X,Y)=>((X-x)/a)**2+((Y-y)/b)**2<=1,r,[Math.floor(x-a),Math.floor(y-b),x+a+1|0,y+b+1|0],{R:Math.min(a,b)+1,...o})};
const star=(x,y,r,c)=>{x=Math.round(80+(x-80)*.9)+G;for(let i=-r;i<=r;i++){const t=Math.max(0,Math.round((r-Math.abs(i))/3));k.line(x+i,y-t,x+i,y+t,c);k.line(x-t,y+i,x+t,y+i,c)}};
const fe=(x,y,a,len,w,r,o)=>{const c=Math.cos(a),s=Math.sin(a);NN([[0,-w*.6],[len*.5,-w],[len*.88,-w*.7],[len,0],[len*.85,w*.7],[len*.5,w],[0,w*.6]].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c]),r,{R:w+3,s:2,g:.05,...o})};
const at=t=>[54-t*62,146-Math.sin(t*1.57)*82];for(let i=0;i<=10;i++){const t=i/10,[x,y]=at(t);fe(x,y,1.45+t*2.2,58+22*Math.sin(t*2.8),7,i%2?'gold':'orange',{l:i%2?1:2})}for(let i=0;i<=7;i++){const t=i/7,[x,y]=at(t);fe(x,y,1.4+t*2,34,6,'gold',{l:3})}NN([[60,156],[46,150],[26,118],[8,86],[-8,68],[-14,58],[-2,56],[18,72],[36,102],[52,126],[62,138]],'linen',{R:8,l:3});for(const[x,y]of[[40,120],[20,90],[0,68]])for(const X of[x,160-x])O(X,y,4,5,'red',{o:1});for(const[x,y,r]of[[-30,60,4],[-34,130,3],[8,200,3],[36,226,2]])for(const X of[x,159-x])star(X,y,r,'white');
let e=0;for(let y=0;y<304;y++)e+=!!k.get(0,y)+!!k.get(255,y);console.log('edge pixels',e);