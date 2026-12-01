import {PUBLIC,SPECIES,facilityLevel,facilityInterval,bounds,zoneAt} from './data.js';
import {humanCanEnter} from './navigation.js';

const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function makeStaff(s){
 const center=s.buildings.find(b=>b.type==='center'),police=s.buildings.find(b=>b.type==='police');
 return [{kind:'nurse',x:center.x,y:center.y,state:'patrol',targetId:null,carryId:null,wait:0,destination:null},{kind:'officer',x:police.x,y:police.y,state:'patrol',targetId:null,carryId:null,wait:0,destination:null}];
}
function walk(s,actor,to){
 if(actor.x===to.x&&actor.y===to.y)return true;
 const swimming=!humanCanEnter(s,actor.x,actor.y)||actor.state!=='patrol'&&!humanCanEnter(s,to.x,to.y);
 const queue=[{x:actor.x,y:actor.y}],key=p=>p.x+','+p.y,seen=new Map([[key(actor),null]]);let found=null;
 for(let i=0;i<queue.length;i++){
  const p=queue[i];if(p.x===to.x&&p.y===to.y){found=p;break;}
  for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy};if(!humanCanEnter(s,n.x,n.y,swimming)||seen.has(key(n)))continue;seen.set(key(n),p);queue.push(n);}
 }
 if(!found)return false;const path=[];for(let p=found;p;p=seen.get(key(p)))path.unshift(p);
 const next=path[Math.min(facilityLevel(s,actor.kind==='nurse'?'center':'police')>=3?2:1,path.length-1)];actor.x=next.x;actor.y=next.y;return actor.x===to.x&&actor.y===to.y;
}
function patrol(s,a,rng){
 a.state='patrol';a.targetId=null;
 if(a.wait>0){a.wait--;return;}
 if(a.destination&&!humanCanEnter(s,a.destination.x,a.destination.y))a.destination=null;
 if(!a.destination){const plot=s.owned[Math.floor(rng()*s.owned.length)],b=bounds(s,plot),spots=[];for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)if(humanCanEnter(s,x,y))spots.push({x,y});a.destination=spots[Math.floor(rng()*spots.length)];if(!a.destination)return;}
 if(walk(s,a,a.destination)){a.destination=null;a.wait=3;}
}
export function advanceStaff(s,{rng,notify,earn}){
 const nurse=s.staff.find(a=>a.kind==='nurse'),officer=s.staff.find(a=>a.kind==='officer'),center=s.buildings.find(b=>b.type==='center');
 if(nurse&&center){
  let patient=s.pokemon.find(p=>p.id===nurse.carryId);
  if(patient&&(!patient.injured||!patient.transport)){nurse.carryId=null;nurse.targetId=null;nurse.state='patrol';patient.transport=false;patient=null;}
  if(nurse.carryId!==null&&!patient){nurse.carryId=null;nurse.targetId=null;nurse.state='patrol';}
  if(patient){
   if(nurse.state==='healing'){
    if(--nurse.wait<=0){patient.injured=false;patient.transport=false;patient.mood=85;notify(`${SPECIES[patient.species].name} 치료 완료. 간호순·럭키가 서식지로 돌려보냈어요.`,'good');nurse.carryId=null;nurse.targetId=null;nurse.state='patrol';nurse.destination=null;}
   }else if(walk(s,nurse,center)){nurse.state='healing';nurse.wait=facilityInterval(s,'center');}
  }else{
   let target=s.pokemon.find(p=>p.id===nurse.targetId&&p.injured&&!p.transport);
   if(!target)target=s.pokemon.filter(p=>p.injured&&!p.transport).sort((a,b)=>distance(nurse,a)-distance(nurse,b))[0];
   if(target){if(nurse.targetId!==target.id)notify(`간호순·럭키가 부상당한 ${SPECIES[target.species].name}에게 출동했어요.`);nurse.state='seeking';nurse.targetId=target.id;nurse.destination=null;if(walk(s,nurse,target)){target.transport=true;nurse.carryId=target.id;nurse.state='return';notify(`${SPECIES[target.species].name}를 들것에 태워 센터로 이송해요.`);}}
   else patrol(s,nurse,rng);
  }
 }
 if(officer&&facilityLevel(s,'police')){
  const sight=[5,8,12][facilityLevel(s,'police')-1];
  const criminal=[...(s.rocket?[{id:'rocket',x:s.rocket.x,y:s.rocket.y}]:[]),...s.guests.filter(g=>g.offense)].filter(g=>g.id===officer.targetId||distance(officer,g)<=sight).sort((a,b)=>(a.id==='rocket'?-1:b.id==='rocket'?1:distance(officer,a)-distance(officer,b)))[0];
  if(criminal){
   if(officer.targetId!==criminal.id){officer.targetId=criminal.id;officer.wait=facilityInterval(s,'police');notify(criminal.id==='rocket'?'여경이 로켓단을 발견하고 추적해요.':'여경이 무법 손님을 발견하고 현장으로 출동해요.','info','security');}
   officer.state='investigating';officer.destination=null;
   if(walk(s,officer,criminal)&&--officer.wait<=0){
    if(criminal.id==='rocket'){s.rocket=null;notify('여경이 현장에서 로켓단을 퇴치했어요.','good','security');}
    else{if(criminal.offense==='trespass')earn(s,s.ticketPrice,'entry',criminal.x,criminal.y,'미납 입장료');criminal.offense=null;notify('여경이 무법 행위를 제지했어요.','good','security');}
    officer.targetId=null;officer.state='patrol';officer.wait=0;
   }
  }else{officer.wait=0;patrol(s,officer,rng);}
 }
}
