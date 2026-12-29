k.rect(0,0,255,303,null,{filled:true});const G=48,F=f.frame;
const poly=(v,r,sh)=>{const q=v.map(([x,y])=>[x+G,y]);const c=[q.reduce((a,p)=>a+p[0],0)/q.length,q.reduce((a,p)=>a+p[1],0)/q.length];k.polygon(q.map(([x,y])=>[x+Math.sign(x-c[0])*2,y+Math.sign(y-c[1])*2]),'ink',{filled:true});k.polygon(q,r+'.3',{filled:true});k.line(q[0][0],q[0][1],q[1][0],q[1][1],r+'.5');k.line(q[0][0],q[0][1]+1,q[1][0],q[1][1]+1,r+'.4');k.line(q[2][0],q[2][1],q[3][0],q[3][1],r+'.1')};
const gem=(x,y,r,c)=>{x+=G;k.disc(x,y,r+2,'ink');k.disc(x,y,r,'gold.3');k.disc(x-1,y-1,r-1,'gold.5');k.disc(x,y,r-3,c+'.3');k.disc(x-1,y-1,Math.max(1,r-5),c+'.5');k.px(x-2,y-2,'white')};
const strap=(r)=>{for(const m of[0,1]){const t=([x,y])=>m?[160-x,y]:[x,y];poly([[55,120],[62,119],[61,176],[53,176]].map(t),r);const b=m?103:57;k.rect(b+G-5,146,b+G+5,154,'ink',{filled:true});k.rect(b+G-3,148,b+G+3,152,'gold.4',{filled:true});k.rect(b+G-1,149,b+G+1,151,r+'.1',{filled:true})}};
const mantle=(r)=>{for(const m of[0,1]){const t=([x,y])=>m?[160-x,y]:[x,y];poly([[36,124],[62,115],[76,128],[44,138]].map(t),r)}};
if(F==0)strap('leather');
if(F==1){mantle('red');for(let i=0;i<9;i++)k.rect(64+i*4+G-1,130+Math.round(4*Math.sin(i/8*3.14)),64+i*4+G+1,132+Math.round(4*Math.sin(i/8*3.14)),i%2?'gold.3':'gold.5',{filled:true});gem(62,129,7,'red');gem(98,129,7,'red')}
if(F==2){mantle('steel');k.replace&&0;gem(80,131,8,'violet')}
if(F==5){mantle('blue');gem(80,131,7,'violet')}
if(F==6){mantle('gold');gem(80,131,9,'blue')}
if(F==7){poly([[50,124],[58,120],[108,170],[104,178]],'leather');k.rect(78+G,146,86+G,155,'ink',{filled:true});k.rect(80+G,148,84+G,153,'gold.4',{filled:true})}