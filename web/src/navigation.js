import {COLS,ROWS,SPECIES,bounds,terrain,zoneAt,road} from './data.js';
const key=(x,y)=>x+','+y;
const cache=new WeakMap();
export function isWater(s,x,y){const env=terrain(s,zoneAt(s,x,y));return env==='water'||env==='coast'&&x%7>=5;}
// These surfaces belong to buildings and paths, never to a moving character.
export function decks(s){
 const old=cache.get(s);if(old&&old.buildings===s.buildings&&old.buildCount===s.buildings.length&&old.owned===s.owned&&old.plotCount===s.owned.length&&old.terrains===s.terrains)return old.tiles;
 const tiles=new Set();
 for(const plot of s.owned){const box=bounds(s,plot);
  for(let y=box.y;y<box.y+box.h;y++)for(let x=box.x;x<box.x+box.w;x++)if(isWater(s,x,y)&&road(s,x,y))tiles.add(key(x,y));
  for(const b of s.buildings.filter(b=>zoneAt(s,b.x,b.y)===plot&&isWater(s,b.x,b.y)&&!['path','pond'].includes(b.type))){
   const candidates=[];for(let y=box.y;y<box.y+box.h;y++)for(let x=box.x;x<box.x+box.w;x++)if(road(s,x,y))candidates.push({x,y});
   const to=candidates.sort((a,c)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)-Math.abs(c.x-b.x)-Math.abs(c.y-b.y))[0];
   let x=b.x,y=b.y;tiles.add(key(x,y));if(to){while(x!==to.x){x+=Math.sign(to.x-x);if(isWater(s,x,y))tiles.add(key(x,y));}while(y!==to.y){y+=Math.sign(to.y-y);if(isWater(s,x,y))tiles.add(key(x,y));}}
  }
 }
 cache.set(s,{buildings:s.buildings,buildCount:s.buildings.length,owned:s.owned,plotCount:s.owned.length,terrains:s.terrains,tiles});return tiles;
}
export function isDeck(s,x,y){return decks(s).has(key(x,y));}
export function humanCanEnter(s,x,y,swimming=false){return x>=0&&x<COLS&&y>=0&&y<ROWS&&s.owned.includes(zoneAt(s,x,y))&&(swimming||!isWater(s,x,y)||isDeck(s,x,y));}
export function pokemonCanEnter(s,id,x,y){
 if(x<0||x>=COLS||y<0||y>=ROWS||!s.owned.includes(zoneAt(s,x,y)))return false;
 if(s.buildings.some(b=>b.x===x&&b.y===y&&!['path','pond'].includes(b.type)))return false;
 if(!isWater(s,x,y))return true;
 const type=SPECIES[id].type;
 if(type.includes('비행')||Number(id)===151)return true;
 return type.includes('물')?!isDeck(s,x,y):isDeck(s,x,y);
}
export function settleResidents(s){
 for(const p of s.pokemon){
  if(zoneAt(s,p.x,p.y)===p.biome&&pokemonCanEnter(s,p.species,p.x,p.y))continue;
  const b=bounds(s,p.biome),spots=[];for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)if(pokemonCanEnter(s,p.species,x,y))spots.push({x,y,score:Math.abs(p.x-x)+Math.abs(p.y-y)+s.pokemon.filter(a=>a.id!==p.id&&a.x===x&&a.y===y).length*2});
  const to=spots.sort((a,b)=>a.score-b.score)[0];if(to){p.x=to.x;p.y=to.y;}
 }
}
