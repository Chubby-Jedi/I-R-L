k.rect(0,0,159,303,null,{filled:true});const W=f.width;
const E=(a,b,p,q)=>(x,y)=>((x-a)/p)**2+((y-b)/q)**2<=1;
const C=(a,b,p,c,d,q)=>{const e=c-a,g=d-b,l=e*e+g*g;return(x,y)=>{let t=((x-a)*e+(y-b)*g)/l;t=t<0?0:t>1?1:t;const m=x-a-e*t,n=y-b-g*t,r=p+(q-p)*t;return m*m+n*n<=r*r}};
const P=(v,z)=>{let q=v;if(!z){q=[];v.forEach((b,i)=>{const n=v.length,a=v[(i+n-1)%n],c=v[(i+1)%n],d=v[(i+2)%n];for(let t=0;t<1;t+=.25){const h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}})}return(x,y)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r}};
const U=(...m)=>(x,y)=>{for(const g of m)if(g(x,y))return true;return false},M=g=>(x,y)=>g(W-x,y);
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
const mb=b=>[W-b[2],b[1],W-b[0],b[3]],BB=(m,r,b,o)=>{B(m,r,b,o);B(M(m),r,mb(b),o)};
const S=f.frame?'alien':'skin',two=(p,c)=>{k.curve(p,c);k.curve(p.map(([x,y])=>[159-x,y]),c)};
BB(U(C(65,198,15.5,64,236,12.5),E(64,239,12.5,11),C(64,246,11.3,63,257,13),C(63,257,13,63,279,8.6),P([[55,274],[71,274],[76,283],[77,290],[70,293],[54,293],[46,291],[46,285]])),S,[44,180,82,295],{l:1,R:13});
two([[56,246],[60,249],[65,249],[70,246]],S+'.2');two([[58,235],[62,233],[66,234]],S+'.6');two([[56,277],[58,279]],S+'.2');two([[52,289],[52,292]],S+'.2');two([[57,290],[57,292]],S+'.2');
BB(U(C(49,135,10.5,39,162,9),C(39,162,9,35,188,7.5)),S,[26,123,61,197],{l:1,R:10});
B(P([[59,122],[80,120],[101,122],[110,135],[107,162],[104,184],[106,198],[80,204],[54,198],[56,184],[53,162],[50,135]]),S,[48,118,112,206],{l:1,R:20,s:5});
k.line(79,176,80,176,S+'.2');k.line(79,177,80,177,S+'.1');
B(P([[55,186],[80,189],[105,186],[111,205],[99,213],[82,207],[78,207],[61,213],[49,205]]),'linen',[48,184,112,215],{});
BB(U(E(34,199,10,10.5),C(42,191,3.8,44,200,3.8)),S,[23,187,49,211],{R:9,l:1});
B(P([[69,106],[91,106],[92,122],[80,129],[68,122]]),S,[66,104,94,131],{l:0,h:4});