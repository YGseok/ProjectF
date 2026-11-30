import { VERSION, DAY, BIOMES, SPECIES, TOOLS, PUBLIC, MISSIONS, has, zoneAt, bounds, road, terrain, plotName } from './data.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
function pick(s,list){return list[Math.floor(random(s)*list.length)];}
export function log(s,text,kind='info'){s.logs.unshift({time:s.time,text,kind});s.logs.length=Math.min(s.logs.length,40);}
function earn(s,amount,type,x,y,label){
  s.money+=amount;s.revenue+=amount;s.income[type]+=amount;s.dayIncome+=amount;s.lastSale={time:s.time,amount,label};
  s.effects.push({x,y,amount,label,start:s.time,end:s.time+5});s.effects=s.effects.slice(-12);
}
function spend(s,amount){s.money-=amount;s.dayExpenses+=amount;}
export function createPark(name='나의 사파리',background='forest',seed=Date.now()>>>0){
  if(!BIOMES[background])background='forest';
  const s={version:VERSION,id:'park-'+seed+'-'+Math.random().toString(36).slice(2,6),name:name.trim().slice(0,24)||'나의 사파리',background,layout:Array.from({length:12},(_,i)=>'plot-'+i),terrains:{'plot-0':background},owned:['plot-0'],money:1800,food:16,time:0,seed,serial:1,pokemon:[],buildings:[],guests:[],visitors:0,captures:0,revenue:0,rating:75,logs:[],known:[],egg:null,eggWait:'',expedition:null,explorations:0,rocket:null,wild:null,wildEnabled:true,rewards:[],lastReport:null};
  Object.assign(s,{ticketPrice:40,income:{entry:0,tips:0,capture:0},dayIncome:0,dayExpenses:0,lastSale:null,effects:[]});
  const first={forest:1,swamp:1,coast:7,mountain:4}[background];
  for(const id of [first,first,first,25,25,25])addPokemon(s,id,'plot-0');
  log(s,'사파리 개장! 먼저 위의 「나무 선택」을 누르고 노란 칸에 나무를 심어보세요.','good');
  return s;
}
export function population(s,biome){return s.pokemon.filter(p=>!biome||p.biome===biome);}
export function capacity(s,biome){return 10+s.buildings.filter(b=>zoneAt(s,b.x,b.y)===biome&&['tree','pond','feeder'].includes(b.type)).length*2;}
export function ecology(s,biome){
  const ps=population(s,biome), matched=ps.filter(p=>SPECIES[p.species].likes.includes(terrain(s,biome))).length;
  const decor=s.buildings.filter(b=>zoneAt(s,b.x,b.y)===biome).reduce((a,b)=>a+({tree:6,pond:8,feeder:8}[b.type]||0),0);
  return Math.round(clamp(55+Math.min(20,matched*4)+Math.min(9,new Set(ps.map(p=>p.species)).size*3)+Math.min(24,decor)-Math.max(0,ps.length-capacity(s,biome))*8-(s.food===0?25:0),0,100));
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
  const b=bounds(s,home);
  const p={id:s.serial++,species:Number(id),biome:home,x:b.x+1+Math.floor(random(s)*5),y:b.y+1+Math.floor(random(s)*3),injured:false,mood:85};
  s.pokemon.push(p);if(!s.known.includes(Number(id)))s.known.push(Number(id));return p;
}
export function capture(s,id){
  if(!canCapture(s,id))return false;
  const p=s.pokemon.find(p=>p.species===Number(id)&&!p.injured);s.pokemon.splice(s.pokemon.indexOf(p),1);
  earn(s,30,'capture',p.x,p.y,'포획 성공');s.captures++;log(s,`${SPECIES[id].name}가 손님과 새 보금자리로 떠났어요. +30`,'good');return true;
}
export function action(s,type,args={}){
  const fail=message=>({ok:false,message});
  if(type==='build'){
    const {tool,x,y}=args,t=TOOLS[tool];
    if(!t||!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=28||y<0||y>=18)return fail('지도를 클릭해주세요.');
    if(!s.owned.includes(zoneAt(s,x,y)))return fail('먼저 이 부지를 구매해주세요.');
    if(s.buildings.some(b=>b.x===x&&b.y===y)||road(s,x,y))return fail('다른 빈 땅에 설치해주세요. 기존 산책로는 비워두세요.');
    if(PUBLIC.includes(tool)&&has(s,tool))return fail('이 사파리에 이미 있는 공공시설이에요.');
    if(s.money<t.cost)return fail('자금이 부족해요. 손님 수익을 기다려주세요.');
    spend(s,t.cost);s.buildings.push({type:tool,x,y});log(s,`${TOOLS[tool].name} 건설 완료. −${t.cost}`,'good');
  }else if(type==='expand'){
    if(!canExpand(s,args.biome))return fail('보유 부지와 맞닿은 구역부터 확장할 수 있어요.');
    if(!BIOMES[args.terrain])return fail('새 부지의 환경을 골라주세요.');
    const cost=expansionCost(s);if(s.money<cost)return fail(`확장에 ${cost}이 필요해요.`);
    spend(s,cost);s.owned.push(args.biome);s.terrains[args.biome]=args.terrain;log(s,`${plotName(s,args.biome)} 개방! 원하는 포켓몬을 배치해보세요.`,'good');
  }else if(type==='food'){
    if(s.money<80)return fail('먹이 10개 구매에 80이 필요해요.');spend(s,80);s.food+=10;log(s,'먹이 10개를 보충했어요. −80');
  }else if(type==='egg'){
    if(!has(s,'bill'))return fail('이수재의 집을 먼저 건설해주세요.');
    if(args.species===null){s.egg=null;s.eggWait='';return {ok:true,message:'알 생산을 중지했어요.'};}
    if(!s.known.includes(Number(args.species)))return fail('한 번 획득한 종의 알만 재생산할 수 있어요.');
    s.egg={species:Number(args.species),remaining:24};s.eggWait='';log(s,`${SPECIES[args.species].name} 알 반복 생산을 시작했어요.`);
  }else if(type==='explore'){
    if(s.expedition)return fail('탐사대가 이미 활동 중이에요.');
    if(!BIOMES[args.biome])return fail('탐사 목적지를 골라주세요.');
    if(s.money<150)return fail('탐사비 150이 필요해요.');
    spend(s,150);s.expedition={biome:args.biome,remaining:30,result:null};log(s,`${BIOMES[args.biome].name} 탐사 출발. 30초 뒤 귀환해요.`);
  }else if(type==='move'){
    const p=s.pokemon.find(p=>p.id===Number(args.id));if(!p||!s.owned.includes(args.biome))return fail('개체와 보유 구역을 확인해주세요.');
    if(p.biome===args.biome)return fail('이미 이 구역에서 살고 있어요.');
    if(population(s,args.biome).length>=capacity(s,args.biome))return fail('이 구역의 수용량이 가득 찼어요.');
    const b=bounds(s,args.biome);p.biome=args.biome;p.x=b.x+2;p.y=b.y+2;log(s,`${SPECIES[p.species].name}를 ${plotName(s,args.biome)} 구역으로 옮겼어요.`);
  }else if(type==='rescue'){
    if(!s.rocket)return fail('현재 로켓단이 없어요.');if(s.money<120)return fail('긴급 출동에 120이 필요해요.');
    spend(s,120);s.rocket=null;log(s,'긴급 출동으로 로켓단을 쫓아냈어요. −120','good');
  }else if(type==='heal'){
    const p=s.pokemon.find(p=>p.injured);if(!p)return fail('모두 건강해요.');if(s.money<60)return fail('응급 치료에 60이 필요해요.');
    spend(s,60);p.injured=false;p.mood=85;log(s,`${SPECIES[p.species].name} 응급 치료 완료. −60`,'good');
  }else if(type==='wild'){
    if(!s.wild)return fail('지금은 방문한 야생 포켓몬이 없어요.');
    if(args.accept){const p=addPokemon(s,s.wild.species,s.wild.biome);if(!p)return fail('빈 서식 공간이 필요해요. 부지를 확장하거나 환경 시설을 추가해주세요.');log(s,`야생 ${SPECIES[s.wild.species].name}를 새 식구로 맞이했어요.`,'good');}
    else log(s,`야생 ${SPECIES[s.wild.species].name}를 자연으로 돌려보냈어요.`);
    s.wild=null;
  }else if(type==='ticket'){
    if(![20,40,60].includes(args.price))return fail('입장료는 20·40·60 중에서 선택해주세요.');
    s.ticketPrice=args.price;log(s,`입장료를 ${args.price}으로 바꿨어요. 가격과 만족도가 방문 수에 영향을 줘요.`);
  }else if(type==='aid'){
    if(s.money>=150||s.pokemon.some(p=>!p.injured))return fail('회복 지원은 자금과 건강한 개체가 모두 부족할 때 받을 수 있어요.');
    s.money+=300;log(s,'사파리 회복 지원금 +300. 치료나 탐사로 다시 시작해보세요.','good');
  }else if(type==='wild-toggle'){s.wildEnabled=!s.wildEnabled;
  }else return fail('지원하지 않는 작업이에요.');
  claimRewards(s);return {ok:true,message:'완료했어요.'};
}
function claimRewards(s){for(let i=0;i<MISSIONS.length;i++){if(!s.rewards.includes(i)&&MISSIONS[i].done(s)){s.rewards.push(i);s.money+=150;log(s,`목표 달성: ${MISSIONS[i].name}! 보상 +150`,'good');}}}
function route(s,from,to){
  const key=p=>p.x+','+p.y,queue=[from],prev=new Map([[key(from),null]]);let found=false;
  for(let i=0;i<queue.length;i++){const p=queue[i];if(p.x===to.x&&p.y===to.y){found=true;break;}for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy};if(n.x>=0&&n.x<28&&n.y>=0&&n.y<18&&road(s,n.x,n.y)&&!prev.has(key(n))){prev.set(key(n),p);queue.push(n);}}}
  if(!found)return [from];const path=[];for(let p=to;p;p=prev.get(key(p)))path.unshift(p);return path;
}
function spawnGuest(s){
  const valid=s.pokemon.filter(p=>!p.injured);if(!valid.length||s.guests.length>=18)return;
  if(random(s)>clamp(s.rating/100*40/s.ticketPrice+.15,.15,1))return;
  const free=random(s)<(has(s,'police')?0.015:0.12);s.visitors++;
  if(!free)earn(s,s.ticketPrice,'entry',3,4,'입장료');else log(s,'요금을 내지 않고 들어온 손님이 있어요. 경찰서가 범죄율을 낮춰줘요.','warn');
  const target=pick(s,valid),b=bounds(s,target.biome),to={x:b.x+3,y:Math.min(b.y+4,Math.max(b.y+1,target.y))};
  s.guests.push({id:s.serial++,x:3,y:4,path:route(s,{x:3,y:4},to),step:0,phase:'walk',wait:0,species:target.species,plot:target.biome,paid:!free,color:Math.floor(random(s)*5)});
}
function stepGuests(s){
  for(const g of s.guests){
    if(g.phase==='walk'||g.phase==='exit'){
      const next=g.path[++g.step];if(next){g.x=next.x;g.y=next.y;}else if(g.phase==='exit')g.phase='gone';else{g.phase='view';g.wait=4;}
    }else if(g.phase==='view'&&--g.wait<=0){
      if(g.paid&&s.pokemon.some(p=>p.species===g.species&&!p.injured)&&ecology(s,g.plot)>=70)earn(s,Math.max(1,Math.round((s.rating-50)/5)),'tips',g.x,g.y,'관람 만족');
      if(random(s)<0.4)capture(s,g.species);
      if(random(s)<(has(s,'police')?0.005:0.045)){const p=pick(s,s.pokemon.filter(p=>!p.injured));if(p){p.injured=true;log(s,`${SPECIES[p.species].name}가 손님의 장난으로 다쳤어요.`,'warn');}}
      g.phase='exit';g.step=0;g.path=route(s,{x:g.x,y:g.y},{x:3,y:4});
    }
  }s.guests=s.guests.filter(g=>g.phase!=='gone');
}
export function inviteWild(s,biome){
  if(s.wild||!s.wildEnabled||!s.owned.includes(biome)||ecology(s,biome)<70)return false;
  const candidates=Object.entries(SPECIES).filter(([,p])=>p.likes.includes(terrain(s,biome))&&(!p.rare||random(s)<0.04)).map(([id])=>Number(id));
  s.wild={species:pick(s,candidates),biome,expires:s.time+40};log(s,`생태계에 이끌린 야생 ${SPECIES[s.wild.species].name}가 찾아왔어요. 입주 여부를 선택해주세요.`,'good');return true;
}
export function startRocket(s){if(s.rocket||!s.pokemon.length)return false;s.rocket={started:s.time,deadline:s.time+20};log(s,'로켓단이 침입했어요! 20초 안에 대응하지 않으면 포켓몬을 훔쳐가요.','warn');return true;}
function daily(s){
  const cost=s.pokemon.length*5+s.buildings.filter(b=>PUBLIC.includes(b.type)).length*15,paid=Math.min(s.money,cost);
  spend(s,paid);const foodNeed=Math.max(1,Math.ceil(s.pokemon.length/4));s.food=Math.max(0,s.food-foodNeed);
  let births=0;
  for(const b of s.owned){
    const ps=population(s,b),eco=ecology(s,b);
    for(const p of ps){p.mood=clamp(p.mood+(eco>=70?8:-12),0,100);if(!p.injured&&p.mood<35&&random(s)<0.35){p.injured=true;log(s,`${SPECIES[p.species].name}가 불만과 환경 스트레스로 다쳤어요.`,'warn');}}
    for(const id of new Set(ps.map(p=>p.species))){
      if(ps.filter(p=>p.species===id&&!p.injured).length>=2&&count(s,id)<6&&eco>=65&&s.food>=2&&population(s,b).length<capacity(s,b)){addPokemon(s,id,b);s.food-=2;births++;log(s,`${SPECIES[id].name}의 자연 번식으로 새 개체가 태어났어요.`,'good');}
    }
  }
  s.lastReport={day:Math.floor(s.time/DAY),income:s.dayIncome,expenses:s.dayExpenses,cost:paid,births};log(s,`${Math.floor(s.time/DAY)}일차 결산 · 매출 +${s.dayIncome}, 유지비 −${paid}, 자연 번식 ${births}마리`);s.dayIncome=0;s.dayExpenses=0;
}
export function step(s,seconds=1){
  for(let i=0;i<seconds;i++){
    s.time++;
    s.effects=s.effects.filter(e=>e.end>s.time);
    if(s.time%4===0)spawnGuest(s);stepGuests(s);
    if(s.time%8===0)for(const p of s.pokemon){const b=bounds(s,p.biome);p.x=clamp(p.x+Math.floor(random(s)*3)-1,b.x+1,b.x+5);p.y=clamp(p.y+Math.floor(random(s)*3)-1,b.y+1,b.y+4);}
    if(s.egg&&has(s,'bill')){
      const id=s.egg.species,cost=SPECIES[id].fee;
      s.eggWait=s.money<cost?'자금 부족':s.food<2?'먹이 부족':!findHome(s,id)?'서식 공간 부족':'';
      if(!s.eggWait&&--s.egg.remaining<=0){addPokemon(s,id);spend(s,cost);s.food-=2;s.egg.remaining=24;log(s,`${SPECIES[id].name} 알이 부화했어요. −${cost}, 먹이 −2`,'good');}
    }
    if(s.expedition){
      const e=s.expedition;if(e.remaining>0)e.remaining--;
      if(e.remaining===0){
        if(e.result===null){const candidates=Object.entries(SPECIES).filter(([,p])=>p.likes.includes(e.biome)&&!p.rare).map(([id])=>Number(id));e.result=random(s)<0.12?pick(s,e.biome==='mountain'||e.biome==='coast'?[144,151]:[151]):pick(s,candidates);}
        if(addPokemon(s,e.result)){s.explorations++;log(s,`탐사대 귀환! ${SPECIES[e.result].name}를 데려왔어요.`,'good');s.expedition=null;}
      }
    }
    if(has(s,'center')&&s.time%8===0){const p=s.pokemon.find(p=>p.injured);if(p){p.injured=false;p.mood=85;log(s,`${SPECIES[p.species].name}가 센터에서 치료를 마쳤어요.`,'good');}}
    if(s.time%75===0&&random(s)<0.65)startRocket(s);
    if(s.rocket){
      if(has(s,'police')&&s.time-s.rocket.started>=5){s.rocket=null;log(s,'경찰이 로켓단을 퇴치했어요. 포켓몬은 무사해요.','good');}
      else if(s.time>=s.rocket.deadline){const p=pick(s,s.pokemon);if(p){s.pokemon.splice(s.pokemon.indexOf(p),1);log(s,`로켓단이 ${SPECIES[p.species].name}를 훔쳐갔어요! 경찰서로 다음 침입에 대비하세요.`,'warn');}s.rocket=null;}
    }
    if(s.wild&&s.time>=s.wild.expires){log(s,`야생 ${SPECIES[s.wild.species].name}가 자연으로 돌아갔어요.`);s.wild=null;}
    if(s.time%40===0&&random(s)<0.55)inviteWild(s,pick(s,s.owned));
    if(s.time%DAY===0)daily(s);
    const avg=s.owned.reduce((n,b)=>n+ecology(s,b),0)/s.owned.length;
    s.rating=Math.round(clamp(40+avg*.4+new Set(s.pokemon.filter(p=>!p.injured).map(p=>p.species)).size*3+s.pokemon.filter(p=>SPECIES[p.species].rare&&!p.injured).length*2,0,100));
    claimRewards(s);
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
    if(s.wild)s.wild.biome=map[s.wild.biome]||s.owned[0];s.guests=[];s.version=VERSION;
    Object.assign(s,{ticketPrice:40,income:{entry:Math.max(0,s.revenue-s.captures*30),tips:0,capture:s.captures*30},dayIncome:0,dayExpenses:0,lastSale:null,effects:[]});
    log(s,'지도를 12개 부지로 넓혔어요. 포켓몬·시설·자원은 보존하고, 기존 시설은 새 부지 안으로 재배치했어요.');
  }w.version=VERSION;return w;
}
export function restore(text){
  let w=JSON.parse(text);if(w?.version===1)w=migrateV1(w);if(w?.version!==VERSION||!Array.isArray(w.parks)||w.parks.length<1||w.parks.length>4)throw new Error('지원하지 않는 저장 데이터예요.');
  for(const s of w.parks){
    if(s.version!==VERSION||typeof s.id!=='string'||typeof s.name!=='string'||!BIOMES[s.background]||!Array.isArray(s.layout)||s.layout.length!==12||!s.layout.every((b,i)=>b==='plot-'+i)||!s.terrains||!Array.isArray(s.owned)||!s.owned.length||!s.owned.every(b=>s.layout.includes(b)&&BIOMES[s.terrains[b]])||new Set(s.owned).size!==s.owned.length)throw new Error('저장된 지도 정보가 올바르지 않아요.');
    for(const key of ['money','food','time','seed','serial','visitors','captures','revenue','rating','explorations'])if(!Number.isSafeInteger(s[key])||s[key]<0)throw new Error('저장된 수치가 올바르지 않아요.');
    if(![20,40,60].includes(s.ticketPrice)||!s.income||!['entry','tips','capture'].every(k=>Number.isSafeInteger(s.income[k])&&s.income[k]>=0)||![s.dayIncome,s.dayExpenses].every(n=>Number.isSafeInteger(n)&&n>=0))throw new Error('저장된 수익 정보가 올바르지 않아요.');
    if(s.lastSale!==null&&(!s.lastSale||typeof s.lastSale.label!=='string'||!Number.isSafeInteger(s.lastSale.amount)||s.lastSale.amount<0||!Number.isFinite(s.lastSale.time)))throw new Error('최근 결제 정보가 올바르지 않아요.');
    for(const key of ['pokemon','buildings','guests','logs','known','rewards'])if(!Array.isArray(s[key]))throw new Error('저장된 목록이 올바르지 않아요.');
    if(!s.logs.every(l=>l&&Number.isFinite(l.time)&&typeof l.text==='string'&&['info','good','warn'].includes(l.kind))||!s.rewards.every(i=>Number.isInteger(i)&&i>=0&&i<MISSIONS.length)||new Set(s.rewards).size!==s.rewards.length)throw new Error('저장된 운영 기록이 올바르지 않아요.');
    if(!s.known.every(id=>SPECIES[id])||!s.pokemon.every(p=>SPECIES[p.species]&&s.owned.includes(p.biome)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isInteger(p.id)&&typeof p.injured==='boolean'&&Number.isFinite(p.mood)))throw new Error('저장된 포켓몬 정보가 올바르지 않아요.');
    if(s.egg&&(!SPECIES[s.egg.species]||!s.known.includes(s.egg.species)||!Number.isFinite(s.egg.remaining)))throw new Error('저장된 알 정보가 올바르지 않아요.');
    if(s.expedition&&(!BIOMES[s.expedition.biome]||!Number.isFinite(s.expedition.remaining)||(s.expedition.result!==null&&!SPECIES[s.expedition.result])))throw new Error('저장된 탐사 정보가 올바르지 않아요.');
    if(!s.buildings.every(b=>TOOLS[b.type]&&Number.isInteger(b.x)&&Number.isInteger(b.y)&&b.x>=0&&b.x<28&&b.y>=0&&b.y<18&&s.owned.includes(zoneAt(s,b.x,b.y))))throw new Error('저장된 시설 정보가 올바르지 않아요.');
    if(s.wild&&(!SPECIES[s.wild.species]||!s.owned.includes(s.wild.biome)||!Number.isFinite(s.wild.expires)))throw new Error('저장된 야생 방문 정보가 올바르지 않아요.');
    if(s.rocket&&(!Number.isFinite(s.rocket.started)||!Number.isFinite(s.rocket.deadline)))throw new Error('저장된 사건 정보가 올바르지 않아요.');
    // Guest animation is transient. Restart visits on resume rather than trusting saved paths.
    s.guests=[];s.effects=[];
  }
  if(new Set(w.parks.map(p=>p.id)).size!==w.parks.length||!w.parks.some(s=>s.id===w.activeId))throw new Error('사파리 선택 정보가 올바르지 않아요.');return w;
}
