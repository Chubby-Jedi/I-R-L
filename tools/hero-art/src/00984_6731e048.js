const hi=f.frame?227:263,ram=f.frame?'straw':'leather',N=9,out=[];
for(let x=44;x<116;x++){const c=[];for(let y=191;y<=hi;y++)c.push(k.get(x,y));
for(let i=0;i<c.length;i++){if(!c[i]||!c[i].startsWith(ram))continue;const n={};for(let j=Math.max(0,i-N);j<=Math.min(c.length-1,i+N);j++)if(c[j]&&c[j].startsWith(ram))n[c[j]]=(n[c[j]]||0)+1;let b=c[i],m=0;for(const q in n)if(n[q]>m){m=n[q];b=q}if(b!==c[i])out.push([x,191+i,b])}}
const g={};for(const[x,y,c]of out)(g[c]??=[]).push([x,y]);for(const c in g)k.points(g[c],c);
const two=(p,c)=>{k.curve(p,c);k.curve(p.map(([x,y])=>[159-x,y]),c)};
if(!f.frame){two([[52,204],[56,211],[63,214]],'leather.1');two([[54,239],[60,243],[68,241]],'leather.1');two([[57,247],[63,249]],'leather.1')}
else{two([[53,204],[57,212],[64,214]],'straw.1');two([[56,220],[60,223]],'straw.1')}