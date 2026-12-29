const g=[];for(let y=180;y<304;y++){g[y]=[];for(let x=0;x<256;x++)g[y][x]=k.get(x,y)}
const d=8,c=166+48-d;
for(let y=180;y<304;y++)for(let x=100;x<256;x++){let v=x+d<256?g[y][x+d]:null;if(x+d>=254){const m=2*(c+d)-1-(x+d);v=y>234&&y<285?g[y][m]:null}k.px(x,y,v)}