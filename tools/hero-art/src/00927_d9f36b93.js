k.rect(0,0,159,303,null,{filled:true});const W=f.width;
const P=(v,z)=>{let q=v;if(!z){q=[];v.forEach((b,i)=>{const n=v.length,a=v[(i+n-1)%n],c=v[(i+1)%n],d=v[(i+2)%n];for(let t=0;t<1;t+=.25){const h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}})}return(x,y)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r}};
const M=g=>(x,y)=>g(W-x,y);
const B=(m,r,bx,{R=14,l=0,h=6,o=2,g=0,s=3}={})=>{const X=bx[0]-3,Y=bx[1]-3,w=bx[2]-X+4,n=w*(bx[3]-Y+4),d=new Float32Array(n);let z=new Float32Array(n),i=0;
for(let y=Y;i<n;y++)for(let x=0;x<w;x++,i++)d[i]=m(X+x+.5,y+.5)?99:0;
for(i=w;i<n;i++)if(d[i])d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+1.4,d[i-w+1]+1.4);
for(i=n-w-1;i>=0;i--)if(d[i])d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w+1]+1.4,d[i+w-1]+1.4);
for(i=0;i<n;i++)if(d[i]){const e=R-Math.min(R,d[i]);z[i]=Math.sqrt(R*R-e*e)}
for(let t=0;t<s;t++){const b=z.slice();for(i=w+1;i<n-w-1;i++)if(d[i])z[i]=(b[i-w-1]+b[i-w]+b[i-w+1]+b[i-1]+b[i]+b[i+1]+b[i+w-1]+b[i+w]+b[i+w+1])/9}
const O={ink:[]},nb=[];for(let j=-o;j<=o;j++)for(let a=-o;a<=o;a++)if(a*a+j*j<=o*o&&(a||j))nb.push(j*w+a);
const w2=w*2;for(i=w2;i<n-w2;i++){const p=[X+i%w,Y+(i/w|0)];if(d[i]){const a=(z[i-2]+z[i-1]-z[i+1]-z[i+2])/6,b=(z[i-w2]+z[i-w]-z[i+w]-z[i+w2])/6,v=(-.5*a-.68*b+.54)/Math.sqrt(a*a+b*b+1),t=Math.max(0,Math.min(1,(v+g+.35)/1.35));(O[r+'.'+Math.round(l+t*(h-l))]??=[]).push(p)}
else if(o)for(const e of nb)if(d[i+e]>0){O.ink.push(p);break}}
for(const c in O)for(let i=0;i<O[c].length;i+=4000)k.points(O[c].slice(i,i+4000),c)};
const mb=b=>[W-b[2],b[1],W-b[0],b[3]],BB=(m,r,b,o)=>{B(m,r,b,o);B(M(m),r,mb(b),o)},two=(p,c)=>{k.curve(p,c);k.curve(p.map(([x,y])=>[159-x,y]),c)};
const F=f.frame,sole=(r,y)=>BB((x,Y)=>x>43&&x<79&&Y>=y&&Y<=295,r,[43,y,79,296],{R:3,h:r=='linen'?6:4,s:1});
if(F==0){
BB(P([[53,279],[63,281],[73,279],[78,286],[78,293],[60,294],[44,293],[45,286]]),'blue',[42,276,80,296],{R:9});
BB(P([[44,287],[52,286],[54,292],[44,293]]),'linen',[42,284,56,294],{R:5,o:1,s:1});
two([[57,283],[62,285],[68,283]],'white');two([[56,287],[62,289],[69,287]],'white');sole('linen',291);
}else if(F==1){
BB(P([[51,268],[76,268],[77,282],[78,293],[60,294],[42,293],[43,285],[50,280]]),'red',[40,265,80,296],{R:11});
two([[52,281],[58,284],[66,284]],'red.1');sole('leather',291);
BB(P([[49,263],[63,262],[78,263],[78,271],[63,273],[49,271]]),'gold',[46,260,80,275],{R:6});
}else{
BB(P([[48,252],[78,252],[77,268],[77,282],[78,293],[60,294],[42,293],[43,285],[50,279],[50,268]]),'violet',[40,249,80,296],{R:12,s:4});
two([[54,266],[60,268],[67,267]],'violet.1');
BB(P([[49,273],[76,273],[77,279],[49,279]],1),'leather',[48,272,78,280],{R:4,o:1,s:1});BB(P([[60,271],[68,271],[68,281],[60,281]],1),'gold',[59,270,69,282],{R:4,o:1,s:1});
sole('leather',290);
BB(P([[46,246],[55,250],[63,244],[71,250],[79,246],[79,256],[63,260],[46,256]],1),'gold',[44,243,81,261],{R:6});
}