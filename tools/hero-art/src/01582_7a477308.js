k.rect(0,0,159,303,null,{filled:true});
const el=(cx,cy,rx,ry,r,c)=>{const o=[],C=Math.cos(r),S=Math.sin(r),R=Math.max(rx,ry)+1|0;for(let y=cy-R|0;y<=cy+R;y++)for(let x=cx-R|0;x<=cx+R;x++){const a=x+.5-cx,b=y+.5-cy,u=a*C+b*S,v=b*C-a*S;if(u*u/rx/rx+v*v/ry/ry<=1)o.push([x,y])}if(o.length)k.points(o,c)};
const thick=(pts,c,n)=>{for(let i=0;i<n;i++)k.curve(pts.map(([x,y])=>[x,y+i]),c)};
const S2=fn=>{for(const s of[-1,1])fn(s,80+s*17)};
const P=v=>{const q=[];v.forEach((b,i)=>{const n=v.length,a=v[(i+n-1)%n],c=v[(i+1)%n],d=v[(i+2)%n];for(let t=0;t<1;t+=.25){const h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);q.push([h(0),h(1)])}});return(x,y)=>{let r=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],c=q[j];if((a[1]>y)!=(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])r=!r}return r}};
// hairy shape: shaded by distance to edge, with an outline
const furry=(m,x0,y0,x1,y1,o=2)=>{const g={};for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const X=x+.5,Y=y+.5;let c;if(m(X,Y)){const e=(m(X-3,Y-3)?0:1)+(m(X-6,Y-6)?0:1),d=(m(X+3,Y+4)?0:1)+(m(X+6,Y+7)?0:1);let n=3+(e?1:0)+(e>1?1:0)-d;if((x*3+y*2+(y>>2))%13==0&&n>1)n--;c='hair.'+Math.max(0,Math.min(6,n))}else{for(let j=-o;j<=o&&!c;j++)for(let i=-o;i<=o;i++)if(i*i+j*j<=o*o&&m(X+i,Y+j)){c='ink';break}}if(c)(g[c]??=[]).push([x,y])}for(const c in g)k.points(g[c],c)};
const lids=(s,x)=>thick([[x+s*10,85],[x+s*3,79],[x-s*7,80],[x-s*10,84]],'ink',2);
const round=()=>S2((s,x)=>{el(x,89,9.5,11,0,'ink');el(x,90,8,9.5,0,'white');el(x-s*1.5,91,6.2,7.8,0,'blue.1');el(x-s*1.5,93,5,5.4,0,'blue.3');el(x-s*1.5,95.5,3.6,2.6,0,'blue.5');el(x-s*1.5,90.5,3,4,0,'ink');el(x-3.6,87,2.8,3.2,0,'white');el(x+2,95,1.4,1.4,0,'white');lids(s,x)});
const smile=()=>{thick([[68,107],[74,111],[80,112],[87,111],[93,106]],'red.0',3);thick([[76,115],[80,116],[85,115]],'skin.2',1)};
const mous=P([[80,103],[88,101],[98,105],[107,103],[101,111],[90,111],[80,107],[70,111],[59,111],[53,103],[62,105],[72,101]]);
[// eyes 0-4
round,
()=>{round();S2((s,x)=>{thick([[x+s*7,81],[x+s*11,78],[x+s*14,74]],'ink',2);thick([[x+s*9,84],[x+s*13,82],[x+s*17,79]],'ink',2);thick([[x+s*3,79],[x+s*6,76],[x+s*8,72]],'ink',2)})},
()=>S2((s,x)=>{el(x,89,11,7.6,-s*.22,'ink');el(x,90,9.4,6,-s*.22,'white');el(x-s,90,5.6,6,0,'blue.1');el(x-s,91.5,4.6,4.2,0,'blue.3');el(x-s,93,3,2,0,'blue.5');el(x-s,89.5,2.7,3.2,0,'ink');el(x-3.4,87,2.2,2.2,0,'white');thick([[x-s*11,90],[x-s*3,82],[x+s*7,82],[x+s*13,83]],'ink',3)}),
()=>S2((s,x)=>{thick([[x-9,87],[x-4,92],[x+4,92],[x+9,87]],'ink',3);thick([[x+s*8,89],[x+s*12,91]],'ink',2);thick([[x+s*5,93],[x+s*7,96]],'ink',2)}),
()=>{for(const s of[-1,1]){const x=80+s*18;el(x,88,12.5,16.5,s*.42,'ink');el(x,89,10.8,14.6,s*.42,'blue.0');el(x-s,93,8,9,s*.42,'blue.1');el(x-s*2,97,5.4,5,s*.42,'blue.3');el(x-s*3,99,3,2.4,s*.42,'blue.5');el(x-4,81,4,5,.5,'white');el(x+4,96,1.8,1.8,0,'white')}},
// brows 5-9
()=>S2((s,x)=>{thick([[x-s*7,73],[x+s,69],[x+s*9,72]],'hair.1',4);thick([[x-s*6,73],[x+s,70],[x+s*8,72]],'hair.3',1)}),
()=>S2((s,x)=>{thick([[x-s*8,72],[x+s*10,72]],'hair.1',4);thick([[x-s*7,73],[x+s*9,73]],'hair.3',1)}),
()=>S2((s,x)=>{thick([[x-s*9,76],[x+s*2,72],[x+s*11,67]],'hair.1',5);thick([[x-s*8,77],[x+s*2,73],[x+s*10,68]],'hair.3',1)}),
()=>S2((s,x)=>{thick([[x-s*8,71],[x+s,64],[x+s*10,69]],'hair.1',4);thick([[x-s*7,71],[x+s,65],[x+s*9,69]],'hair.3',1)}),
()=>S2((s,x)=>{thick([[x-s*10,73],[x+s,68],[x+s*12,72]],'hair.1',7);thick([[x-s*9,74],[x+s,70],[x+s*11,73]],'hair.3',2);for(let i=-8;i<11;i+=4)k.line(x+s*i,77,x+s*(i+2),72,'hair.0')}),
// noses 10-14
()=>{thick([[76,100],[80,102],[84,100]],'skin.1',2);k.line(78,97,79,98,'skin.6')},
()=>{el(80,99,5.5,4.5,0,'skin.2');el(79.5,98,4.8,3.8,0,'skin.5');el(78,96.5,1.8,1.4,0,'skin.6')},
()=>{thick([[71,100],[73,103],[77,102],[80,104],[83,102],[87,103],[89,100]],'skin.1',2);k.line(76,97,78,96,'skin.6');k.line(77,97,79,96,'skin.6')},
()=>{thick([[82,90],[84,97],[86,101]],'skin.2',1);k.line(83,90,87,101,'skin.2');thick([[75,101],[80,104],[86,101]],'skin.1',2);k.line(79,92,79,98,'skin.6')},
()=>{k.rect(77,101,78,103,'skin.0',{filled:true});k.rect(82,101,83,103,'skin.0',{filled:true})},
// mouths 15-20
smile,
()=>{const m=P([[66,106],[80,108],[94,106],[91,114],[80,118],[69,114]]);const g={ink:[],red:[]};for(let y=102;y<121;y++)for(let x=62;x<99;x++){const X=x+.5,Y=y+.5;if(m(X,Y))g.red.push([x,y]);else if(m(X-1,Y)||m(X+1,Y)||m(X,Y-1)||m(X,Y+1))g.ink.push([x,y])}k.points(g.red,'red.0');k.points(g.ink,'ink');k.points(g.red.filter(([x,y])=>y<110),'white');k.points(g.red.filter(([x,y])=>y>113&&x>73&&x<87),'red.4')},
()=>thick([[70,108],[76,111],[82,111],[90,107]],'skin.0',3),
()=>{thick([[72,110],[80,111],[88,109],[94,104]],'red.0',3);thick([[95,101],[97,104],[96,107]],'skin.1',1)},
()=>{smile();for(const x of[71,87])k.polygon([[x,110],[x+4,111],[x+2,117]],'white',{filled:true})},
()=>{thick([[66,110],[74,107],[80,106],[86,107],[94,110]],'red.0',3);for(const x of[67,88]){k.polygon([[x-1,112],[x+1,99],[x+3,99],[x+6,112]],'ink',{filled:true});k.polygon([[x+1,111],[x+2,102],[x+4,111]],'linen.6',{filled:true});k.line(x+4,106,x+4,111,'linen.3')}},
// beards 21-24
()=>{const jaw=P([[46,97],[56,106],[68,104],[80,105],[92,104],[104,106],[114,97],[105,112],[90,120],[70,120],[55,112]]);const o=[];for(let y=95;y<121;y++)for(let x=44;x<117;x++)if((x+y*2)%4==0&&y%2==0&&jaw(x+.5,y+.5))o.push([x,y]);k.points(o,'hair.1')},
()=>furry(mous,48,97,112,116,1),
()=>{const m=P([[72,115],[88,115],[90,122],[85,130],[80,134],[75,130],[70,122]]);furry(m,64,110,96,138)},
()=>{const m=P([[41,84],[47,97],[60,102],[72,101],[80,103],[88,101],[100,102],[113,97],[119,84],[119,104],[110,122],[96,132],[80,137],[64,132],[50,122],[41,104]]);furry((x,y)=>m(x,y)&&((x-80)/16)**2+((y-111)/6.5)**2>1,36,80,124,141);},
// marks 25-28
()=>{for(const s of[-1,1])for(const[a,b]of[[17,103],[22,100],[27,104],[21,107],[13,101]])k.rect(80+s*a,b,81+s*a,b+1,'skin.2',{filled:true})},
()=>{thick([[106,74],[103,88],[99,104]],'skin.2',1);for(let i=-1;i<3;i++)k.curve([[106+i,74],[103+i,88],[99+i,104]],i==-1||i==2?'skin.2':'skin.6');for(const[x,y]of[[104,80],[102,90],[100,98]])k.line(x-3,y-1,x+5,y+1,'skin.2')},
()=>{for(const s of[-1,1]){thick([[80+s*18,101],[80+s*27,99],[80+s*34,95]],'red.2',3);thick([[80+s*17,107],[80+s*25,106],[80+s*31,102]],'red.2',3)}k.rect(77,54,82,66,'red.2',{filled:true})},
()=>{for(const[a,b,r]of[[56,66,3.5],[64,59,2.2],[103,63,3],[97,57,2],[54,99,2.4]])k.disc(a,b,r,'skin.2')},
()=>S2((s,x)=>el(x+s*9,104,5.5,3.2,0,'red.5'))][f.frame]();