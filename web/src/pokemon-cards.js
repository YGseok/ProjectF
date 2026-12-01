import {SPECIES,EVOLUTIONS} from './data.js';
export function familyRoot(id){let current=Number(id),parent;while((parent=Object.keys(EVOLUTIONS).find(key=>EVOLUTIONS[key].to===current))!==undefined)current=Number(parent);return current;}
export function familyStages(id){const stages=[familyRoot(id)];while(EVOLUTIONS[stages.at(-1)])stages.push(EVOLUTIONS[stages.at(-1)].to);return stages;}
export function familyGroups(known){return [...new Set(known.filter(id=>SPECIES[id]).map(familyRoot))].map(root=>({root,stages:familyStages(root)}));}
export function cardModel(park,root,selected){
 const stages=familyStages(root),known=stages.filter(id=>park.known.includes(id)),members=park.pokemon.filter(p=>stages.includes(p.species));
 const species=known.includes(Number(selected))?Number(selected):(stages.find(id=>members.some(p=>p.species===id))||known[0]);
 const ps=members.filter(p=>p.species===species),healthy=ps.filter(p=>!p.injured).length,evolution=EVOLUTIONS[species];
 const candidate=ps.filter(p=>!p.injured&&!p.transport).sort((a,b)=>b.growth-a.growth)[0]||null;
 return {root,stages,species,members,total:members.length,ps,healthy,injured:ps.length-healthy,capturable:healthy>2,evolution,candidate,ready:!!candidate&&!!evolution&&candidate.growth>=evolution.growth};
}
