import {COLS,ROWS,TILE,BIOMES,SPECIES,zoneAt,bounds,road,terrain,plotName} from './data.js';
import {canExpand} from './simulation.js';
const noise=(x,y)=>(Math.imul(x+43,127)+Math.imul(y+31,199))>>>0;
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function tree(c,x,y,variant=0){
  rect(c,'#547b45',x+4,y+24,25,5);rect(c,'#805c3c',x+14,y+16,5,13);
  rect(c,'#315f42',x+4,y+9,26,14);rect(c,'#315f42',x+9,y+3,16,23);
  rect(c,variant?'#569950':'#71a557',x+7,y+7,20,12);rect(c,'#8cbd66',x+11,y+4,11,7);rect(c,'#427b48',x+7,y+18,18,5);
}
function rock(c,x,y){rect(c,'#747e70',x+4,y+18,24,9);rect(c,'#969d86',x+6,y+12,20,12);rect(c,'#c0bba0',x+10,y+8,13,10);rect(c,'#d5ccb1',x+10,y+8,9,3);}
function pond(c,x,y){rect(c,'#779c65',x+1,y+4,30,25);rect(c,'#4b9fa3',x+4,y+6,25,19);rect(c,'#76c3c2',x+7,y+8,18,3);rect(c,'#a9e1cf',x+16,y+19,9,2);}
function building(c,b){
  const x=b.x*TILE,y=b.y*TILE;
  if(b.type==='tree'){tree(c,x,y,1);return;}if(b.type==='pond'){pond(c,x,y);return;}
  if(b.type==='feeder'){rect(c,'#614f39',x+7,y+14,20,12);rect(c,'#c39b58',x+5,y+10,24,6);rect(c,'#e3c280',x+8,y+10,18,2);rect(c,'#f3c85e',x+12,y+17,10,3);return;}
  if(b.type==='path')return;
  rect(c,'#49653e',x+2,y+27,30,4);rect(c,'#dfdebc',x+4,y+8,25,21);rect(c,'#f6efd4',x+4,y+11,25,6);
  const roof={bill:'#816ac0',police:'#4f79ae',center:'#c45d62'}[b.type];rect(c,roof,x+1,y+5,31,8);rect(c,roof,x+6,y+1,21,9);
  rect(c,'#506951',x+14,y+20,7,9);rect(c,'#6a9caa',x+7,y+17,5,5);rect(c,'#6a9caa',x+23,y+17,4,5);
  rect(c,'#fff9df',x+13,y+5,8,8);c.fillStyle=roof;c.font='bold 9px sans-serif';c.textAlign='center';c.fillText({bill:'B',police:'★',center:'+'}[b.type],x+17,y+12);
}
function guest(c,g,time){
  const x=g.x*TILE+10,y=g.y*TILE+7,bob=Math.sin(time/160+g.id)>0?1:0;
  rect(c,'#40563a55',x-2,y+19,15,4);rect(c,'#3e5351',x+1,y+14+bob,4,8);rect(c,'#3e5351',x+7,y+14-bob,4,8);
  rect(c,['#e5a451','#758bbd','#cf7180','#f0d06d','#87bba4'][g.color],x,y+7,12,10);rect(c,'#f2c59d',x+1,y,10,9);rect(c,'#705844',x,y,12,3);rect(c,'#344e4c',x+8,y+4,2,2);
  if(g.phase==='view'){c.fillStyle='#fff6d5';c.font='14px sans-serif';c.textAlign='center';c.fillText('♪',x+6,y-5);}
}
export function draw(c,s,images,ui,time){
  c.imageSmoothingEnabled=false;c.clearRect(0,0,COLS*TILE,ROWS*TILE);
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    const plot=zoneAt(s,x,y),biome=terrain(s,plot),b=BIOMES[biome],n=noise(x,y),px=x*TILE,py=y*TILE;
    rect(c,b.color,px,py,TILE,TILE);
    if(biome==='coast'&&x%7>=5&&!road(s,x,y)){rect(c,'#73b9c0',px,py,32,32);rect(c,'#a4d6cd',px+3,py+((n%4)*6+Math.floor(time/800)%3),18,2);}
    else if(biome==='swamp'&&n%7<2&&!road(s,x,y)){rect(c,'#6e9990',px+3,py+6,27,20);rect(c,'#a6bdb1',px+9,py+10,15,2);}
    else{rect(c,biome==='mountain'?'#a3a88d':'#7ca25d',px+4+n%17,py+6+n%13,2,3);rect(c,biome==='coast'?'#ceb97c':'#9cc27a',px+6+(n>>2)%19,py+4+(n>>1)%21,3,2);}
    if(road(s,x,y)){rect(c,'#c8b790',px,py,32,32);rect(c,'#b5a47f',px,py,32,2);if(n%3===0)rect(c,'#dbc9a4',px+9,py+15,9,3);}
    if(!road(s,x,y)&&!s.buildings.some(b=>b.x===x&&b.y===y)){
      if(biome==='forest'&&n%7===0)tree(c,px,py,n%2);
      if(biome==='swamp'&&n%13===0)tree(c,px,py,1);
      if(biome==='mountain'&&n%7<2)rock(c,px,py);
      if(biome==='coast'&&x%7<5&&n%29===0)tree(c,px,py,1);
    }
  }
  // A small entrance marker on the initial road.
  rect(c,'#765f42',88,112,5,27);rect(c,'#765f42',128,112,5,27);rect(c,'#f4df94',85,109,51,12);
  c.font='bold 8px sans-serif';c.fillStyle='#4a6345';c.textAlign='center';c.fillText('SAFARI',111,118);
  const actors=[...s.buildings.map(b=>({...b,kind:'building'})),...s.pokemon.map(p=>({...p,kind:'pokemon'})),...s.guests.map(g=>({...g,kind:'guest'}))].sort((a,b)=>a.y-b.y);
  for(const a of actors){
    if(a.kind==='building')building(c,a);
    if(a.kind==='guest')guest(c,a,time);
    if(a.kind==='pokemon'){
      const x=a.x*TILE,y=a.y*TILE,bob=a.injured?0:Math.round(Math.sin(time/450+a.id));
      rect(c,'#354c342e',x+7,y+26,20,4);const im=images[a.species];if(im?.complete&&im.naturalWidth)c.drawImage(im,x,y+bob,32,32);
      if(a.injured){rect(c,'#fff8ec',x+22,y-3,13,13);rect(c,'#c85b5d',x+27,y-1,3,9);rect(c,'#c85b5d',x+24,y+2,9,3);}
    }
  }
  if(s.wild){const b=bounds(s,s.wild.biome),im=images[s.wild.species];rect(c,'#fff2b8',b.x*32+20,b.y*32+55,42,42);if(im?.complete&&im.naturalWidth)c.drawImage(im,b.x*32+25,b.y*32+59,32,32);}
  if(s.rocket){rect(c,'#4e465e',132,150,21,25);rect(c,'#eee9e0',133,152,19,8);c.font='bold 15px monospace';c.fillStyle='#e36076';c.textAlign='center';c.fillText('R',143,174);}
  for(const biome of s.layout){
    const b=bounds(s,biome),x=b.x*32,y=b.y*32,owned=s.owned.includes(biome);
    if(!owned){const available=canExpand(s,biome);rect(c,available?'#35534acf':'#273e39ed',x,y,b.w*32,b.h*32);c.textAlign='center';c.font='bold 17px "Malgun Gothic", sans-serif';c.fillStyle=available?'#fff0ae':'#a8ba9a';c.fillText(`${s.layout.indexOf(biome)+1}번 부지`,x+b.w*16,y+b.h*16-9);c.font='12px "Malgun Gothic", sans-serif';c.fillStyle=available?'#e2e8ce':'#839780';c.fillText(available?'클릭 후 환경 선택':'인접 부지를 먼저 열어주세요',x+b.w*16,y+b.h*16+17);}
    else{rect(c,'#f6f6deeb',x+7,y+8,93,23);c.textAlign='center';c.font='bold 12px "Malgun Gothic", sans-serif';c.fillStyle='#416044';c.fillText(plotName(s,biome),x+53,y+24);}
    c.strokeStyle='#d8dfb23b';c.lineWidth=1;c.strokeRect(x+.5,y+.5,b.w*32-1,b.h*32-1);
    if(ui.biome===biome){c.strokeStyle='#fff0ad';c.lineWidth=3;c.setLineDash([8,5]);c.strokeRect(x+2,y+2,b.w*32-4,b.h*32-4);c.setLineDash([]);}
  }
  for(const [i,e] of s.effects.entries()){
    const x=e.x*32+16,y=e.y*32-8-(s.time-e.start)*6-(i%3)*14;c.globalAlpha=Math.min(1,(e.end-s.time)/2);
    rect(c,'#fff7d5ed',x-45,y-17,110,25);rect(c,'#d4a643',x-41,y-10,9,9);rect(c,'#f5d46f',x-39,y-10,4,5);
    c.font='bold 12px "Malgun Gothic",sans-serif';c.textAlign='left';c.fillStyle='#7e5c20';c.fillText(`${e.label} +${e.amount}`,x-28,y);c.globalAlpha=1;
  }
  if(ui.tool){
    let target=ui.hover;if(!target){const box=bounds(s,s.owned[0]);for(let y=box.y+1;y<box.y+5&&!target;y++)for(let x=box.x+1;x<box.x+6;x++)if(!road(s,x,y)&&!s.buildings.some(b=>b.x===x&&b.y===y)){target={x,y};break;}}
    if(!target)target={x:1,y:1};const {x,y}=target;rect(c,'#fff0ad99',x*32,y*32,32,32);c.strokeStyle='#fff0ad';c.lineWidth=3;c.strokeRect(x*32+1,y*32+1,30,30);
    if(!ui.hover){c.font='bold 12px "Malgun Gothic", sans-serif';c.textAlign='left';c.fillStyle='#fffbe6';rect(c,'#31533ee8',x*32-5,y*32+38,114,25);c.fillStyle='#fffbe6';c.fillText('여기에 놓아보세요',x*32,y*32+55);}
  }
}
