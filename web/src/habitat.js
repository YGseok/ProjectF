import {SPECIES,EVOLUTIONS,bounds,terrain,zoneAt,road} from './data.js';
import {diet} from './ecosystem.js';
import {pokemonCanEnter} from './navigation.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function evolutionStage(id){const parent=Object.keys(EVOLUTIONS).find(key=>EVOLUTIONS[key].to===Number(id));return parent?1+evolutionStage(parent):0;}
// Internal visitor preference, never a rank, mission, or progress meter.
export function habitatAppeal(s,plot){
 const ps=s.pokemon.filter(p=>p.biome===plot&&!p.injured&&!p.transport);if(!ps.length)return 0;
 const groups=new Map();for(const p of ps)groups.set(p.species,(groups.get(p.species)||0)+1);
 const quality=ps.reduce((n,p)=>n+(.45*p.mood+.55*p.nourishment)/100*(SPECIES[p.species].likes.includes(terrain(s,plot))?1:.7),0)/ps.length;
 const herd=Math.sqrt(Math.max(...groups.values()))*16,variety=Math.min(5,groups.size)*10;
 const spectacle=Math.max(...ps.map(p=>SPECIES[p.species].rare?60:[0,30,48][Math.min(2,evolutionStage(p.species))]));
 const comfort=Math.min(12,s.buildings.filter(b=>zoneAt(s,b.x,b.y)===plot).reduce((n,b)=>n+({tree:3,pond:5,feeder:2}[b.type]||0),0));
 return clamp(Math.round((18+Math.max(herd,variety,spectacle)+comfort)*quality),0,100);
}
export function arrivalInterval(s){const pull=s.owned.reduce((n,plot)=>n+habitatAppeal(s,plot),0);return clamp(8-Math.floor(pull/35),2,8);}
export function parkSatisfaction(s){const active=s.owned.map(plot=>habitatAppeal(s,plot)).filter(n=>n>0);return active.length?Math.round(clamp(40+active.reduce((a,b)=>a+b,0)/active.length*.6,0,100)):35;}
export function visitDuration(s,plot){return 4+Math.round(habitatAppeal(s,plot)/12);}
export function viewingIncome(s,plot){return Math.round(habitatAppeal(s,plot)/3);}
function weighted(list,weight,rng){const total=list.reduce((n,a)=>n+weight(a),0);if(!total)return null;let roll=rng()*total;for(const a of list){roll-=weight(a);if(roll<0)return a;}return list.at(-1);}
export function chooseAttraction(s,rng,exclude=[]){
 const plots=s.owned.filter(plot=>!exclude.includes(plot)&&habitatAppeal(s,plot)>0);
 const plot=weighted(plots,p=>habitatAppeal(s,p)**1.4,rng);if(!plot)return null;
 return weighted(s.pokemon.filter(p=>p.biome===plot&&!p.injured&&!p.transport),p=>(p.nourishment+p.mood+1)*(1+evolutionStage(p.species)*.7+(SPECIES[p.species].rare?1.5:0)),rng);
}
export function viewingSpot(s,target,guestId){
 const box=bounds(s,target.biome),spots=[];
 for(let y=box.y;y<box.y+box.h;y++)for(let x=box.x;x<box.x+box.w;x++){
  if(!road(s,x,y)||s.buildings.some(b=>b.x===x&&b.y===y&&b.type!=='path'))continue;
  const occupied=s.guests.filter(g=>g.x===x&&g.y===y&&g.id!==guestId).length;
  spots.push({x,y,score:Math.abs(x-target.x)+Math.abs(y-target.y)+occupied*3+((x*17+y*7+guestId)%7)/10});
 }
 return spots.sort((a,b)=>a.score-b.score)[0]||{x:box.x+3,y:box.y+4};
}
export function moveResident(s,p,rng){
 const box=bounds(s,p.biome),key=diet(p.species);
 const preferred=p.nourishment<70&&s.food>0?'feeder':key==='aquatic'?'pond':key==='plants'?'tree':null;
 const features=s.buildings.filter(b=>zoneAt(s,b.x,b.y)===p.biome&&b.type===preferred);
 const free=(x,y)=>x>=box.x&&x<box.x+box.w&&y>=box.y&&y<box.y+box.h&&pokemonCanEnter(s,p.species,x,y);
 let spot=null;
 if(features.length&&rng()<.7){
  const feature=features[Math.floor(rng()*features.length)],spots=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:feature.x+dx,y:feature.y+dy})).filter(a=>free(a.x,a.y)&&!road(s,a.x,a.y));
  spot=spots.sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.y-p.y)-Math.abs(b.x-p.x)-Math.abs(b.y-p.y))[0];
 }
 const options=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy})).filter(a=>free(a.x,a.y));
 if(!options.length)return;
 const crowded=a=>s.pokemon.filter(other=>other.id!==p.id&&other.x===a.x&&other.y===a.y).length;
 if(spot)options.sort((a,b)=>Math.abs(a.x-spot.x)+Math.abs(a.y-spot.y)+crowded(a)*.4-Math.abs(b.x-spot.x)-Math.abs(b.y-spot.y)-crowded(b)*.4);
 const quiet=options.filter(a=>!road(s,a.x,a.y)&&crowded(a)===0),roam=quiet.length?quiet:options;
 const to=spot?options[0]:roam[Math.floor(rng()*roam.length)];p.x=to.x;p.y=to.y;
}
