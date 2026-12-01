import { VERSION, DAY, BIOMES, SPECIES, TOOLS, PUBLIC, LEGACY_REWARD_COUNT, has, zoneAt, bounds, road, terrain, plotName, EVOLUTIONS, facilityLevel, facilityInterval, upgradeCost } from './data.js';

import {makeEcosystem,advanceEcosystem,diet} from './ecosystem.js';
import {makeStaff,advanceStaff} from './staff.js';
import {ITEMS,gearCost,createExpedition,advanceExpedition} from './exploration.js';
import {recordSale,trimSales,eventCategory,EVENT_TYPES} from './events.js';
import {habitatAppeal,arrivalInterval,parkSatisfaction,chooseAttraction,viewingSpot,visitDuration,viewingIncome,moveResident} from './habitat.js';
import {pokemonCanEnter,settleResidents,humanCanEnter,isWater} from './navigation.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
function pick(s,list){return list[Math.floor(random(s)*list.length)];}
export function log(s,text,kind='info',category='park'){if(category==='routine')return;s.logs.unshift({time:s.time,text,kind,category});s.logs.length=Math.min(s.logs.length,120);}
function earn(s,amount,type,x,y,label){
  s.money+=amount;s.revenue+=amount;s.income[type]+=amount;s.dayIncome+=amount;s.lastSale={time:s.time,amount,label};
  recordSale(s,amount);
  s.effects.push({x,y,amount,label,start:s.time,end:s.time+5});s.effects=s.effects.slice(-12);
}
function spend(s,amount){s.money-=amount;s.dayExpenses+=amount;}
function provideBuildings(s){
 for(const type of PUBLIC){
  const existing=s.buildings.find(b=>b.type===type);if(existing){existing.level=existing.level||1;continue;}
  const box=bounds(s,s.owned[0]),preferred={bill:[1,1],police:[5,1],center:[5,3]}[type],candidates=[{x:box.x+preferred[0],y:box.y+preferred[1]}];
  for(const plot of s.owned){const b=bounds(s,plot);for(let y=b.y+1;y<b.y+6;y++)for(let x=b.x;x<b.x+7;x++)if(!road(s,x,y))candidates.push({x,y});}
  for(const plot of s.owned){const b=bounds(s,plot);for(let y=b.y;y<b.y+6;y++)for(let x=b.x;x<b.x+7;x++)candidates.push({x,y});}
  const spot=candidates.find(p=>!s.buildings.some(b=>b.x===p.x&&b.y===p.y));if(!spot)throw new Error('기본 공공건물을 배치할 공간을 찾지 못했어요.');
  s.buildings.push({type,...spot,level:1});
 }
}
export function createPark(name='나의 사파리',background='forest',seed=Date.now()>>>0){
  if(!BIOMES[background])background='forest';
  const s={version:VERSION,id:'park-'+seed+'-'+Math.random().toString(36).slice(2,6),name:name.trim().slice(0,24)||'나의 사파리',background,layout:Array.from({length:12},(_,i)=>'plot-'+i),terrains:{'plot-0':background},owned:['plot-0'],money:1800,food:16,time:0,seed,serial:1,pokemon:[],buildings:[],guests:[],visitors:0,captures:0,revenue:0,rating:75,logs:[],known:[],egg:null,eggWait:'',expedition:null,explorations:0,rocket:null,wild:null,wildEnabled:true,rewards:[],lastReport:null};
  Object.assign(s,{ticketPrice:40,income:{entry:0,tips:0,capture:0},incomeWindow:{since:0,sales:[]},dayIncome:0,dayExpenses:0,lastSale:null,effects:[]});
  provideBuildings(s);s.staff=makeStaff(s);s.ecosystems={'plot-0':makeEcosystem(background)};s.gear={boots:1,balls:1};s.items={lure:0,captureBall:0};s.explorationReport={met:null,result:'아직 결과가 없어요.',resultKind:'none'};
  const first={forest:1,swamp:1,coast:7,water:7,mountain:4}[background];
  for(const id of [first,first,first,...Array(3).fill(background==='water'?129:25)])addPokemon(s,id,'plot-0');
  log(s,'사파리가 개장했어요. 포켓몬들이 새 보금자리를 둘러보고 있어요.','good');
  return s;
}
export function population(s,biome){return s.pokemon.filter(p=>!biome||p.biome===biome);}
export function capacity(s,biome){return 10+s.buildings.filter(b=>zoneAt(s,b.x,b.y)===biome&&['tree','pond','feeder'].includes(b.type)).length*2;}
export function ecology(s,biome){
  const ps=population(s,biome), matched=ps.filter(p=>SPECIES[p.species].likes.includes(terrain(s,biome))).length;
  const decor=s.buildings.filter(b=>zoneAt(s,b.x,b.y)===biome).reduce((a,b)=>a+({tree:6,pond:8,feeder:8}[b.type]||0),0);
  const hunger=ps.length?Math.max(0,70-ps.reduce((n,p)=>n+p.nourishment,0)/ps.length):0;
  const shortage=s.food===0&&ps.some(p=>p.nourishment<60)?15:0;
  return Math.round(clamp(55+Math.min(20,matched*4)+Math.min(9,new Set(ps.map(p=>p.species)).size*3)+Math.min(24,decor)-Math.max(0,ps.length-capacity(s,biome))*8-shortage-hunger/5,0,100));
}
export function count(s,id,healthy=false){return s.pokemon.filter(p=>p.species===Number(id)&&(!healthy||!p.injured)).length;}
export function canCapture(s,id){return count(s,id,true)>2;}
export function canExpand(s,biome){
  if(s.owned.includes(biome)||!s.layout.includes(biome))return false;
  const i=s.layout.indexOf(biome);return s.owned.some(b=>{const j=s.layout.indexOf(b);return Math.abs(i%4-j%4)+Math.abs(Math.floor(i/4)-Math.floor(j/4))===1;});
}
export function expansionCost(s){return 450+Math.max(0,s.owned.length-1)*120;}
export function findHome(s,id,preferred){
  const options=[preferred,...s.owned.filter(b=>SPECIES[id]?.likes.includes(terrain(s,b))),...s.owned];
  return options.find(b=>s.owned.includes(b)&&population(s,b).length<capacity(s,b));
}
export function addPokemon(s,id,biome){
  if(!SPECIES[id])return false;
  const home=findHome(s,id,biome);if(!home)return false;
  const b=bounds(s,home),spots=[];for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)if(pokemonCanEnter(s,id,x,y)&&(!road(s,x,y)||isWater(s,x,y)))spots.push({x,y,occupied:s.pokemon.filter(p=>p.x===x&&p.y===y).length});
  const least=spots.length?Math.min(...spots.map(a=>a.occupied)):0,available=spots.filter(a=>a.occupied===least),spot=available.length?pick(s,available):{x:b.x+2,y:b.y+2};
  const p={id:s.serial++,species:Number(id),biome:home,x:spot.x,y:spot.y,injured:false,mood:85,growth:0,nourishment:100,transport:false,level:1};
  s.pokemon.push(p);if(!s.known.includes(Number(id)))s.known.push(Number(id));return p;
}
export function capture(s,id,plot=null){
  if(!canCapture(s,id))return false;
  const p=s.pokemon.find(p=>p.species===Number(id)&&!p.injured&&!p.transport&&(!plot||p.biome===plot));if(!p)return false;s.pokemon.splice(s.pokemon.indexOf(p),1);
  earn(s,30,'capture',p.x,p.y,'포획 성공');s.captures++;log(s,`${SPECIES[id].name} 1마리가 손님과 새 보금자리로 떠났어요.`,'good','pokemon');return true;
}
export function action(s,type,args={}){
  const fail=message=>({ok:false,message});
  if(type==='build'){
    const {tool,x,y}=args,t=TOOLS[tool];
    if(!t||!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=28||y<0||y>=18)return fail('지도를 클릭해주세요.');
    if(!s.owned.includes(zoneAt(s,x,y)))return fail('먼저 이 부지를 구매해주세요.');
    if(s.buildings.some(b=>b.x===x&&b.y===y)||road(s,x,y))return fail('다른 빈 땅에 설치해주세요. 기존 산책로는 비워두세요.');
    if(PUBLIC.includes(tool))return fail('공공건물은 기본 제공돼요. 시설 탭에서 업그레이드해주세요.');
    if(s.money<t.cost)return fail('자금이 부족해요. 손님 수익을 기다려주세요.');
    spend(s,t.cost);s.buildings.push({type:tool,x,y});settleResidents(s);log(s,`${TOOLS[tool].name} 건설 완료. −${t.cost}`,'good','routine');
  }else if(type==='upgrade'){
    if(!PUBLIC.includes(args.facility))return fail('업그레이드할 공공건물을 선택해주세요.');
    const cost=upgradeCost(s,args.facility);if(cost===null)return fail('이미 최고 레벨이에요.');
    if(s.money<cost)return fail(`업그레이드에 자금 ${cost}이 필요해요.`);
    spend(s,cost);const b=s.buildings.find(b=>b.type===args.facility);b.level++;
    if(args.facility==='bill'&&s.egg)s.egg.remaining=Math.min(s.egg.remaining,facilityInterval(s,'bill'));
    log(s,`${TOOLS[args.facility].name} Lv.${b.level} 업그레이드 완료. −${cost}`,'good');
  }else if(type==='evolve'){
    const p=s.pokemon.find(p=>p.id===Number(args.id)),e=p&&EVOLUTIONS[p.species];
    if(!e)return fail('이 포켓몬은 현재 진화할 수 없어요.');
    if(p.injured||p.transport)return fail('건강을 회복한 뒤 진화할 수 있어요.');
    if(p.growth<e.growth)return fail('건강한 환경에서 조금 더 성장해야 해요.');
    if(s.money<(e.cost||0))return fail(`${e.item} 사용에 자금 ${e.cost}이 필요해요.`);
    if(e.cost)spend(s,e.cost);const name=SPECIES[p.species].name;p.species=e.to;p.growth=0;settleResidents(s);
    if(!s.known.includes(e.to))s.known.push(e.to);log(s,`${name}가 ${SPECIES[e.to].name}로 진화했어요!`,'good','pokemon');
  }else if(type==='expand'){
    if(!canExpand(s,args.biome))return fail('보유 부지와 맞닿은 구역부터 확장할 수 있어요.');
    if(!BIOMES[args.terrain])return fail('새 부지의 환경을 골라주세요.');
    const cost=expansionCost(s);if(s.money<cost)return fail(`확장에 ${cost}이 필요해요.`);
    spend(s,cost);s.owned.push(args.biome);s.terrains[args.biome]=args.terrain;s.ecosystems[args.biome]=makeEcosystem(args.terrain);log(s,`${plotName(s,args.biome)} 개방! 원하는 포켓몬을 배치해보세요.`,'good');
  }else if(type==='food'){
    if(s.money<80)return fail('먹이 10개 구매에 80이 필요해요.');spend(s,80);s.food+=10;log(s,'먹이 10개를 보충했어요.','good','ecology');
  }else if(type==='egg'){
    if(!has(s,'bill'))return fail('이수재의 집을 먼저 건설해주세요.');
    if(args.species===null){s.egg=null;s.eggWait='';return {ok:true,message:'알 생산을 중지했어요.'};}
    if(!s.known.includes(Number(args.species)))return fail('한 번 획득한 종의 알만 재생산할 수 있어요.');
    s.egg={species:Number(args.species),remaining:facilityInterval(s,'bill')};s.eggWait='';log(s,`${SPECIES[args.species].name} 알 반복 생산을 시작했어요.`);
  }else if(type==='explore'){
    if(s.expedition)return fail('탐사대가 이미 활동 중이에요.');
    const level=Number(args.level||1);if(!BIOMES[args.biome]||!Number.isInteger(level)||level<1||level>5)return fail('목적지와 지역 레벨 1~5를 골라주세요.');
    if(s.money<150*level)return fail(`탐사비 자금 ${150*level}이 필요해요.`);
    spend(s,150*level);s.expedition=createExpedition(args.biome,level);log(s,`${BIOMES[args.biome].name} Lv.${level} 자동 탐사 출발.`,'info','exploration');
  }else if(type==='stop-explore'){
    if(!s.expedition)return fail('진행 중인 탐사가 없어요.');
    const e=s.expedition;if(e.result!==null){e.returning=true;e.phase='waiting';}else{e.phase='return';e.remaining=6;e.target=null;e.returning=true;e.lastOutcome='사파리로 돌아가는 중이에요.';}
  }else if(type==='gear'){
    if(!['boots','balls'].includes(args.gear))return fail('탐사 장비를 선택해주세요.');
    const cost=gearCost(s,args.gear);if(cost===null)return fail('장비가 최고 레벨이에요.');if(s.money<cost)return fail(`장비 업그레이드에 자금 ${cost}이 필요해요.`);
    spend(s,cost);s.gear[args.gear]++;log(s,`${args.gear==='boots'?'탐사화':'포획 도구'} Lv.${s.gear[args.gear]} 업그레이드 완료.`,'good');
  }else if(type==='buy-item'){
    const item=ITEMS[args.item];if(!item)return fail('소모품을 선택해주세요.');if(s.money<item.cost)return fail(`소모품 구매에 자금 ${item.cost}이 필요해요.`);
    spend(s,item.cost);s.items[args.item]++;
  }else if(type==='use-item'){
    const e=s.expedition;if(!e||e.returning)return fail('탐사 진행 중에 사용할 수 있어요.');if(!ITEMS[args.item]||s.items[args.item]<1)return fail('보유한 소모품이 없어요.');
    if(args.item==='lure'){if(e.lureChecks>0)return fail('유인향이 아직 적용 중이에요.');e.lureChecks=3;}
    else{if(e.specialBall)return fail('특수 포획볼이 이미 준비돼 있어요.');e.specialBall=true;}
    s.items[args.item]--;log(s,`${ITEMS[args.item].name} 사용! ${args.item==='lure'?'다음 조우 판정 3회':'다음 포획 1회'} 확률이 올라가요.`,'good','exploration');
  }else if(type==='move'){
    const p=s.pokemon.find(p=>p.id===Number(args.id));if(!p||!s.owned.includes(args.biome))return fail('개체와 보유 구역을 확인해주세요.');
    if(p.biome===args.biome)return fail('이미 이 구역에서 살고 있어요.');
    if(population(s,args.biome).length>=capacity(s,args.biome))return fail('이 구역의 수용량이 가득 찼어요.');
    const b=bounds(s,args.biome);p.biome=args.biome;p.x=b.x+2;p.y=b.y+2;settleResidents(s);log(s,`${SPECIES[p.species].name}를 ${plotName(s,args.biome)} 구역으로 옮겼어요.`);
  }else if(type==='rescue'){
    if(!s.rocket)return fail('현재 로켓단이 없어요.');if(s.money<120)return fail('긴급 출동에 120이 필요해요.');
    spend(s,120);s.rocket=null;log(s,'긴급 출동으로 로켓단을 쫓아냈어요.','good','security');
  }else if(type==='heal'){
    const p=s.pokemon.find(p=>p.injured);if(!p)return fail('모두 건강해요.');if(s.money<60)return fail('응급 치료에 60이 필요해요.');
    spend(s,60);p.injured=false;p.transport=false;p.mood=85;const nurse=s.staff.find(a=>a.carryId===p.id);if(nurse){nurse.carryId=null;nurse.targetId=null;nurse.state='patrol';nurse.wait=0;nurse.destination=null;}log(s,`${SPECIES[p.species].name} 응급 치료 완료.`,'good','health');
  }else if(type==='wild'){
    if(!s.wild)return fail('지금은 방문한 야생 포켓몬이 없어요.');
    if(args.accept){const p=addPokemon(s,s.wild.species,s.wild.biome);if(!p)return fail('빈 서식 공간이 필요해요. 부지를 확장하거나 환경 시설을 추가해주세요.');log(s,`야생 ${SPECIES[s.wild.species].name}를 새 식구로 맞이했어요.`,'good','pokemon');}
    else log(s,`야생 ${SPECIES[s.wild.species].name}를 자연으로 돌려보냈어요.`,'info','pokemon');
    s.wild=null;
  }else if(type==='ticket'){
    if(![20,40,60].includes(args.price))return fail('입장료는 20·40·60 중에서 선택해주세요.');
    s.ticketPrice=args.price;log(s,`입장료를 ${args.price}으로 바꿨어요. 가격과 만족도가 방문 수에 영향을 줘요.`);
  }else if(type==='aid'){
    if(s.money>=150||s.pokemon.some(p=>!p.injured))return fail('회복 지원은 자금과 건강한 개체가 모두 부족할 때 받을 수 있어요.');
    s.money+=300;log(s,'사파리 회복 지원금 +300. 치료나 탐사로 다시 시작해보세요.','good');
  }else if(type==='wild-toggle'){s.wildEnabled=!s.wildEnabled;
  }else return fail('지원하지 않는 작업이에요.');
  return {ok:true,message:'완료했어요.'};
}
function route(s,from,to){
  const key=p=>p.x+','+p.y,queue=[from],prev=new Map([[key(from),null]]);let found=false;
  for(let i=0;i<queue.length;i++){const p=queue[i];if(p.x===to.x&&p.y===to.y){found=true;break;}for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy};if(n.x>=0&&n.x<28&&n.y>=0&&n.y<18&&road(s,n.x,n.y)&&humanCanEnter(s,n.x,n.y)&&!prev.has(key(n))){prev.set(key(n),p);queue.push(n);}}}
  if(!found)return [from];const path=[];for(let p=to;p;p=prev.get(key(p)))path.unshift(p);return path;
}
function spawnGuest(s){
  const target=chooseAttraction(s,()=>random(s));if(!target||s.guests.length>=18)return;
  if(random(s)>clamp(s.rating/100*40/s.ticketPrice+.15,.15,1))return;
  const free=random(s)<(has(s,'police')?0.015/facilityLevel(s,'police'):0.12);s.visitors++;
  if(!free)earn(s,s.ticketPrice,'entry',3,4,'입장료');else log(s,'요금을 내지 않고 들어온 손님이 있어요.','warn','security');
  const id=s.serial++,to=viewingSpot(s,target,id);
  s.guests.push({id,x:3,y:4,path:route(s,{x:3,y:4},to),step:0,phase:'walk',wait:0,watchId:target.id,species:target.species,plot:target.biome,visited:[target.biome],paid:!free,offense:free?'trespass':null,color:Math.floor(random(s)*5)});
}
function stepGuests(s){
  for(const g of s.guests){
    if(g.phase==='walk'||g.phase==='exit'){
      const next=g.path[++g.step];if(next){g.x=next.x;g.y=next.y;}else if(g.phase==='exit')g.phase='gone';else{g.phase='view';g.wait=visitDuration(s,g.plot);g.viewDuration=g.wait;}
    }else if(g.phase==='view'&&--g.wait<=0){
      const watched=s.pokemon.find(p=>p.id===g.watchId&&p.biome===g.plot&&!p.injured&&!p.transport);if(watched)g.species=watched.species;
      const visible=!!watched||s.pokemon.some(p=>p.biome===g.plot&&p.species===g.species&&!p.injured&&!p.transport),appeal=habitatAppeal(s,g.plot);
      if(g.paid&&visible&&appeal>=30)earn(s,viewingIncome(s,g.plot),'tips',g.x,g.y,'관람 만족');
      if(visible&&random(s)<0.4)capture(s,g.species,g.plot);
      if(random(s)<(has(s,'police')?0.005/facilityLevel(s,'police'):0.045)){const p=pick(s,s.pokemon.filter(p=>!p.injured));if(p){p.injured=true;g.offense='harm';log(s,`${SPECIES[p.species].name}가 손님의 장난으로 다쳤어요.`,'warn','health');}}
      g.visited=g.visited||[g.plot];const next=appeal>=45&&g.visited.length<2?chooseAttraction(s,()=>random(s),g.visited):null;
      if(next){g.species=next.species;g.watchId=next.id;g.plot=next.biome;g.visited.push(next.biome);g.phase='walk';g.step=0;g.path=route(s,{x:g.x,y:g.y},viewingSpot(s,next,g.id));}
      else{g.phase='exit';g.step=0;g.path=route(s,{x:g.x,y:g.y},{x:3,y:4});}
    }
  }s.guests=s.guests.filter(g=>g.phase!=='gone');
}
export function inviteWild(s,biome){
  if(s.wild||!s.wildEnabled||!s.owned.includes(biome)||ecology(s,biome)<70)return false;
  const candidates=Object.entries(SPECIES).filter(([,p])=>p.likes.includes(terrain(s,biome))&&(!p.rare||random(s)<0.04)).map(([id])=>Number(id));
  s.wild={species:pick(s,candidates),biome,expires:s.time+40};log(s,`야생 ${SPECIES[s.wild.species].name}가 찾아왔어요. 입주 여부를 선택해주세요.`,'good','pokemon');return true;
}
export function startRocket(s){if(s.rocket||!s.pokemon.length)return false;const plot=pick(s,s.owned),b=bounds(s,plot);s.rocket={started:s.time,deadline:s.time+20,x:b.x+6,y:b.y+1};log(s,'로켓단 침입! 여경이 대응 중이에요. 20초 안에 처리하지 않으면 포켓몬을 훔쳐가요.','warn','security');return true;}
function daily(s){
  const cost=s.pokemon.length*5+s.buildings.filter(b=>PUBLIC.includes(b.type)).length*15,paid=Math.min(s.money,cost);
  spend(s,paid);
  let births=0;
  for(const b of s.owned){
    const ps=population(s,b),eco=ecology(s,b);
    for(const p of ps){p.mood=clamp(p.mood+(eco>=70?8:-12),0,100);if(!p.injured&&p.mood<35&&random(s)<0.35){p.injured=true;log(s,`${SPECIES[p.species].name}가 불만과 환경 스트레스로 다쳤어요.`,'warn','health');}}
    for(const id of new Set(ps.map(p=>p.species))){
      const key=diet(id),natural=s.ecosystems[b][key]>=6;
      if(ps.filter(p=>p.species===id&&!p.injured&&!p.transport&&p.nourishment>=60).length>=2&&ps.filter(p=>p.species===id).length<Math.max(6,Math.floor(capacity(s,b)*.7))&&eco>=65&&(natural||s.food>=2)&&population(s,b).length<capacity(s,b)){
       addPokemon(s,id,b);if(natural)s.ecosystems[b][key]-=6;else s.food-=2;births++;log(s,`${SPECIES[id].name}의 자연 번식으로 새 개체가 태어났어요.`,'good','pokemon');
      }
    }
  }
  s.lastReport={day:Math.floor(s.time/DAY),income:s.dayIncome,expenses:s.dayExpenses,cost:paid,births};s.dayIncome=0;s.dayExpenses=0;
}
export function step(s,seconds=1){
  for(let i=0;i<seconds;i++){
    const previousFood=s.food;
    s.time++;
    trimSales(s);
    s.effects=s.effects.filter(e=>e.end>s.time);
    if(s.time%arrivalInterval(s)===0)spawnGuest(s);stepGuests(s);
    if(s.time%10===0&&(s.pokemon.length||s.egg)&&has(s,'feeder')&&s.food<3&&s.money>=80){spend(s,80);s.food+=10;}
    if(s.time%10===0)advanceEcosystem(s,(message,kind)=>log(s,message,kind,'pokemon'));
    if(s.time%8===0)for(const p of s.pokemon.filter(p=>!p.injured&&!p.transport))moveResident(s,p,()=>random(s));
    if(s.egg&&has(s,'bill')){
      const id=s.egg.species,cost=SPECIES[id].fee;
      const previousWait=s.eggWait;s.eggWait=s.money<cost?'자금 부족':s.food<2?'먹이 부족':!findHome(s,id)?'서식 공간 부족':'';
      if(s.eggWait&&s.eggWait!==previousWait)log(s,`${SPECIES[id].name} 알 생산 대기 · ${s.eggWait}`,'warn','ecology');
      if(!s.eggWait&&--s.egg.remaining<=0){addPokemon(s,id);spend(s,cost);s.food-=2;s.egg.remaining=facilityInterval(s,'bill');log(s,`${SPECIES[id].name} 알이 부화했어요.`,'good','pokemon');}
    }
    advanceExpedition(s,{rng:()=>random(s),notify:(message,kind)=>log(s,message,kind,'exploration'),receive:(id,level)=>{const p=addPokemon(s,id);if(!p)return false;p.level=level;s.explorations++;return true;}});
    if(s.time%75===0&&random(s)<0.65)startRocket(s);
    advanceStaff(s,{rng:()=>random(s),notify:(message,kind,category='health')=>log(s,message,kind,category),earn});
    if(s.rocket&&s.time>=s.rocket.deadline){const p=pick(s,s.pokemon.filter(p=>!p.transport));if(p){s.pokemon.splice(s.pokemon.indexOf(p),1);log(s,`로켓단이 ${SPECIES[p.species].name}를 훔쳐갔어요! 순찰 상황과 경찰서 업그레이드를 확인해주세요.`,'warn','security');}s.rocket=null;}
    if(s.wild&&s.time>=s.wild.expires){log(s,`야생 ${SPECIES[s.wild.species].name}가 자연으로 돌아갔어요.`,'info','pokemon');s.wild=null;}
    if(s.time%40===0&&random(s)<0.55)inviteWild(s,pick(s,s.owned));
    if(s.time%DAY===0)daily(s);
    if(previousFood>0&&s.food===0)log(s,'먹이가 바닥났어요. 먹이를 보충해주세요.','warn','ecology');
    else if(previousFood>=3&&s.food<3)log(s,'먹이가 얼마 남지 않았어요. 알 생산·번식에 쓸 먹이를 보충해주세요.','warn','ecology');
    s.rating=parkSatisfaction(s);
  }return s;
}
export function serialize(world){return JSON.stringify(world);}
function migrateV1(w){
  if(!Array.isArray(w.parks)||w.parks.length<1||w.parks.length>4)throw new Error('이전 저장 목록이 올바르지 않아요.');
  for(const s of w.parks){
    if(s.version!==1||!Array.isArray(s.owned)||!s.owned.every(b=>BIOMES[b])||!Array.isArray(s.layout)||!Array.isArray(s.pokemon)||!Array.isArray(s.buildings)||!Array.isArray(s.logs))throw new Error('이전 지도 정보를 읽을 수 없어요.');
    const oldOwned=[...s.owned],oldLayout=[...s.layout],map=Object.fromEntries(oldOwned.map((b,i)=>[b,'plot-'+[0,1,4,5][i]]));
    s.layout=Array.from({length:12},(_,i)=>'plot-'+i);s.owned=oldOwned.map(b=>map[b]);s.terrains=Object.fromEntries(oldOwned.map(b=>[map[b],b]));
    for(const p of s.pokemon){p.biome=map[p.biome]||s.owned[0];const b=bounds(s,p.biome);p.x=b.x+1+p.id%5;p.y=b.y+1+p.id%3;}
    const used={};
    for(const b of s.buildings){const old=oldLayout[(b.y>=9?2:0)+(b.x>=14?1:0)],plot=map[old]||s.owned[0],box=bounds(s,plot),n=used[plot]||0;used[plot]=n+1;const spots=[];for(let y=0;y<6;y++)for(let x=0;x<7;x++)if(x!==3&&y!==4)spots.push([x,y]);const [x,y]=spots[n%spots.length];b.x=box.x+x;b.y=box.y+y;}
    if(s.wild)s.wild.biome=map[s.wild.biome]||s.owned[0];s.guests=[];s.version=2;
    Object.assign(s,{ticketPrice:40,income:{entry:Math.max(0,s.revenue-s.captures*30),tips:0,capture:s.captures*30},dayIncome:0,dayExpenses:0,lastSale:null,effects:[]});
    log(s,'지도를 12개 부지로 넓혔어요. 포켓몬·시설·자원은 보존하고, 기존 시설은 새 부지 안으로 재배치했어요.');
  }w.version=2;return w;
}
function migrateV2(w){
 if(!Array.isArray(w.parks)||w.parks.length<1||w.parks.length>4)throw new Error('이전 저장 목록이 올바르지 않아요.');
 for(const s of w.parks){
  if(s.version!==2||!Array.isArray(s.buildings)||!Array.isArray(s.pokemon)||!Array.isArray(s.owned)||!s.owned.length||!s.terrains||!Array.isArray(s.logs))throw new Error('이전 운영 정보를 읽을 수 없어요.');
  provideBuildings(s);s.staff=makeStaff(s);if(s.rocket){s.rocket.x=6;s.rocket.y=1;}s.ecosystems=Object.fromEntries(s.owned.map(plot=>[plot,makeEcosystem(terrain(s,plot))]));
  for(const p of s.pokemon){p.growth=0;p.nourishment=100;p.transport=false;}
  s.version=3;log(s,'기본 공공건물과 간호순·럭키·여경이 합류했어요. 기존 포켓몬과 자금은 그대로 유지했어요.','good');
 }w.version=3;return w;
}
function migrateV3(w){
 if(!Array.isArray(w.parks)||w.parks.length<1||w.parks.length>4)throw new Error('이전 저장 목록이 올바르지 않아요.');
 for(const s of w.parks){
  if(s.version!==3||!Array.isArray(s.pokemon))throw new Error('이전 탐사 정보를 읽을 수 없어요.');
  s.gear={boots:1,balls:1};s.items={lure:0,captureBall:0};s.explorationReport={met:null,result:'아직 결과가 없어요.',resultKind:'none'};for(const p of s.pokemon)p.level=Number.isInteger(p.level)?p.level:1;
  if(s.expedition){const old=s.expedition,e=createExpedition(old.biome,1);e.remaining=old.remaining;e.result=old.result;if(old.result!==null){e.phase='waiting';e.target=old.result;}s.expedition=e;}
  s.version=4;
 }w.version=4;return w;
}
function migrateV4(w){
 if(!Array.isArray(w.parks)||w.parks.length<1||w.parks.length>4)throw new Error('이전 저장 목록이 올바르지 않아요.');
 for(const s of w.parks){if(s.version!==4||!Array.isArray(s.logs)||!Number.isSafeInteger(s.time))throw new Error('이전 사건 기록을 읽을 수 없어요.');s.incomeWindow={since:s.time,sales:[]};s.logs=s.logs.filter(e=>e&&typeof e.text==='string').map(e=>({...e,category:eventCategory(e)})).filter(e=>EVENT_TYPES[e.category]).slice(0,120);s.version=VERSION;}
 w.version=VERSION;return w;
}
export function restore(text){
  let w=JSON.parse(text);if(w?.version===1)w=migrateV1(w);if(w?.version===2)w=migrateV2(w);if(w?.version===3)w=migrateV3(w);if(w?.version===4)w=migrateV4(w);if(w?.version!==VERSION||!Array.isArray(w.parks)||w.parks.length<1||w.parks.length>4)throw new Error('지원하지 않는 저장 데이터예요.');
  for(const s of w.parks){
    if(s.version!==VERSION||typeof s.id!=='string'||typeof s.name!=='string'||!BIOMES[s.background]||!Array.isArray(s.layout)||s.layout.length!==12||!s.layout.every((b,i)=>b==='plot-'+i)||!s.terrains||!Array.isArray(s.owned)||!s.owned.length||!s.owned.every(b=>s.layout.includes(b)&&BIOMES[s.terrains[b]])||new Set(s.owned).size!==s.owned.length)throw new Error('저장된 지도 정보가 올바르지 않아요.');
    for(const key of ['money','food','time','seed','serial','visitors','captures','revenue','rating','explorations'])if(!Number.isSafeInteger(s[key])||s[key]<0)throw new Error('저장된 수치가 올바르지 않아요.');
    if(![20,40,60].includes(s.ticketPrice)||!s.income||!['entry','tips','capture'].every(k=>Number.isSafeInteger(s.income[k])&&s.income[k]>=0)||![s.dayIncome,s.dayExpenses].every(n=>Number.isSafeInteger(n)&&n>=0))throw new Error('저장된 수익 정보가 올바르지 않아요.');
    if(!s.incomeWindow||!Number.isSafeInteger(s.incomeWindow.since)||s.incomeWindow.since<0||s.incomeWindow.since>s.time||!Array.isArray(s.incomeWindow.sales)||s.incomeWindow.sales.length>61||!s.incomeWindow.sales.every((a,i,list)=>Number.isSafeInteger(a.time)&&a.time>=s.incomeWindow.since&&a.time<=s.time&&Number.isSafeInteger(a.amount)&&a.amount>0&&(!i||list[i-1].time<a.time)))throw new Error('최근 수입 기록이 올바르지 않아요.');
    if(s.lastSale!==null&&(!s.lastSale||typeof s.lastSale.label!=='string'||!Number.isSafeInteger(s.lastSale.amount)||s.lastSale.amount<0||!Number.isFinite(s.lastSale.time)))throw new Error('최근 결제 정보가 올바르지 않아요.');
    for(const key of ['pokemon','buildings','guests','logs','known','rewards'])if(!Array.isArray(s[key]))throw new Error('저장된 목록이 올바르지 않아요.');
    if(s.logs.length>120||!s.logs.every(l=>l&&Number.isFinite(l.time)&&typeof l.text==='string'&&['info','good','warn'].includes(l.kind)&&EVENT_TYPES[l.category])||!s.rewards.every(i=>Number.isInteger(i)&&i>=0&&i<LEGACY_REWARD_COUNT)||new Set(s.rewards).size!==s.rewards.length)throw new Error('저장된 운영 기록이 올바르지 않아요.');
    if(!s.known.every(id=>SPECIES[id])||!s.pokemon.every(p=>SPECIES[p.species]&&s.owned.includes(p.biome)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isInteger(p.id)&&typeof p.injured==='boolean'&&Number.isFinite(p.mood)))throw new Error('저장된 포켓몬 정보가 올바르지 않아요.');
    if(s.egg&&(!SPECIES[s.egg.species]||!s.known.includes(s.egg.species)||!Number.isFinite(s.egg.remaining)))throw new Error('저장된 알 정보가 올바르지 않아요.');
    if(!s.gear||!['boots','balls'].every(k=>Number.isInteger(s.gear[k])&&s.gear[k]>=1&&s.gear[k]<=5)||!s.items||!['lure','captureBall'].every(k=>Number.isSafeInteger(s.items[k])&&s.items[k]>=0))throw new Error('탐사 장비·소모품 정보가 올바르지 않아요.');
    if(!s.explorationReport||typeof s.explorationReport.result!=='string'||!['none','caught','escaped'].includes(s.explorationReport.resultKind)||(s.explorationReport.met!==null&&(!SPECIES[s.explorationReport.met.species]||!Number.isInteger(s.explorationReport.met.level)||s.explorationReport.met.level<1||s.explorationReport.met.level>100||!BIOMES[s.explorationReport.met.biome]||!Number.isInteger(s.explorationReport.met.areaLevel))))throw new Error('탐사 결과 기록이 올바르지 않아요.');
    if(s.expedition){const e=s.expedition;if(!BIOMES[e.biome]||!Number.isInteger(e.level)||e.level<1||e.level>5||!['walk','encounter','throw','caught','escaped','waiting','return'].includes(e.phase)||!Number.isFinite(e.remaining)||e.remaining<0||(e.result!==null&&!SPECIES[e.result])||(e.target!==null&&!SPECIES[e.target])||!Number.isInteger(e.targetLevel)||e.targetLevel<1||e.targetLevel>100||!Number.isInteger(e.resultLevel)||e.resultLevel<1||e.resultLevel>100||!Number.isInteger(e.lureChecks)||e.lureChecks<0||e.lureChecks>3||typeof e.specialBall!=='boolean'||typeof e.returning!=='boolean'||typeof e.lastOutcome!=='string'||!Number.isSafeInteger(e.encounters)||e.encounters<0||!Number.isSafeInteger(e.caught)||e.caught<0||(e.phase==='waiting'&&e.result===null)||(['encounter','throw','caught','escaped'].includes(e.phase)&&e.target===null))throw new Error('저장된 탐사 정보가 올바르지 않아요.');}
    if(!s.buildings.every(b=>TOOLS[b.type]&&Number.isInteger(b.x)&&Number.isInteger(b.y)&&b.x>=0&&b.x<28&&b.y>=0&&b.y<18&&s.owned.includes(zoneAt(s,b.x,b.y))))throw new Error('저장된 시설 정보가 올바르지 않아요.');
    if(!PUBLIC.every(type=>s.buildings.filter(b=>b.type===type).length===1&&[1,2,3].includes(facilityLevel(s,type))))throw new Error('공공건물의 레벨 정보가 올바르지 않아요.');
    if(!s.ecosystems||!s.owned.every(plot=>s.ecosystems[plot]&&['plants','insects','aquatic'].every(k=>Number.isFinite(s.ecosystems[plot][k])&&s.ecosystems[plot][k]>=0&&s.ecosystems[plot][k]<=100)))throw new Error('생태계 정보가 올바르지 않아요.');
    if(!s.pokemon.every(p=>Number.isInteger(p.level)&&p.level>=1&&p.level<=100&&Number.isFinite(p.growth)&&p.growth>=0&&Number.isFinite(p.nourishment)&&p.nourishment>=0&&p.nourishment<=100&&typeof p.transport==='boolean'))throw new Error('포켓몬 성장 정보가 올바르지 않아요.');
    if(!Array.isArray(s.staff)||s.staff.length!==2||!['nurse','officer'].every(kind=>s.staff.filter(a=>a.kind===kind).length===1)||!s.staff.every(a=>Number.isInteger(a.x)&&Number.isInteger(a.y)&&a.x>=0&&a.x<28&&a.y>=0&&a.y<18&&s.owned.includes(zoneAt(s,a.x,a.y))&&['patrol','seeking','return','healing','investigating'].includes(a.state)&&Number.isFinite(a.wait)&&(a.carryId===null||s.pokemon.some(p=>p.id===a.carryId&&p.injured&&p.transport))))throw new Error('직원 활동 정보가 올바르지 않아요.');
    if(s.wild&&(!SPECIES[s.wild.species]||!s.owned.includes(s.wild.biome)||!Number.isFinite(s.wild.expires)))throw new Error('저장된 야생 방문 정보가 올바르지 않아요.');
    if(s.rocket&&(!Number.isFinite(s.rocket.started)||!Number.isFinite(s.rocket.deadline)||!Number.isFinite(s.rocket.x)||!Number.isFinite(s.rocket.y)))throw new Error('저장된 사건 정보가 올바르지 않아요.');
    // Guest animation is transient. Restart visits on resume rather than trusting saved paths.
    s.guests=[];s.effects=[];
    settleResidents(s);
  }
  if(new Set(w.parks.map(p=>p.id)).size!==w.parks.length||!w.parks.some(s=>s.id===w.activeId))throw new Error('사파리 선택 정보가 올바르지 않아요.');return w;
}
