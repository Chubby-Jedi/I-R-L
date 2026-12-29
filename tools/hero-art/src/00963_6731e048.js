k.rect(0,0,159,303,null,{filled:true});const W=f.width;
const C=(a,b,p,c,d,q)=>{const e=c-a,g=d-b,l=e*e+g*g;return(x,y)=>{let t=((x-a)*e+(y-b)*g)/l;t=t<0?0:t>1?1:t;const m=x-a-e*t,n=y-b-g*t,r=p+(q-p)*t;return m*m+n*n<=r*r}};
const P=v=>(x,y)=>{let r=false;for(let i=0,j=v.length-1;i<v.length;j=i++){const a=v[i],c=v[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r};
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
if(!f.frame){
const m=P([[53,182],[81,182],[81,214],[78.5,240],[76,274],[51,274],[49.500,240],[47.500,214],[49,196]]);
BB(m,'leather',[46,181,82,275],{R:12,s:9});
two([[52,204],[56,211],[63,214]],'leather.1');two([[54,239],[60,243],[68,241]],'leather.1');two([[57,247],[63,249]],'leather.1');two([[72,212],[73,222]],'leather.1');
BB(P([[51,266],[76,266],[76,274],[51,274]]),'leather',[50,265,77,275],{R:5,h:5});
}else{
BB(P([[53,182],[81,182],[81,210],[79,236],[47,236],[47.500,210],[49,196]]),'straw',[46,181,82,237],{R:12,h:5,s:9});
two([[53,204],[57,212],[64,214]],'straw.1');two([[71,212],[70,224]],'straw.1');two([[56,220],[60,223]],'straw.1');
BB(P([[46,229],[80,229],[79,237],[46,237]]),'straw',[44,228,81,238],{R:5,l:1});
}
B(P([[53,181],[107,181],[108,189],[52,189]]),'leather',[51,180,109,190],{R:5,h:4});B(P([[77,181],[83,181],[83,189],[77,189]]),'gold',[76,180,84,190],{R:4,o:1,s:1});