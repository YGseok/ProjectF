import {COLS,ROWS,TILE,BIOMES,zoneAt,bounds,road,terrain} from './data.js';
import {canExpand} from './simulation.js';
import {drawNpc,actorPose,prunePoses} from './npc.js';
import {decks,isWater,isDeck} from './navigation.js';
import {drawSwimmer} from './swimming.js';
const noise=(x,y)=>(Math.imul(x+43,127)+Math.imul(y+31,199))>>>0;
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function tree(c,x,y,variant=0){
  rect(c,'#547b45',x+4,y+24,25,5);rect(c,'#805c3c',x+14,y+16,5,13);
  rect(c,'#315f42',x+4,y+9,26,14);rect(c,'#315f42',x+9,y+3,16,23);
  rect(c,variant?'#569950':'#71a557',x+7,y+7,20,12);rect(c,'#8cbd66',x+11,y+4,11,7);rect(c,'#427b48',x+7,y+18,18,5);
}
function rock(c,x,y){rect(c,'#747e70',x+4,y+18,24,9);rect(c,'#969d86',x+6,y+12,20,12);rect(c,'#c0bba0',x+10,y+8,13,10);rect(c,'#d5ccb1',x+10,y+8,9,3);}
function pond(c,x,y){rect(c,'#779c65',x+1,y+4,30,25);rect(c,'#4b9fa3',x+4,y+6,25,19);rect(c,'#76c3c2',x+7,y+8,18,3);rect(c,'#a9e1cf',x+16,y+19,9,2);}
function deck(c,x,y){rect(c,'#5c5842',x,y+2,32,30);rect(c,'#bb9462',x,y,32,28);for(let n=0;n<5;n++)rect(c,n%2?'#9f774f':'#d1ab76',x+1,y+2+n*5,30,2);rect(c,'#72563b',x,y,2,28);rect(c,'#72563b',x+30,y,2,28);}
function floatingPokemon(c,im,x,y,size=26){if(!im?.complete||!im.naturalWidth)return;c.save();c.beginPath();c.rect(x,y,size,size-6);c.clip();c.drawImage(im,x,y,size,size);c.restore();rect(c,'#abdce0',x+2,y+size-5,8,1);rect(c,'#abdce0',x+size-10,y+size-5,8,1);}
function building(c,b,s){
  const x=b.x*TILE,y=b.y*TILE;
  if(b.type==='tree'){tree(c,x,y,1);return;}if(b.type==='pond'){if(isWater(s,b.x,b.y)){rect(c,'#236b7c',x+3,y+5,26,22);rect(c,'#6aa9a3',x+7,y+8,18,16);rect(c,'#d5c887',x+2,y+4,4,4);rect(c,'#d5c887',x+26,y+24,4,4);}else pond(c,x,y);return;}
  if(b.type==='feeder'){rect(c,'#614f39',x+7,y+14,20,12);rect(c,'#c39b58',x+5,y+10,24,6);rect(c,'#e3c280',x+8,y+10,18,2);if(s.food>0){rect(c,'#c67758',x+10,y+17,5,3);rect(c,'#e3bb5c',x+17,y+17,5,3);}return;}
  if(b.type==='path')return;
  rect(c,'#49653e',x+2,y+27,30,4);rect(c,'#dfdebc',x+4,y+8,25,21);rect(c,'#f6efd4',x+4,y+11,25,6);
  const roof={bill:'#816ac0',police:'#4f79ae',center:'#c45d62'}[b.type];rect(c,roof,x+1,y+5,31,8);rect(c,roof,x+6,y+1,21,9);
  rect(c,'#506951',x+14,y+20,7,9);rect(c,'#6a9caa',x+7,y+17,5,5);rect(c,'#6a9caa',x+23,y+17,4,5);
  rect(c,'#fff9df',x+13,y+5,8,8);
  if(b.type==='center'){rect(c,roof,x+16,y+6,2,6);rect(c,roof,x+14,y+8,6,2);}
  if(b.type==='bill'){rect(c,roof,x+15,y+6,4,6);rect(c,'#fff9df',x+15,y+6,1,1);rect(c,'#fff9df',x+18,y+6,1,1);}
  if(b.type==='police'){rect(c,roof,x+15,y+6,4,5);rect(c,roof,x+16,y+11,2,1);}
  for(let i=0;i<(b.level||1);i++)rect(c,'#f4d579',x+8+i*6,y+27,3,2);
}
function guest(c,g,pose,npcs,s,time){
  const x=pose.x*TILE+8,y=pose.y*TILE-2;
  const target=g.phase==='view'&&s.pokemon.find(p=>p.id===g.watchId&&p.biome===g.plot&&!p.injured&&!p.transport);
  if(target){const dx=target.x-g.x,dy=target.y-g.y;pose={...pose,direction:Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down',walking:false};}
  rect(c,'#40563a35',x+1,y+27,15,3);drawNpc(c,npcs,['boy','lass','camper','woman','youngster'][g.color%5],x,y,pose);
  if(target&&g.viewDuration>=8&&g.wait>=2&&g.wait<=5){const cx=x+(pose.direction==='left'?-2:10),cy=y+18;rect(c,'#303b45',cx,cy,7,5);rect(c,'#8cbbbd',cx+2,cy+1,3,3);rect(c,'#d1d4bc',cx+5,cy,2,1);if(g.wait===3&&time%1000<120)rect(c,'#fff8e0',cx+5,cy-2,2,2);}
  if(g.offense){rect(c,'#b4464e',x+5,y+1,7,7);rect(c,'#fff5db',x+8,y+2,1,3);rect(c,'#fff5db',x+8,y+6,1,1);}
}
function staff(c,a,s,images,pose){
 const x=pose.x*TILE+8,y=pose.y*TILE-2,nurse=a.kind==='nurse';
 const px=Math.round(pose.x),py=Math.round(pose.y),afloat=isWater(s,px,py)&&!isDeck(s,px,py);
 if(afloat)drawSwimmer(c,images.npcs,nurse?'nurse':'officer',x,y,pose);
 else{rect(c,'#30463535',x,y+28,17,3);drawNpc(c,images.npcs,nurse?'nurse':'officer',x,y,pose);}
 if(nurse){const im=images[113];if(afloat)floatingPokemon(c,im,x-21,y+10);else if(im?.complete&&im.naturalWidth)c.drawImage(im,x-21,y+7,26,26);}
 if(a.carryId!==null){
  const patient=s.pokemon.find(p=>p.id===a.carryId),im=patient&&images[patient.species];
  if(afloat){c.strokeStyle='#f4e9d4';c.lineWidth=1;c.beginPath();c.moveTo(x+15,y+29);c.lineTo(x+24,y+29);c.stroke();c.strokeStyle='#f5e9d9';c.lineWidth=3;c.beginPath();c.ellipse(x+33,y+30,11,5,0,0,Math.PI*2);c.stroke();rect(c,'#d86b65',x+23,y+29,4,3);rect(c,'#d86b65',x+40,y+29,4,3);floatingPokemon(c,im,x+21,y+9,24);}
  else{rect(c,'#695b54',x+17,y+18,29,5);rect(c,'#f3e9df',x+15,y+10,33,10);rect(c,'#b65566',x+29,y+11,4,8);rect(c,'#313f3a',x+19,y+23,4,4);rect(c,'#313f3a',x+40,y+23,4,4);if(im?.complete&&im.naturalWidth)c.drawImage(im,x+18,y-6,26,26);}
 }
}
export function draw(c,s,images,ui,time){
  c.imageSmoothingEnabled=false;c.clearRect(0,0,COLS*TILE,ROWS*TILE);
  const surfaces=decks(s);
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    const plot=zoneAt(s,x,y),biome=terrain(s,plot),b=BIOMES[biome],n=noise(x,y),px=x*TILE,py=y*TILE;
    rect(c,b.color,px,py,TILE,TILE);
    if(biome==='water'){rect(c,'#388fa5',px,py,32,32);rect(c,'#81c6d0',px+3,py+((n%4)*6+Math.floor(time/800)%3),18,2);}
    else if(biome==='coast'&&x%7>=5&&!road(s,x,y)){rect(c,'#73b9c0',px,py,32,32);rect(c,'#a4d6cd',px+3,py+((n%4)*6+Math.floor(time/800)%3),18,2);}
    else if(biome==='swamp'&&n%7<2&&!road(s,x,y)){rect(c,'#6e9990',px+3,py+6,27,20);rect(c,'#a6bdb1',px+9,py+10,15,2);}
    else{rect(c,biome==='mountain'?'#a3a88d':'#7ca25d',px+4+n%17,py+6+n%13,2,3);rect(c,biome==='coast'?'#ceb97c':'#9cc27a',px+6+(n>>2)%19,py+4+(n>>1)%21,3,2);}
    if(surfaces.has(x+','+y))deck(c,px,py);
    else if(road(s,x,y)){rect(c,'#c8b790',px,py,32,32);rect(c,'#b5a47f',px,py,32,2);if(n%3===0)rect(c,'#dbc9a4',px+9,py+15,9,3);}
    if(!road(s,x,y)&&!s.buildings.some(b=>b.x===x&&b.y===y)){
      if(biome==='forest'&&n%7===0)tree(c,px,py,n%2);
      if(biome==='swamp'&&n%13===0)tree(c,px,py,1);
      if(biome==='mountain'&&n%7<2)rock(c,px,py);
      if(biome==='coast'&&x%7<5&&n%29===0)tree(c,px,py,1);
    }
  }
  // A small entrance marker on the initial road.
  rect(c,'#765f42',88,112,5,27);rect(c,'#765f42',128,112,5,27);rect(c,'#f4df94',85,109,51,12);
  rect(c,'#4a6345',107,112,8,6);rect(c,'#f4df94',107,112,2,2);rect(c,'#f4df94',113,116,2,2);
  const actors=[...s.buildings.map(b=>({...b,kind:'building'})),...s.pokemon.filter(p=>!p.transport).map(p=>({...p,kind:'pokemon'})),...s.guests.map(g=>({...g,kind:'guest'})),...s.staff.map(a=>({...a,role:a.kind,kind:'staff'}))].sort((a,b)=>a.y-b.y);
  const actorKeys=new Set();for(const a of actors){
    if(a.kind==='building')building(c,a,s);
    if(a.kind==='guest'||a.kind==='staff'){const key=a.kind+':'+(a.role||a.id);actorKeys.add(key);let pose=actorPose(s,key,a,time,ui);if(ui.paused)pose={...pose,time:s.time*1000,walking:false};if(a.kind==='guest')guest(c,a,pose,images.npcs,s,ui.paused?s.time*1000:time);else staff(c,{...a,kind:a.role},s,images,pose);}
    if(a.kind==='pokemon'){
      const x=a.x*TILE,y=a.y*TILE,water=isWater(s,a.x,a.y)&&!isDeck(s,a.x,a.y),clock=ui.paused?s.time*1000:time,bob=a.injured?0:Math.round(Math.sin(clock/450+a.id));
      if(water){rect(c,'#9ed5d280',x+5,y+25,23,2);rect(c,'#6bb7c0',x+9,y+29,15,1);}else rect(c,'#354c342e',x+7,y+26,20,4);const im=images[a.species];if(im?.complete&&im.naturalWidth)c.drawImage(im,x,y+bob,32,32);
      if(a.injured){rect(c,'#fff8ec',x+24,y+2,9,9);rect(c,'#c85b5d',x+28,y+3,1,7);rect(c,'#c85b5d',x+25,y+6,7,1);}
    }
  }
  if(s.wild){const b=bounds(s,s.wild.biome),im=images[s.wild.species];rect(c,'#fff2b8',b.x*32+20,b.y*32+55,42,42);if(im?.complete&&im.naturalWidth)c.drawImage(im,b.x*32+25,b.y*32+59,32,32);}
  if(s.rocket){const x=s.rocket.x*32+8,y=s.rocket.y*32-2;if(isWater(s,s.rocket.x,s.rocket.y)&&!isDeck(s,s.rocket.x,s.rocket.y))drawSwimmer(c,images.npcs,'rocket',x,y,{time:ui.paused?s.time*1000:time});else drawNpc(c,images.npcs,'rocket',x,y);}
  prunePoses(s,actorKeys);
  for(const biome of s.layout){
    const b=bounds(s,biome),x=b.x*32,y=b.y*32,owned=s.owned.includes(biome);
    if(!owned){const available=canExpand(s,biome),cx=x+b.w*16,cy=y+b.h*16;rect(c,available?'#27483dba':'#263d32e0',x,y,b.w*32,b.h*32);
     if(available){rect(c,'#f0dfa444',cx-12,cy-12,24,24);rect(c,'#f5e9b6',cx-6,cy-1,12,2);rect(c,'#f5e9b6',cx-1,cy-6,2,12);}
     else{rect(c,'#b6c5a97a',cx-4,cy-1,8,6);c.strokeStyle='#b6c5a97a';c.lineWidth=2;c.strokeRect(cx-3,cy-6,6,6);}
    }
    c.strokeStyle='#d8dfb23b';c.lineWidth=1;c.strokeRect(x+.5,y+.5,b.w*32-1,b.h*32-1);
    if(ui.biome===biome){c.strokeStyle='#f8e6a9';c.lineWidth=2;c.strokeRect(x+2,y+2,b.w*32-4,b.h*32-4);}
    else if(ui.hover&&zoneAt(s,ui.hover.x,ui.hover.y)===biome){c.strokeStyle='#f8efd280';c.lineWidth=1;c.strokeRect(x+2,y+2,b.w*32-4,b.h*32-4);}
  }
  const coinSpots=new Set();for(const e of s.effects.slice(-4).reverse()){
    const key=e.x+','+e.y;if(coinSpots.has(key))continue;coinSpots.add(key);
    const x=e.x*32+16,y=e.y*32-3-(s.time-e.start)*5;c.globalAlpha=Math.min(1,(e.end-s.time)/2);
    rect(c,'#8c6a35',x-4,y-5,7,9);rect(c,'#f3ce61',x-3,y-5,5,8);rect(c,'#ffe9a0',x-2,y-4,1,5);c.globalAlpha=1;
  }
  if(ui.tool){
    let target=ui.hover;if(!target){const box=bounds(s,s.owned[0]);for(let y=box.y+1;y<box.y+5&&!target;y++)for(let x=box.x+1;x<box.x+6;x++)if(!road(s,x,y)&&!s.buildings.some(b=>b.x===x&&b.y===y)){target={x,y};break;}}
    if(!target)target={x:1,y:1};const {x,y}=target;rect(c,'#fff0ad99',x*32,y*32,32,32);c.strokeStyle='#fff0ad';c.lineWidth=3;c.strokeRect(x*32+1,y*32+1,30,30);
  }
}
