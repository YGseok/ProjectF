import {BIOMES,SPECIES,EVOLUTIONS} from './data.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const ITEMS={lure:{name:'유인향',cost:120},captureBall:{name:'특수 포획볼',cost:150}};
export function gearCost(s,kind){return s.gear[kind]>=5?null:(kind==='boots'?200:250)*s.gear[kind];}
export function encounterChance(s,e){return clamp(.35+(s.gear.boots-1)*.1+(e.lureChecks>0?.25:0),.1,.95);}
export function rareChance(level){return .02+(level-1)*.06;}
export function captureChance(s,e,rare=false){return clamp(.75+(s.gear.balls-1)*.08-(e.level-1)*.11-(rare?.2:0)+(e.specialBall?.25:0),.08,.95);}
export function createExpedition(biome,level){return {biome,level,phase:'walk',remaining:6,target:null,targetLevel:1,result:null,resultLevel:1,lureChecks:0,specialBall:false,returning:false,encounters:0,caught:0,lastOutcome:'탐사를 시작했어요.'};}
function evolutionStage(id){const parent=Object.keys(EVOLUTIONS).find(p=>EVOLUTIONS[p].to===Number(id));return parent?1+evolutionStage(Number(parent)):0;}
function choosePokemon(e,rng){
 const rare=rng()<rareChance(e.level),limit=e.level>=4?2:e.level>=2?1:0;
 let pool=Object.entries(SPECIES).filter(([id,p])=>p.likes.includes(e.biome)&&p.rare===rare&&(p.rare||evolutionStage(id)<=limit));
 if(!pool.length)pool=Object.entries(SPECIES).filter(([id,p])=>p.likes.includes(e.biome)&&!p.rare&&evolutionStage(id)<=limit);
 return Number(pool[Math.floor(rng()*pool.length)][0]);
}
export function advanceExpedition(s,{rng,receive,notify}){
 const e=s.expedition;if(!e)return;
 if(e.phase==='waiting'){
  if(receive(e.result,e.resultLevel)){e.caught++;e.lastOutcome=`${SPECIES[e.result].name}가 사파리에 합류했어요!`;notify(e.lastOutcome,'good');e.result=null;if(e.returning){s.expedition=null;notify('탐사대가 사파리로 돌아왔어요.');return;}e.phase='caught';e.remaining=4;}return;
 }
 if(--e.remaining>0)return;
 if(e.phase==='walk'){
  const chance=encounterChance(s,e);if(e.lureChecks>0)e.lureChecks--;
  if(rng()>=chance){e.remaining=6;e.lastOutcome=e.biome==='water'?'흔적을 따라 계속 수영하는 중…':'흔적을 따라 계속 걷는 중…';return;}
  e.target=choosePokemon(e,rng);e.targetLevel=e.level*5+Math.floor(rng()*5);e.encounters++;e.phase='encounter';e.remaining=3;e.lastOutcome=`Lv.${e.targetLevel} ${SPECIES[e.target].name} 조우!`;s.explorationReport.met={species:e.target,level:e.targetLevel,biome:e.biome,areaLevel:e.level};
  if(SPECIES[e.target].rare)notify(`희귀 포켓몬 조우: Lv.${e.targetLevel} ${SPECIES[e.target].name}`,'good');
 }else if(e.phase==='encounter'){e.phase='throw';e.remaining=3;e.lastOutcome='포획볼을 던졌어요!';
 }else if(e.phase==='throw'){
  const caught=rng()<captureChance(s,e,SPECIES[e.target].rare);e.specialBall=false;
  if(caught){e.result=e.target;e.resultLevel=e.targetLevel;e.lastOutcome=`${SPECIES[e.target].name} 포획 성공!`;s.explorationReport.result=`${SPECIES[e.target].name} 포획 성공`;s.explorationReport.resultKind='caught';notify(`탐사 포획 성공: Lv.${e.targetLevel} ${SPECIES[e.target].name}`,'good');if(receive(e.result,e.resultLevel)){e.caught++;e.result=null;e.phase='caught';e.remaining=4;}else{e.phase='waiting';e.remaining=0;notify(`${SPECIES[e.target].name}를 보호 중이에요. 합류할 서식 공간이 부족해요.`,'warn');}}
  else{e.phase='escaped';e.remaining=4;e.lastOutcome=`${SPECIES[e.target].name}가 달아났어요. 다음 기회를 찾아요.`;s.explorationReport.result=`${SPECIES[e.target].name} 포획 실패 · 도주`;s.explorationReport.resultKind='escaped';notify(`탐사 포획 실패: Lv.${e.targetLevel} ${SPECIES[e.target].name} 도주.`);}
 }else if(e.phase==='caught'||e.phase==='escaped'){e.phase='walk';e.target=null;e.remaining=6;
 }else if(e.phase==='return'){s.expedition=null;notify('탐사대가 사파리로 돌아왔어요.');}
}
