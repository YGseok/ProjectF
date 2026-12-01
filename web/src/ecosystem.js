import {SPECIES,EVOLUTIONS,terrain,zoneAt} from './data.js';

const clamp=n=>Math.max(0,Math.min(100,n));
export function makeEcosystem(env){
 const [plants,insects,aquatic]=({forest:[85,70,20],swamp:[75,75,80],coast:[40,40,90],water:[0,35,100],mountain:[50,55,20]}[env]||[60,60,40]);
 return {plants,insects,aquatic};
}
export function diet(id){return [7,8,9,129,130,144].includes(id)?'aquatic':[4,5,6,16,17,18].includes(id)?'insects':'plants';}
export function advanceEcosystem(s,notify){
 for(const plot of s.owned){
  const r=s.ecosystems[plot],env=terrain(s,plot),ps=s.pokemon.filter(p=>p.biome===plot&&!p.injured&&!p.transport),buildings=s.buildings.filter(b=>zoneAt(s,b.x,b.y)===plot);
  const trees=buildings.filter(b=>b.type==='tree').length,ponds=buildings.filter(b=>b.type==='pond').length,feeders=buildings.filter(b=>b.type==='feeder').length,pollinators=ps.filter(p=>p.species===12).length;
  r.plants=clamp(r.plants+({forest:8,swamp:7,coast:3,water:0,mountain:4}[env])+trees*3+pollinators*3);
  r.insects=clamp(r.insects+Math.floor(r.plants/20)+2+pollinators);
  r.aquatic=clamp(r.aquatic+({forest:1,swamp:7,coast:8,water:12,mountain:1}[env])+ponds*5);
  let supplied=false;
  for(const p of ps){
   const key=diet(p.species),need=[3,6,9,18,130,144].includes(p.species)?4:2;
   if(r[key]>=need){r[key]-=need;p.nourishment=clamp(p.nourishment+10);}
   else if(supplied||s.food>0){if(!supplied){s.food--;supplied=true;}p.nourishment=clamp(p.nourishment+5+feeders*2);}
   else{p.nourishment=clamp(p.nourishment-15);p.mood=clamp(p.mood-6);}
   const evo=EVOLUTIONS[p.species];
   if(evo&&p.nourishment>=60){
    const before=p.growth;p.growth=Math.min(evo.growth,p.growth+(p.mood>=60?10:5));
    if(before<evo.growth&&p.growth>=evo.growth)notify(`${SPECIES[p.species].name}가 충분히 자랐어요. 포켓몬 탭에서 ${SPECIES[evo.to].name}로 진화시킬지 선택해주세요.`,'good');
   }
  }
 }
}
