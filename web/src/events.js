export const EVENT_TYPES={
 pokemon:{name:'포켓몬',icon:'pokemon'},
 health:{name:'돌봄',icon:'health'},
 security:{name:'치안',icon:'security'},
 exploration:{name:'탐사',icon:'exploration'},
 ecology:{name:'환경·먹이',icon:'plants'},
 park:{name:'운영',icon:'park'}
};
// Only old saves need text classification; all new events carry an explicit category.
export function eventCategory(e){
 if(e.category)return e.category;
 if(/결산|먹이 10개|1개 구매|입장료를/.test(e.text))return 'routine';
 if(/로켓단|여경|무법|요금을 내지/.test(e.text))return 'security';
 if(/다쳤|간호순|럭키|치료|이송/.test(e.text))return 'health';
 if(/탐사/.test(e.text))return 'exploration';
 if(/부화|번식|진화|야생|보금자리로 떠/.test(e.text))return 'pokemon';
 return 'park';
}
export function timelineEvents(s,filter='all'){
 return s.logs.filter(e=>{const category=eventCategory(e);return !!EVENT_TYPES[category]&&(filter==='all'||filter==='attention'&&e.kind==='warn'||category===filter);});
}
export function recordSale(s,amount){
 const w=s.incomeWindow,last=w.sales.at(-1);
 if(last?.time===s.time)last.amount+=amount;else w.sales.push({time:s.time,amount});
 trimSales(s);
}
export function trimSales(s){s.incomeWindow.sales=s.incomeWindow.sales.filter(a=>a.time>s.time-60);}
export function incomeRates(s){
 const w=s.incomeWindow,elapsed=Math.min(60,Math.max(0,s.time-w.since)),income=w.sales.filter(a=>a.time>s.time-60).reduce((n,a)=>n+a.amount,0);
 return {perSecond:income/Math.max(1,elapsed),perMinute:income/Math.max(1,elapsed)*60,elapsed,income};
}
