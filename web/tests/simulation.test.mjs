import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,BIOMES,SPECIES,zoneAt,terrain,facilityLevel,facilityInterval,upgradeCost} from '../src/data.js';
import {advanceEcosystem,makeEcosystem} from '../src/ecosystem.js';
import {createExpedition,advanceExpedition,encounterChance,captureChance,rareChance} from '../src/exploration.js';
import {createPark,step,action,count,canCapture,capture,addPokemon,capacity,ecology,canExpand,inviteWild,startRocket,serialize,restore,log} from '../src/simulation.js';
import {incomeRates,recordSale,trimSales,timelineEvents} from '../src/events.js';
import {habitatAppeal,viewingIncome,visitDuration,chooseAttraction,arrivalInterval} from '../src/habitat.js';
import {decks,isDeck,humanCanEnter,pokemonCanEnter} from '../src/navigation.js';
import {advanceStaff} from '../src/staff.js';
const park=(background='forest',seed=17)=>{const p=createPark('테스트',background,seed);p.rewards=[0,1,2,3,4];return p;};
const build=(p,tool,x=2,y=2)=>action(p,'build',{tool,x,y});

test('water boardwalks belong to the map and do not move with staff',()=>{
 const p=park('water'),before=[...decks(p)].sort();assert.ok(isDeck(p,2,1));assert.ok(humanCanEnter(p,3,0));assert.equal(humanCanEnter(p,0,0),false);
 p.staff[0].x=0;p.staff[0].y=0;assert.deepEqual([...decks(p)].sort(),before);assert.equal(isDeck(p,0,0),false);assert.ok(humanCanEnter(p,0,0,true));
});
test('ordinary water patrols and visitor routes stay on connected fixed surfaces',()=>{
 const p=park('water');for(let i=0;i<120;i++){advanceStaff(p,{rng:()=>((i*17)%100)/100,notify:()=>{},earn:()=>{}});assert.ok(p.staff.every(a=>humanCanEnter(p,a.x,a.y)));}
 for(let i=0;i<90;i++){step(p);assert.ok(p.guests.every(g=>humanCanEnter(p,g.x,g.y)));}
});
test('water and ground residents have distinct legal movement surfaces',()=>{
 const p=park('water'),land=addPokemon(p,1),swimmer=p.pokemon.find(a=>a.species===7);assert.ok(isDeck(p,land.x,land.y));assert.equal(isDeck(p,swimmer.x,swimmer.y),false);
 assert.equal(pokemonCanEnter(p,1,0,0),false);assert.ok(pokemonCanEnter(p,7,0,0));assert.equal(pokemonCanEnter(p,7,3,0),false);assert.ok(pokemonCanEnter(p,1,3,0));
 for(let i=0;i<80;i++){step(p);for(const a of p.pokemon)assert.ok(pokemonCanEnter(p,a.species,a.x,a.y));}
});
test('nurse can use a rescue boat to retrieve a water patient and return to the center',()=>{
 const p=park('water'),patient=p.pokemon.find(a=>a.species===7);p.pokemon=[patient];Object.assign(patient,{x:0,y:0,injured:true});let onWater=false,carried=false;
 for(let i=0;i<35;i++){advanceStaff(p,{rng:()=>0,notify:()=>{},earn:()=>{}});const nurse=p.staff[0];onWater ||=!humanCanEnter(p,nurse.x,nurse.y);carried ||=patient.transport;}
 assert.ok(onWater);assert.ok(carried);assert.equal(patient.injured,false);assert.equal(patient.transport,false);assert.deepEqual([patient.x,patient.y],[0,0]);assert.ok(humanCanEnter(p,p.staff[0].x,p.staff[0].y));
});
test('water construction adds fixed access and relocates swimmers out of its footprint',()=>{
 const p=park('water'),fish=p.pokemon.find(a=>a.species===129);fish.x=0;fish.y=0;const id=fish.id;
 assert.equal(build(p,'feeder',0,0).ok,true);assert.ok(isDeck(p,0,0));assert.ok(isDeck(p,1,0));assert.equal(fish.id,id);assert.equal(isDeck(p,fish.x,fish.y),false);assert.ok(pokemonCanEnter(p,fish.species,fish.x,fish.y));
});
test('loading old floating ground residents preserves the individual on a valid nearby deck',()=>{
 const p=park('water'),a=addPokemon(p,1);a.x=0;a.y=0;const cash=p.money,copy=restore(serialize({version:VERSION,activeId:p.id,parks:[p]})).parks[0],resident=copy.pokemon.find(b=>b.id===a.id);
 assert.equal(copy.money,cash);assert.equal(copy.pokemon.length,p.pokemon.length);assert.equal(resident.biome,a.biome);assert.ok(isDeck(copy,resident.x,resident.y));
});

test('herds, evolved residents and healthy care each create real visitor interest',()=>{
 const p=park('water');p.pokemon=p.pokemon.filter(a=>a.species===7);p.pokemon=p.pokemon.slice(0,1);const basic=habitatAppeal(p,'plot-0'),basicIncome=viewingIncome(p,'plot-0');
 p.pokemon[0].species=9;assert.ok(habitatAppeal(p,'plot-0')>basic);assert.ok(viewingIncome(p,'plot-0')>basicIncome);assert.ok(visitDuration(p,'plot-0')>4);
 p.pokemon[0].nourishment=10;p.pokemon[0].mood=20;assert.ok(habitatAppeal(p,'plot-0')<basic);p.pokemon[0].injured=true;assert.equal(habitatAppeal(p,'plot-0'),0);
 const herd=park('forest');herd.pokemon=[];for(let i=0;i<8;i++)addPokemon(herd,25);build(herd,'tree');assert.ok(habitatAppeal(herd,'plot-0')>=60);
});
test('guests prefer a healthy established habitat while every biome remains usable',()=>{
 const p=park();p.money=10000;action(p,'expand',{biome:'plot-1',terrain:'water'});p.pokemon.forEach(a=>{a.nourishment=5;a.mood=5;});
 const turtle=addPokemon(p,9,'plot-1');let seed=17,visits=0;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<300;i++)if(chooseAttraction(p,rng)?.id===turtle.id)visits++;
 assert.ok(visits>260);const interval=arrivalInterval(p);turtle.injured=true;assert.ok(arrivalInterval(p)>=interval);
 assert.equal(chooseAttraction(p,rng,['plot-0','plot-1']),null);
});
test('feeder restocking is paid once, needs residents, and cannot overdraw funds',()=>{
 const p=park();build(p,'feeder');p.food=0;p.money=100;p.time=9;step(p);assert.equal(p.dayExpenses,180);assert.equal(p.money,20);assert.equal(p.food,10);
 p.money=79;p.food=0;p.time=19;step(p);assert.equal(p.dayExpenses,180);assert.equal(p.money,79);assert.equal(p.food,0);
 p.pokemon=[];p.money=100;p.time=29;step(p);assert.equal(p.money,100);
});
test('natural food can sustain breeding without bulk feed or a stock-only ecology penalty',()=>{
 const p=park();p.pokemon=p.pokemon.filter(a=>a.species===1).slice(0,2);build(p,'tree');p.food=0;p.time=119;
 step(p);assert.equal(count(p,1),3);assert.equal(p.food,0);assert.ok(p.ecosystems['plot-0'].plants<100);assert.ok(p.logs.some(a=>a.text.includes('자연 번식')));
});
test('a second habitat extends visits and guest routes remain serializable',()=>{
 const p=park('water');p.money=10000;action(p,'expand',{biome:'plot-1',terrain:'water'});for(let i=0;i<3;i++)addPokemon(p,9,'plot-1');
 let toured=false,photographed=false;
 for(let i=0;i<170;i++){step(p);toured ||=p.guests.some(g=>g.visited.length===2);photographed ||=p.guests.some(g=>g.phase==='view'&&g.viewDuration>=8&&g.wait>=2&&g.wait<=5);assert.doesNotThrow(()=>JSON.stringify(p));}
 assert.ok(toured);assert.ok(photographed);assert.ok(p.income.tips>0);
});
test('viewing and capture cannot charge for or remove a Pokemon in another plot',()=>{
 const p=park();p.money=10000;action(p,'expand',{biome:'plot-1',terrain:'forest'});p.pokemon.forEach(a=>a.biome='plot-1');
 const n=p.pokemon.length;assert.equal(capture(p,1,'plot-0'),false);assert.equal(p.pokemon.length,n);
 p.guests=[{id:99,x:3,y:4,phase:'view',wait:1,plot:'plot-0',species:1,watchId:999,visited:['plot-0'],paid:true,offense:null}];p.time=1;step(p);assert.equal(p.income.tips,0);
});
test('operating milestones no longer create checklist reward money',()=>{
 const p=createPark('자연스러운 운영','forest',17),start=p.money;step(p,90);
 assert.ok(p.visitors>=5);assert.equal(p.money,start+p.revenue-p.dayExpenses);assert.equal(p.rewards.length,0);assert.ok(!p.logs.some(e=>e.text.includes('목표 달성')));
});
test('a raised turtle becomes an attraction whose business revenue funds adjacent expansion',()=>{
 const p=createPark('연못 사파리','water',17);p.wildEnabled=false;p.pokemon=p.pokemon.filter(a=>a.species===7).slice(0,2);build(p,'pond',2,2);build(p,'feeder',4,2);const turtle=p.pokemon[0];
 step(p,120);assert.ok(count(p,7)>=3);assert.equal(action(p,'evolve',{id:turtle.id}).ok,true);assert.equal(turtle.species,8);
 step(p,120);assert.equal(action(p,'evolve',{id:turtle.id}).ok,true);assert.equal(turtle.species,9);assert.ok(habitatAppeal(p,'plot-0')>=60);assert.ok(p.income.tips>0);
 const cash=p.money;assert.ok(cash>=450);assert.equal(action(p,'expand',{biome:'plot-1',terrain:'water'}).ok,true);assert.equal(p.money,cash-450);assert.equal(p.owned.length,2);assert.equal(p.rewards.length,0);
 assert.doesNotThrow(()=>restore(serialize({version:VERSION,activeId:p.id,parks:[p]})));
});

test('rolling income uses simulated time, excludes grants and expires old sales',()=>{
 const p=park();p.time=10;capture(p,1);assert.equal(incomeRates(p).perSecond,3);assert.equal(incomeRates(p).perMinute,180);
 p.money=0;p.pokemon.forEach(a=>a.injured=true);action(p,'aid');assert.equal(incomeRates(p).income,30);
 p.time=40;recordSale(p,90);recordSale(p,30);assert.equal(p.incomeWindow.sales.length,2);assert.equal(incomeRates(p).perSecond,3.75);
 p.time=70;trimSales(p);assert.equal(incomeRates(p).income,120);assert.equal(incomeRates(p).perMinute,120);
 p.time=100;trimSales(p);assert.equal(incomeRates(p).perSecond,0);assert.equal(p.incomeWindow.sales.length,0);
});
test('V4 migration preserves the park and starts collecting income without inventing history',()=>{
 const p=park();p.time=900;p.version=4;delete p.incomeWindow;p.logs=[{time:890,text:'여경이 현장에서 로켓단을 퇴치했어요.',kind:'good'},{time:880,text:'7일차 결산 · 매출 +900',kind:'info'}];
 const world={version:4,activeId:p.id,parks:[p]},restored=restore(JSON.stringify(world)).parks[0];
 assert.equal(restored.money,p.money);assert.equal(restored.pokemon.length,p.pokemon.length);assert.deepEqual(restored.incomeWindow,{since:900,sales:[]});assert.equal(incomeRates(restored).perSecond,0);assert.equal(restored.logs.length,1);assert.equal(restored.logs[0].category,'security');
 restored.time++;recordSale(restored,40);assert.equal(incomeRates(restored).perMinute,2400);
});
test('timeline excludes routine purchases and income but keeps changes in population and safety',()=>{
 const p=park();p.logs=[];action(p,'buy-item',{item:'lure'});assert.equal(timelineEvents(p).length,0);
 capture(p,1);assert.equal(timelineEvents(p)[0].category,'pokemon');assert.doesNotMatch(timelineEvents(p)[0].text,/\+30/);
 startRocket(p);assert.equal(timelineEvents(p,'attention').length,1);assert.equal(timelineEvents(p,'security')[0].kind,'warn');
 for(let i=0;i<140;i++)log(p,'운영 사건 '+i,'info','park');assert.equal(p.logs.length,120);
});
test('blocked egg production records the state transition once instead of once per tick',()=>{
 const p=park();action(p,'egg',{species:1});p.money=0;step(p,3);
 assert.equal(p.logs.filter(e=>e.category==='ecology'&&e.text.includes('알 생산 대기')).length,1);
});
test('income samples and event categories survive save/load and corrupt samples are rejected',()=>{
 const p=park();p.time=20;capture(p,1);const w={version:VERSION,activeId:p.id,parks:[p]},copy=restore(serialize(w)).parks[0];
 assert.deepEqual(incomeRates(copy),incomeRates(p));assert.equal(copy.logs[0].category,'pokemon');
 p.incomeWindow.sales.push({time:21,amount:50});assert.throws(()=>restore(serialize(w)),/최근 수입/);
});
test('failed exploration and full habitat outcomes enter the timeline without logging ordinary walking',()=>{
 const p=park(),events=[],notify=(text,kind)=>events.push({text,kind});p.expedition=createExpedition('forest',1);
 advanceExpedition(p,{rng:()=>0,receive:()=>true,notify});assert.equal(events.length,0);
 Object.assign(p.expedition,{phase:'throw',target:1,targetLevel:7,remaining:1});advanceExpedition(p,{rng:()=>.99,receive:()=>true,notify});assert.match(events.at(-1).text,/이상해씨 도주/);
 Object.assign(p.expedition,{phase:'throw',target:1,remaining:1});advanceExpedition(p,{rng:()=>0,receive:()=>false,notify});assert.equal(p.expedition.phase,'waiting');assert.equal(events.at(-1).kind,'warn');assert.match(events.at(-1).text,/서식 공간/);
});
test('capture rechecks healthy population and never removes the protected pair',()=>{
 const p=park();assert.equal(count(p,1),3);assert.equal(capture(p,1),true);assert.equal(capture(p,1),false);assert.equal(count(p,1),2);
 addPokemon(p,1);p.pokemon.find(a=>a.species===1).injured=true;assert.equal(canCapture(p,1),false);
});
test('public buildings are free defaults and failed purchases never charge funds',()=>{
 const p=park();assert.equal(p.money,1800);assert.equal(p.buildings.length,3);assert.ok(['bill','police','center'].every(t=>facilityLevel(p,t)===1));
 p.money=30;assert.equal(build(p,'center').ok,false);assert.equal(p.money,30);p.money=1000;
 assert.equal(action(p,'upgrade',{facility:'center'}).ok,true);assert.equal(p.money,760);assert.equal(build(p,'center',3,2).ok,false);assert.equal(p.money,760);
 assert.equal(build(p,'tree',6,6).ok,false);assert.equal(build(p,'tree',20,2).ok,false);
});
test('expansion permits any adjacent plot, choosing its terrain, with escalating cost',()=>{
 const p=park();assert.equal(action(p,'expand',{biome:p.layout[3],terrain:'coast'}).ok,false);assert.equal(p.money,1800);
 assert.equal(action(p,'expand',{biome:p.layout[1],terrain:'forest'}).ok,true);assert.equal(p.money,1350);
 assert.equal(action(p,'expand',{biome:p.layout[4],terrain:'coast'}).ok,true);assert.equal(p.money,780);assert.equal(p.owned.length,3);
});
test('all species can live in every starting background without theme restrictions',()=>{
 for(const biome of Object.keys(BIOMES)){const p=park(biome);for(const id of Object.keys(SPECIES)){if(p.pokemon.length===capacity(p,'plot-0'))p.buildings.push({type:'tree',x:2,y:2});assert.ok(addPokemon(p,Number(id),'plot-0'));}assert.equal(new Set(p.pokemon.map(a=>a.species)).size,Object.keys(SPECIES).length);}
});
test('preferred inhabitants and nature facilities improve ecology',()=>{
 const p=park();const before=ecology(p,'plot-0');assert.equal(build(p,'tree').ok,true);const improved=ecology(p,'plot-0');assert.ok(improved>before);p.food=0;assert.equal(ecology(p,'plot-0'),improved);p.pokemon.forEach(a=>a.nourishment=20);assert.ok(ecology(p,'plot-0')<before);
});
test('egg production requires known history and waits without consuming scarce resources',()=>{
 const p=park();p.pokemon.splice(p.pokemon.findIndex(a=>a.species===1),1);build(p,'bill');assert.equal(action(p,'egg',{species:151}).ok,false);action(p,'egg',{species:1});
 p.money=0;const food=p.food,remaining=p.egg.remaining;step(p,3);assert.equal(p.egg.remaining,remaining);assert.equal(p.food,food);assert.equal(p.eggWait,'자금 부족');
 p.money=1000;const old=count(p,1);step(p,24);assert.equal(count(p,1),old+1);assert.equal(p.egg.remaining,24);assert.equal(p.food,food-2);
});
test('expedition result waits at capacity and is received exactly once after space opens',()=>{
 const p=park();while(p.pokemon.length<capacity(p,'plot-0'))addPokemon(p,1);p.expedition={...createExpedition('forest',1),phase:'waiting',remaining:0,result:151,target:151};
 step(p);assert.equal(p.explorations,0);assert.equal(p.expedition.result,151);assert.equal(count(p,151),0);
 build(p,'tree');step(p);assert.equal(p.explorations,1);assert.equal(p.expedition.phase,'caught');assert.equal(count(p,151),1);step(p,2);assert.equal(count(p,151),1);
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
 const q=park();q.buildings=q.buildings.filter(b=>b.type!=='police');q.guests=[];startRocket(q);step(q,20);assert.equal(q.rocket,null);assert.ok(q.logs.some(l=>l.text.includes('훔쳐갔어요')));const thefts=q.logs.filter(l=>l.text.includes('훔쳐갔어요')).length;step(q);assert.equal(q.logs.filter(l=>l.text.includes('훔쳐갔어요')).length,thefts);
});
test('nurse and Chansey pick up, transport and treat an injured individual',()=>{
 const p=park(),patient=p.pokemon[0];p.pokemon=[patient];patient.x=1;patient.y=3;patient.injured=true;
 step(p);assert.equal(patient.transport,false);assert.equal(p.staff[0].state,'seeking');
 step(p,3);assert.equal(patient.transport,true);assert.equal(p.staff[0].state,'return');
 const w={version:VERSION,activeId:p.id,parks:[p]},resumed=restore(serialize(w)).parks[0];assert.equal(resumed.staff[0].carryId,patient.id);assert.equal(resumed.pokemon[0].transport,true);
 step(p,4);assert.equal(p.staff[0].state,'healing');assert.equal(patient.injured,true);step(p,7);assert.equal(patient.injured,true);step(p);assert.equal(patient.injured,false);assert.equal(patient.transport,false);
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
  assert.ok(p.logs.length<=120);assert.ok(p.rating>=0&&p.rating<=100);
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
 assert.equal(w.version,VERSION);assert.equal(q.layout.length,12);assert.equal(q.money,2450);assert.equal(q.pokemon.length,6);assert.equal(q.buildings.length,4);assert.equal(q.owned.length,2);assert.equal(q.expedition.remaining,12);assert.ok(q.pokemon.every(a=>zoneAt(q,a.x,a.y)===a.biome));assert.equal(q.income.entry,440);assert.equal(restore(serialize(w)).parks[0].money,2450);
});
test('upgrades charge once, change actual production speed and stop at level three',()=>{
 const p=park();p.money=1500;action(p,'egg',{species:1});assert.equal(p.egg.remaining,24);
 assert.equal(action(p,'upgrade',{facility:'bill'}).ok,true);assert.equal(p.money,1200);assert.equal(facilityInterval(p,'bill'),18);assert.equal(p.egg.remaining,18);
 assert.equal(action(p,'upgrade',{facility:'bill'}).ok,true);assert.equal(p.money,600);assert.equal(facilityInterval(p,'bill'),12);assert.equal(p.egg.remaining,12);
 assert.equal(action(p,'upgrade',{facility:'bill'}).ok,false);assert.equal(p.money,600);assert.equal(upgradeCost(p,'bill'),null);
 p.money=0;assert.equal(action(p,'upgrade',{facility:'police'}).ok,false);assert.equal(facilityLevel(p,'police'),1);assert.equal(p.money,0);
});
test('officer must travel to the offender and resolves actual guest offenses',()=>{
 const p=park();p.guests=[{id:900,x:1,y:2,phase:'view',wait:99,path:[],step:0,species:1,plot:'plot-0',paid:true,offense:'harm',color:0}];
 step(p);const officer=p.staff.find(a=>a.kind==='officer');assert.equal(officer.state,'investigating');assert.notEqual(officer.x,5);assert.equal(p.guests[0].offense,'harm');
 step(p,10);assert.equal(p.guests.find(g=>g.id===900).offense,null);assert.ok(p.logs.some(l=>l.text.includes('여경이 무법 행위를 제지')));
});
test('evolution is an explicit choice and preserves identity, location and egg history',()=>{
 const p=park(),a=p.pokemon.find(a=>a.species===1),id=a.id,plot=a.biome;
 assert.equal(action(p,'evolve',{id}).ok,false);a.growth=60;assert.equal(a.species,1);assert.equal(action(p,'evolve',{id}).ok,true);assert.equal(a.species,2);assert.equal(a.id,id);assert.equal(a.biome,plot);assert.equal(a.growth,0);assert.ok(p.known.includes(1)&&p.known.includes(2));
 a.growth=120;a.injured=true;assert.equal(action(p,'evolve',{id}).ok,false);assert.equal(a.species,2);a.injured=false;assert.equal(action(p,'evolve',{id}).ok,true);assert.equal(a.species,3);
});
test('stone evolution charges its resource cost atomically',()=>{
 const p=park(),a=p.pokemon.find(a=>a.species===25);p.money=199;assert.equal(action(p,'evolve',{id:a.id}).ok,false);assert.equal(a.species,25);assert.equal(p.money,199);p.money=200;assert.equal(action(p,'evolve',{id:a.id}).ok,true);assert.equal(p.money,0);assert.equal(a.species,26);
});
test('natural food is consumed, resource shortage uses feed, and pollinators help plants',()=>{
 const p=park(),before=p.ecosystems['plot-0'].plants;advanceEcosystem(p,()=>{});assert.ok(p.ecosystems['plot-0'].plants<before);assert.ok(p.ecosystems['plot-0'].insects>70);
 p.ecosystems['plot-0']={plants:0,insects:0,aquatic:0};p.pokemon.forEach(a=>a.species=130);const food=p.food;advanceEcosystem(p,()=>{});assert.equal(p.food,food-1);
 const q=park(),r=park();q.ecosystems['plot-0'].plants=20;r.ecosystems['plot-0'].plants=20;q.pokemon=[q.pokemon[0]];r.pokemon=[r.pokemon[0]];q.pokemon[0].species=12;advanceEcosystem(q,()=>{});advanceEcosystem(r,()=>{});assert.ok(q.ecosystems['plot-0'].plants>r.ecosystems['plot-0'].plants);
});
test('water is a distinct, repeatable biome with aquatic resources and matching inhabitants',()=>{
 const p=park('water');assert.equal(p.background,'water');assert.ok(p.pokemon.every(a=>[7,129].includes(a.species)));assert.equal(p.ecosystems['plot-0'].plants,0);assert.equal(p.ecosystems['plot-0'].aquatic,100);assert.equal(action(p,'expand',{biome:'plot-1',terrain:'water'}).ok,true);assert.equal(terrain(p,'plot-1'),'water');
});
test('V2 migration adds missing defaults freely and keeps existing buildings and jobs',()=>{
 const p=park();p.version=2;p.buildings=p.buildings.filter(b=>b.type==='bill');delete p.buildings[0].level;delete p.staff;delete p.ecosystems;const home={x:p.buildings[0].x,y:p.buildings[0].y};p.money=947;p.egg={species:1,remaining:13};
 const w=restore(JSON.stringify({version:2,activeId:p.id,parks:[p]})),q=w.parks[0];assert.equal(q.money,947);assert.equal(q.buildings.length,3);assert.deepEqual({x:q.buildings[0].x,y:q.buildings[0].y},home);assert.equal(q.egg.remaining,13);assert.equal(q.staff.length,2);assert.equal(q.pokemon.length,6);assert.equal(restore(serialize(w)).parks[0].money,947);
});
test('emergency treatment releases a transported patient without leaving an invalid save',()=>{
 const p=park(),a=p.pokemon[0];a.injured=true;a.transport=true;p.staff[0].carryId=a.id;p.staff[0].targetId=a.id;p.staff[0].state='return';assert.equal(action(p,'heal').ok,true);assert.equal(p.staff[0].carryId,null);assert.doesNotThrow(()=>restore(serialize({version:VERSION,activeId:p.id,parks:[p]})));
});
test('officer detects nearby offenses through patrol and upgrade increases detection range',()=>{
 const p=park();p.guests=[{id:900,x:0,y:5,phase:'view',wait:99,path:[],step:0,species:1,plot:'plot-0',paid:true,offense:'harm',color:0}];step(p);assert.equal(p.staff[1].state,'patrol');assert.equal(p.guests[0].offense,'harm');action(p,'upgrade',{facility:'police'});step(p);assert.equal(p.staff[1].state,'investigating');
});
test('exploration probabilities respond independently to area, gear and temporary items',()=>{
 const p=park(),low=createExpedition('forest',1),high=createExpedition('forest',5);assert.ok(rareChance(5)>rareChance(1));assert.ok(captureChance(p,high)<captureChance(p,low));const encounter=encounterChance(p,low),capture=captureChance(p,low);action(p,'gear',{gear:'boots'});assert.ok(encounterChance(p,low)>encounter);assert.equal(captureChance(p,low),capture);action(p,'gear',{gear:'balls'});assert.ok(captureChance(p,low)>capture);
 high.lureChecks=3;high.specialBall=true;assert.ok(encounterChance(p,high)>encounterChance(p,{...high,lureChecks:0}));assert.ok(captureChance(p,high,true)>captureChance(p,{...high,specialBall:false},true));
});
test('exploration shows walking, encounter, throw, result and retains its latest encounter',()=>{
 const p=park();p.expedition=createExpedition('forest',5);const e=p.expedition,received=[];const callbacks={rng:()=>0,notify:()=>{},receive:(id,level)=>{received.push({id,level});return true;}};
 for(let i=0;i<6;i++)advanceExpedition(p,callbacks);assert.equal(e.phase,'encounter');assert.equal(e.targetLevel,25);assert.equal(p.explorationReport.met.level,25);assert.equal(SPECIES[e.target].rare,true);
 for(let i=0;i<3;i++)advanceExpedition(p,callbacks);assert.equal(e.phase,'throw');for(let i=0;i<3;i++)advanceExpedition(p,callbacks);assert.equal(e.phase,'caught');assert.equal(p.explorationReport.resultKind,'caught');assert.equal(e.result,null);assert.equal(received.length,1);
 for(let i=0;i<4;i++)advanceExpedition(p,callbacks);assert.equal(e.phase,'walk');assert.equal(e.target,null);assert.equal(p.explorationReport.met.species,received[0].id);assert.equal(p.explorationReport.resultKind,'caught');
});
test('exploration capture can fail, consumes prepared ball once and continues automatically',()=>{
 const p=park();p.expedition={...createExpedition('forest',1),phase:'throw',target:1,targetLevel:5,remaining:1,specialBall:true};const e=p.expedition;advanceExpedition(p,{rng:()=>.999,notify:()=>{},receive:()=>true});assert.equal(e.phase,'escaped');assert.equal(e.specialBall,false);assert.equal(p.explorationReport.resultKind,'escaped');for(let i=0;i<4;i++)advanceExpedition(p,{rng:()=>.999,notify:()=>{},receive:()=>true});assert.equal(e.phase,'walk');
});
test('exploration items cannot be consumed twice or used without an active trip',()=>{
 const p=park();action(p,'buy-item',{item:'lure'});assert.equal(p.items.lure,1);assert.equal(action(p,'use-item',{item:'lure'}).ok,false);assert.equal(p.items.lure,1);action(p,'explore',{biome:'water',level:2});assert.equal(action(p,'use-item',{item:'lure'}).ok,true);assert.equal(p.items.lure,0);assert.equal(p.expedition.lureChecks,3);action(p,'buy-item',{item:'lure'});assert.equal(action(p,'use-item',{item:'lure'}).ok,false);assert.equal(p.items.lure,1);
});
test('return preserves an already captured Pokemon when the safari is full',()=>{
 const p=park();while(p.pokemon.length<capacity(p,'plot-0'))addPokemon(p,1);p.expedition={...createExpedition('water',2),phase:'waiting',remaining:0,result:129,resultLevel:14,target:129};action(p,'stop-explore');step(p);assert.ok(p.expedition);assert.equal(count(p,129),0);build(p,'tree');step(p);assert.equal(p.expedition,null);assert.equal(count(p,129),1);assert.equal(p.pokemon.find(a=>a.species===129).level,14);
});
test('V3 saves migrate jobs while preserving staff, upgrades, funds and injured individuals',()=>{
 const p=park();p.version=3;delete p.gear;delete p.items;delete p.explorationReport;p.buildings.find(b=>b.type==='bill').level=2;p.pokemon[0].injured=true;p.expedition={biome:'forest',remaining:12,result:null};const w=restore(JSON.stringify({version:3,activeId:p.id,parks:[p]})),q=w.parks[0];assert.equal(q.money,1800);assert.equal(facilityLevel(q,'bill'),2);assert.equal(q.pokemon[0].injured,true);assert.equal(q.expedition.remaining,12);assert.equal(q.expedition.phase,'walk');assert.equal(q.gear.boots,1);assert.doesNotThrow(()=>restore(serialize(w)));
});
