if(f.frame==4){k.shift({dx:0,dy:-11});return}
k.rect(0,0,159,239,null,{filled:true});const W=f.width,Q=y=>4+(y-4)*.865;
const E=(a,b,p,q)=>{b=Q(b);return(x,y)=>((x-a)/p)**2+((y-b)/q)**2<=1};
const P=(v,z)=>{v=v.map(([x,y])=>[x,Q(y)]);let q=v;if(!z){q=[];v.forEach((b,i)=>{const n=v.length,a=v[(i+n-1)%n],c=v[(i+1)%n],d=v[(i+2)%n];for(let t=0;t<1;t+=.25){const h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}})}return(x,y)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r}};
const B=(m,r,bx,{R=14,l=0,h=6,o=2,g=0,s=3}={})=>{const X=bx[0]-3,Y=Math.floor(Q(bx[1]))-3,w=bx[2]-X+4,n=w*(Math.ceil(Q(bx[3]))+2-Y+4),d=new Float32Array(n);let z=new Float32Array(n),i=0;
for(let y=Y;i<n;y++)for(let x=0;x<w;x++,i++)d[i]=m(X+x+.5,y+.5)?99:0;
for(i=w;i<n;i++)if(d[i])d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+1.4,d[i-w+1]+1.4);
for(i=n-w-1;i>=0;i--)if(d[i])d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w+1]+1.4,d[i+w-1]+1.4);
for(i=0;i<n;i++)if(d[i]){const e=R-Math.min(R,d[i]);z[i]=Math.sqrt(R*R-e*e)}
for(let t=0;t<s;t++){const b=z.slice();for(i=w+1;i<n-w-1;i++)if(d[i])z[i]=(b[i-w-1]+b[i-w]+b[i-w+1]+b[i-1]+b[i]+b[i+1]+b[i+w-1]+b[i+w]+b[i+w+1])/9}
const O={ink:[]},nb=[];for(let j=-o;j<=o;j++)for(let a=-o;a<=o;a++)if(a*a+j*j<=o*o&&(a||j))nb.push(j*w+a);
const w2=w*2;for(i=w2;i<n-w2;i++){const p=[X+i%w,Y+(i/w|0)];if(d[i]){const a=(z[i-2]+z[i-1]-z[i+1]-z[i+2])/6,b=(z[i-w2]+z[i-w]-z[i+w]-z[i+w2])/6,v=(-.5*a-.68*b+.54)/Math.sqrt(a*a+b*b+1),t=Math.max(0,Math.min(1,(v+g+.35)/1.35));(O[r+'.'+Math.round(l+t*(h-l))]??=[]).push(p)}
else if(o)for(const e of nb)if(d[i+e]>0){O.ink.push(p);break}}
for(const c in O)for(let i=0;i<O[c].length;i+=4000)k.points(O[c].slice(i,i+4000),c)};
const V=(a,c)=>k.curve(a.map(([x,y])=>[x,Q(y)]),c);
const star=(x,y,r,c='gold.5')=>{y=Math.round(Q(y));for(let i=-r;i<=r;i++){const t=Math.max(0,Math.round((r-Math.abs(i))/3));k.line(x+i,y-t,x+i,y+t,c);k.line(x-t,y+i,x+t,y+i,c)}k.px(x,y,'gold.6')};
if(f.frame==0){
B(P([[36,66],[50,46],[60,26],[76,10],[98,6],[112,14],[104,18],[100,24],[108,42],[122,66],[80,74]]),'violet',[33,3,125,76],{R:20,s:5});
for(const a of[[[64,28],[74,32],[88,30]],[[82,14],[90,20],[101,21]]])V(a,'violet.1');
B(P([[40,56],[80,64],[118,56],[122,68],[80,76],[37,68]]),'gold',[34,54,125,79],{R:7});
B(P([[12,72],[36,64],[80,72],[124,64],[148,72],[130,83],[80,88],[30,83]]),'violet',[9,60,151,90],{R:9,g:.05,s:5});
star(66,46,6);star(92,40,4);star(82,24,3);
B(P([[74,59],[88,59],[88,76],[74,76]],1),'gold',[73,58,89,77],{R:4});k.rect(78,Q(65),83,Q(71),'violet.1',{filled:true});
}else{
B(P([[104,58],[108,38],[120,18],[140,6],[142,22],[134,40],[118,56]]),'red',[101,4,145,60],{R:9});V([[108,56],[118,36],[137,11]],'red.1');for(const a of[[[116,40],[124,40]],[[121,32],[131,30]],[[126,24],[136,20]]])k.line(a[0][0],Q(a[0][1]),a[1][0],Q(a[1][1]),'red.1');
B(P([[36,66],[40,46],[56,32],[82,26],[108,34],[122,52],[124,66],[80,74]]),'green',[33,23,127,76],{R:24,s:5});
for(const a of[[[56,40],[74,46],[96,40]],[[70,32],[84,36],[100,34]]])V(a,'green.1');
B(P([[36,58],[80,66],[124,58],[126,70],[80,78],[34,70]]),'leather',[31,56,129,80],{R:7});
B(P([[14,60],[34,66],[80,74],[126,68],[142,66],[132,80],[80,88],[34,82]]),'green',[11,57,146,90],{R:9,g:.05,s:5});
B(E(109,66,7,7),'gold',[101,56,117,76],{R:7});k.disc(109,Q(66),2.5,'blue.3');k.px(108,Q(66)-1,'blue.6');
}