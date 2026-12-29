k.rect(0,0,63,63,null,{filled:true});const W=f.width;
const P=(v,z)=>{let q=v;if(!z){q=[];v.forEach((b,i)=>{const n=v.length,a=v[(i+n-1)%n],c=v[(i+1)%n],d=v[(i+2)%n];for(let t=0;t<1;t+=.25){const h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}})}return(x,y)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r}};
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
const star=(x,y,s,c)=>{for(let i=-s;i<=s;i++){const t=Math.max(0,Math.round((s-Math.abs(i))/3));k.line(x+i,y-t,x+i,y+t,c);k.line(x-t,y+i,x+t,y+i,c)}};
const F=f.frame,sh=(n)=>P([[32,3+n],[58-n,10+n*.7],[58-n,34],[50-n*.8,50-n*.7],[32,61-n],[14+n*.8,50-n*.7],[6+n,34],[6+n,10+n*.7]],1),all=[4,4,59,59];
B(sh(0),'gold',[5,3,59,61],{R:5,s:1});B(sh(5),['green','blue','red'][F],[10,7,54,57],{R:30,l:1,h:4,o:1,s:2});
const rot=(pts,a,cx=32,cy=30)=>pts.map(([x,y])=>[cx+x*Math.cos(a)-y*Math.sin(a),cy+x*Math.sin(a)+y*Math.cos(a)]);
if(F==1){B(P([[14,20],[50,20],[50,43],[34,45],[32,47],[30,45],[14,43]],1),'leather',[13,19,51,48],{R:4,s:1});
B(P([[17,17],[25,15],[32,18],[32,41],[25,38],[17,40]],1),'linen',[16,14,33,42],{R:10,l:2,o:1});B(P([[47,17],[39,15],[32,18],[32,41],[39,38],[47,40]],1),'linen',[31,14,48,42],{R:10,l:2,o:1});
k.line(32,19,32,40,'linen.0');for(const y of[21,25,29,33]){k.line(20,y,24,y-1,'linen.1');k.line(25,y-1,28,y,'linen.1')}star(40,27,6,'violet.3');star(40,27,3,'gold.4');k.px(40,27,'white');
k.rect(35,39,37,49,'red.3',{filled:true});k.line(35,39,35,49,'red.5');k.px(36,49,null);k.px(36,49,'blue.2');star(20,49,2,'gold.6');star(47,12,0,'gold.6');}
else{const a=.74;B(P(rot([[0,-24],[4,-18],[3.6,7],[-3.6,7],[-4,-18]],a),1),'steel',all,{R:4,s:1});{const q=rot([[0,-19],[0,5]],a);k.line(...q[0],...q[1],'steel.2')}
B(P(rot([[-2.2,8],[2.2,8],[2.2,18],[-2.2,18]],a),1),'leather',all,{R:3,s:1});B(P(rot([[-10,5],[10,5],[11.500,8.500],[-11.500,8.500]],a),1),'gold',all,{R:3,s:1});B(P(rot([[0,16],[3.4,19],[0,22.400],[-3.4,19]],a)),'gold',all,{R:4,s:1});star(21,20,4,'gold.6');star(46,37,3,'gold.6');}