k.rect(0,0,255,303,null,{filled:true});const G=48,F=f.frame;
const poly=(v,r)=>{const q=v.map(([x,y])=>[x+G,y]),c=[q.reduce((a,p)=>a+p[0],0)/q.length,q.reduce((a,p)=>a+p[1],0)/q.length];k.polygon(q.map(([x,y])=>[x+Math.sign(x-c[0])*2,y+Math.sign(y-c[1])*2]),'ink',{filled:true});k.polygon(q,r+'.3',{filled:true});k.line(q[0][0],q[0][1],q[1][0],q[1][1],r+'.5');k.line(q[0][0],q[0][1]+1,q[1][0],q[1][1]+1,r+'.4');k.line(q[2][0],q[2][1],q[3][0],q[3][1],r+'.1')};
const gem=(x,y,r,c)=>{x+=G;k.disc(x,y,r+2,'ink');k.disc(x,y,r,'gold.3');k.disc(x-1,y-1,r-1,'gold.5');k.disc(x,y,r-3,c+'.3');k.disc(x-1,y-1,Math.max(1,r-5),c+'.5');k.px(x-2,y-2,'white')};
const two=fn=>{fn(v=>v);fn(v=>v.map(([x,y])=>[160-x,y]))};
const strap=r=>two(t=>{poly(t([[55,120],[62,119],[61,176],[53,176]]),r);const b=t([[57,0]])[0][0];k.rect(b+G-5,146,b+G+5,154,'ink',{filled:true});k.rect(b+G-3,148,b+G+3,152,'gold.4',{filled:true})});
const mantle=r=>two(t=>poly(t([[36,124],[62,115],[76,128],[44,138]]),r));
const cross=r=>{poly([[50,124],[58,120],[108,170],[104,178]],r);k.rect(78+G,146,86+G,155,'ink',{filled:true});k.rect(80+G,148,84+G,153,'gold.4',{filled:true})};
if(F==0)strap('teal');
if(F==1){two(t=>poly(t([[52,118],[64,115],[80,128],[74,136]]),'pink'));k.disc(80+G,133,7,'ink');k.disc(80+G,133,5,'pink.4');k.disc(79+G,131,2,'pink.6');poly([[72,138],[79,138],[74,156],[66,152]],'pink');poly([[82,138],[88,138],[95,152],[87,156]],'pink')}
if(F==2||F==3)cross(F==2?'leather':'red');
if(F==6){cross('leather');poly([[110,124],[102,120],[52,170],[56,178]],'leather');gem(80,149,8,'red')}
if(F==9)strap('green');
if(F==10){mantle('orange');gem(80,131,8,'green')}
if(F==13)strap('leather');
if(F==15){mantle('gold');gem(80,131,9,'pink')}