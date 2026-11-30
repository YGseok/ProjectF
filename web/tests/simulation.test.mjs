import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,BIOMES,SPECIES,zoneAt,terrain} from '../src/data.js';
import {createPark,step,action,count,canCapture,capture,addPokemon,capacity,ecology,canExpand,inviteWild,startRocket,serialize,restore} from '../src/simulation.js';
const park=(background='forest',seed=17)=>{const p=createPark('테스트',background,seed);p.rewards=[0,1,2,3,4];return p;};
const build=(p,tool,x=2,y=2)=>action(p,'build',{tool,x,y});
test('capture rechecks healthy population and never removes the protected pair',()=>{
 const p=park();assert.equal(count(p,1),3);assert.equal(capture(p,1),true);assert.equal(capture(p,1),false);assert.equal(count(p,1),2);
 addPokemon(p,1);p.pokemon.find(a=>a.species===1).injured=true;assert.equal(canCapture(p,1),false);
});
test('failed purchases preserve funds; public facilities cannot be charged twice',()=>{
 const p=park();p.money=30;assert.equal(build(p,'center').ok,false);assert.equal(p.money,30);p.money=1000;
 assert.equal(build(p,'center').ok,true);assert.equal(p.money,760);assert.equal(build(p,'center',3,2).ok,false);assert.equal(p.money,760);
 assert.equal(build(p,'tree',6,6).ok,false);assert.equal(build(p,'tree',20,2).ok,false);
});
test('expansion permits any adjacent plot, choosing its terrain, with escalating cost',()=>{
 const p=park();assert.equal(action(p,'expand',{biome:p.layout[3],terrain:'coast'}).ok,false);assert.equal(p.money,1800);
 assert.equal(action(p,'expand',{biome:p.layout[1],terrain:'forest'}).ok,true);assert.equal(p.money,1350);
 assert.equal(action(p,'expand',{biome:p.layout[4],terrain:'coast'}).ok,true);assert.equal(p.money,780);assert.equal(p.owned.length,3);
});
test('all species can live in every starting background without theme restrictions',()=>{
 for(const biome of Object.keys(BIOMES)){const p=park(biome);for(const id of Object.keys(SPECIES)){if(p.pokemon.length===capacity(p,'plot-0'))p.buildings.push({type:'tree',x:2,y:2});assert.ok(addPokemon(p,Number(id),'plot-0'));}assert.equal(new Set(p.pokemon.map(a=>a.species)).size,6);}
});
test('preferred inhabitants and nature facilities improve ecology',()=>{
 const p=park();const before=ecology(p,'plot-0');assert.equal(build(p,'tree').ok,true);assert.ok(ecology(p,'plot-0')>before);p.food=0;assert.ok(ecology(p,'plot-0')<before);
});
test('egg production requires known history and waits without consuming scarce resources',()=>{
 const p=park();p.pokemon.splice(p.pokemon.findIndex(a=>a.species===1),1);build(p,'bill');assert.equal(action(p,'egg',{species:151}).ok,false);action(p,'egg',{species:1});
 p.money=0;const food=p.food,remaining=p.egg.remaining;step(p,3);assert.equal(p.egg.remaining,remaining);assert.equal(p.food,food);assert.equal(p.eggWait,'자금 부족');
 p.money=1000;const old=count(p,1);step(p,24);assert.equal(count(p,1),old+1);assert.equal(p.egg.remaining,24);assert.equal(p.food,food-2);
});
test('expedition result waits at capacity and is received exactly once after space opens',()=>{
 const p=park();while(p.pokemon.length<capacity(p,'plot-0'))addPokemon(p,1);p.expedition={biome:'forest',remaining:1,result:151};
 step(p);assert.equal(p.explorations,0);assert.equal(p.expedition.result,151);assert.equal(count(p,151),0);
 build(p,'tree');step(p);assert.equal(p.explorations,1);assert.equal(p.expedition,null);assert.equal(count(p,151),1);step(p,2);assert.equal(count(p,151),1);
});
test('wild visitors never join without explicit approval and rejection changes no population',()=>{
 const p=park();const before=p.pokemon.length;assert.equal(inviteWild(p,'plot-0'),true);assert.equal(p.pokemon.length,before);action(p,'wild',{accept:false});assert.equal(p.pokemon.length,before);assert.equal(p.wild,null);
 inviteWild(p,'plot-0');assert.equal(action(p,'wild',{accept:true}).ok,true);assert.equal(p.pokemon.length,before+1);assert.equal(p.wild,null);
});
test('wild approval at capacity preserves the offer; disabled visits cannot spawn',()=>{
 const p=park();while(p.pokemon.length<capacity(p,'plot-0'))addPokemon(p,1);inviteWild(p,'plot-0');assert.equal(action(p,'wild',{accept:true}).ok,false);assert.ok(p.wild);action(p,'wild',{accept:false});action(p,'wild-toggle');assert.equal(inviteWild(p,'plot-0'),false);
});
test('police defeat rocket before deadline; unopposed rocket steals only once',()=>{
 const p=park();build(p,'police');const n=p.pokemon.length;startRocket(p);step(p,5);assert.equal(p.rocket,null);assert.equal(p.pokemon.length,n);
 const q=park();q.guests=[];startRocket(q);step(q,20);assert.equal(q.rocket,null);assert.ok(q.logs.some(l=>l.text.includes('훔쳐갔어요')));const thefts=q.logs.filter(l=>l.text.includes('훔쳐갔어요')).length;step(q);assert.equal(q.logs.filter(l=>l.text.includes('훔쳐갔어요')).length,thefts);
});
test('center restores injured individuals and they rejoin healthy population',()=>{
 const p=park();build(p,'center');p.pokemon[0].injured=true;assert.equal(count(p,1,true),2);step(p,8);assert.equal(p.pokemon.filter(a=>a.injured).length,0);assert.equal(canCapture(p,1),true);
});
test('recovery aid prevents a deadlock and cannot be claimed while operating normally',()=>{
 const p=park();assert.equal(action(p,'aid').ok,false);p.money=0;p.pokemon=[];assert.equal(action(p,'aid').ok,true);assert.equal(p.money,300);assert.equal(action(p,'aid').ok,false);assert.equal(action(p,'explore',{biome:'forest'}).ok,true);step(p,30);assert.ok(p.pokemon.length>0);
});
test('natural breeding uses food and respects habitat capacity',()=>{
 const p=park();p.time=119;p.guests=[];const n=p.pokemon.length;step(p);assert.ok(p.pokemon.length>n);assert.ok(p.pokemon.length<=capacity(p,'plot-0'));assert.ok(p.food>=0);
});
test('saving preserves multiple freely named parks, active selection and ongoing jobs',()=>{
 const a=park(),b=park('coast',77);build(a,'bill');action(a,'egg',{species:1});action(a,'explore',{biome:'mountain'});
 const w={version:VERSION,activeId:b.id,parks:[a,b]},copy=restore(serialize(w));assert.equal(copy.activeId,b.id);assert.equal(copy.parks[0].egg.species,1);assert.equal(copy.parks[0].expedition.biome,'mountain');assert.equal(copy.parks[1].money,1800);
});
test('corrupt or unsupported save data is rejected without touching source',()=>{
 assert.throws(()=>restore('{bad'));const p=park();const w={version:VERSION,activeId:p.id,parks:[p]};p.money=-1;assert.throws(()=>restore(serialize(w)));p.money=10;p.pokemon[0].species=999;assert.throws(()=>restore(serialize(w)));
});
test('extended unattended simulations keep funds, food, ids and locations valid',()=>{
 for(let seed=1;seed<=8;seed++){
  const p=park(Object.keys(BIOMES)[seed%4],seed);build(p,'police');build(p,'center',4,2);step(p,1800);
  assert.ok(p.money>=0&&Number.isSafeInteger(p.money));assert.ok(p.food>=0);assert.equal(new Set(p.pokemon.map(a=>a.id)).size,p.pokemon.length);
  assert.ok(p.pokemon.every(a=>a.x>=0&&a.x<28&&a.y>=0&&a.y<18&&zoneAt(p,a.x,a.y)===a.biome));
  assert.ok(p.logs.length<=40);assert.ok(p.rating>=0&&p.rating<=100);
 }
});
test('all twelve plots can be forest or coast; expansion has no mandatory order',()=>{
 for(const env of ['forest','coast']){
  const p=park(env);p.money=100000;
  assert.equal(canExpand(p,'plot-4'),true);assert.equal(canExpand(p,'plot-1'),true);assert.equal(canExpand(p,'plot-5'),false);
  assert.equal(action(p,'expand',{biome:'plot-4',terrain:env}).ok,true);
  assert.equal(canExpand(p,'plot-8'),true);assert.equal(action(p,'expand',{biome:'plot-8',terrain:env}).ok,true);
  while(p.owned.length<12){const next=p.layout.find(b=>canExpand(p,b));assert.ok(next);assert.equal(action(p,'expand',{biome:next,terrain:env}).ok,true);}
  assert.equal(p.owned.length,12);assert.ok(p.owned.every(b=>terrain(p,b)===env));
 }
});
test('opening a plot requires an explicit valid environment, without charging on failure',()=>{
 const p=park();assert.equal(action(p,'expand',{biome:'plot-1'}).ok,false);assert.equal(p.money,1800);assert.equal(p.owned.length,1);
 assert.equal(action(p,'expand',{biome:'plot-1',terrain:'coast'}).ok,true);assert.equal(action(p,'move',{id:p.pokemon[0].id,biome:'plot-1'}).ok,true);assert.equal(p.pokemon[0].biome,'plot-1');
});
test('business revenue is traceable by source and is separate from mission grants',()=>{
 const p=park();const base=p.money;capture(p,1);assert.equal(p.income.capture,30);assert.equal(p.dayIncome,30);assert.equal(p.money,base+30);assert.equal(p.effects[0].label,'포획 성공');
 step(p,40);assert.ok(p.income.entry>0);assert.ok(p.income.tips>0);assert.equal(p.revenue,p.income.entry+p.income.tips+p.income.capture);
 const n=p.dayExpenses;action(p,'food');assert.equal(p.dayExpenses,n+80);assert.equal(action(p,'ticket',{price:60}).ok,true);assert.equal(p.ticketPrice,60);assert.equal(action(p,'ticket',{price:-1}).ok,false);assert.equal(p.ticketPrice,60);
});
test('legacy four-environment saves migrate without losing funds, species, facilities or jobs',()=>{
 const p=park('coast');p.version=1;p.layout=['coast','forest','swamp','mountain'];p.owned=['coast','forest'];delete p.terrains;
 for(const a of p.pokemon)a.biome='coast';p.buildings=[{type:'police',x:2,y:2},{type:'tree',x:3,y:2}];p.expedition={biome:'mountain',remaining:12,result:null};p.money=2450;p.revenue=500;p.captures=2;
 const w=restore(JSON.stringify({version:1,activeId:p.id,parks:[p]})),q=w.parks[0];
 assert.equal(w.version,VERSION);assert.equal(q.layout.length,12);assert.equal(q.money,2450);assert.equal(q.pokemon.length,6);assert.equal(q.buildings.length,2);assert.equal(q.owned.length,2);assert.equal(q.expedition.remaining,12);assert.ok(q.pokemon.every(a=>zoneAt(q,a.x,a.y)===a.biome));assert.equal(q.income.entry,440);assert.equal(restore(serialize(w)).parks[0].money,2450);
});
