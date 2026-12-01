export const VERSION = 4;
export const COLS = 28, ROWS = 18, TILE = 32, DAY = 120;
export const BIOMES = {
  forest: {name:'숲', color:'#90b86a', dark:'#436e48', icon:'♣', description:'나무 사이를 누비는 포켓몬의 보금자리'},
  swamp: {name:'늪', color:'#8caa87', dark:'#4b7362', icon:'≋', description:'물과 풀숲이 어우러진 촉촉한 습지'},
  coast: {name:'바닷가', color:'#e3d18f', dark:'#438f9c', icon:'≈', description:'잔잔한 물결과 모래사장이 있는 해안'},
  water: {name:'수상', color:'#388fa5', dark:'#1a5e79', icon:'💧', description:'모래사장 없이 물로 채운 수상 서식지'},
  mountain: {name:'산', color:'#b3b095', dark:'#747d72', icon:'▲', description:'바위와 높은 지형이 이어지는 산기슭'}
};
export const SPECIES = {
  1: {name:'이상해씨', file:'001-bulbasaur.png', type:'풀·독', likes:['forest','swamp'], fee:90, rare:false},
  2: {name:'이상해풀', file:'002-ivysaur.png', type:'풀·독', likes:['forest','swamp'], fee:120, rare:false},
  3: {name:'이상해꽃', file:'003-venusaur.png', type:'풀·독', likes:['forest','swamp'], fee:180, rare:false},
  4: {name:'파이리', file:'004-charmander.png', type:'불꽃', likes:['mountain'], fee:90, rare:false},
  5: {name:'리자드', file:'005-charmeleon.png', type:'불꽃', likes:['mountain'], fee:120, rare:false},
  6: {name:'리자몽', file:'006-charizard.png', type:'불꽃·비행', likes:['mountain'], fee:180, rare:false},
  7: {name:'꼬부기', file:'007-squirtle.png', type:'물', likes:['coast','swamp'], fee:90, rare:false},
  8: {name:'어니부기', file:'008-wartortle.png', type:'물', likes:['coast','swamp','water'], fee:120, rare:false},
  9: {name:'거북왕', file:'009-blastoise.png', type:'물', likes:['coast','swamp','water'], fee:180, rare:false},
  10: {name:'캐터피', file:'010-caterpie.png', type:'벌레', likes:['forest','swamp'], fee:60, rare:false},
  11: {name:'단데기', file:'011-metapod.png', type:'벌레', likes:['forest','swamp'], fee:80, rare:false},
  12: {name:'버터플', file:'012-butterfree.png', type:'벌레·비행', likes:['forest','swamp'], fee:120, rare:false},
  16: {name:'구구', file:'016-pidgey.png', type:'노말·비행', likes:['forest','mountain'], fee:70, rare:false},
  17: {name:'피죤', file:'017-pidgeotto.png', type:'노말·비행', likes:['forest','mountain'], fee:110, rare:false},
  18: {name:'피죤투', file:'018-pidgeot.png', type:'노말·비행', likes:['forest','mountain'], fee:160, rare:false},
  25: {name:'피카츄', file:'025-pikachu.png', type:'전기', likes:['forest','mountain'], fee:110, rare:false},
  26: {name:'라이츄', file:'026-raichu.png', type:'전기', likes:['forest','mountain'], fee:160, rare:false},
  113: {name:'럭키', file:'113-chansey.png', type:'노말', likes:['forest','swamp'], fee:180, rare:false},
  129: {name:'잉어킹', file:'129-magikarp.png', type:'물', likes:['coast','swamp','water'], fee:60, rare:false},
  130: {name:'갸라도스', file:'130-gyarados.png', type:'물·비행', likes:['coast','water'], fee:200, rare:false},
  144: {name:'프리져', file:'144-articuno.png', type:'얼음·비행', likes:['mountain','coast'], fee:300, rare:true},
  151: {name:'뮤', file:'151-mew.png', type:'에스퍼', likes:['forest','swamp','coast','mountain'], fee:300, rare:true}
};
SPECIES[7].likes.push('water');SPECIES[144].likes.push('water');SPECIES[151].likes.push('water');
export const EVOLUTIONS = {
  1:{to:2,growth:60},2:{to:3,growth:120},4:{to:5,growth:60},5:{to:6,growth:120},
  7:{to:8,growth:60},8:{to:9,growth:120},10:{to:11,growth:30},11:{to:12,growth:45},
  16:{to:17,growth:60},17:{to:18,growth:120},25:{to:26,growth:0,cost:200,item:'천둥의돌'},129:{to:130,growth:120}
};
export const TOOLS = {
  path:{name:'산책로', cost:20, icon:'┄', description:'손님이 걸어 다니는 길'},
  tree:{name:'나무', cost:60, icon:'♣', description:'생태 +6 · 수용량 +2'},
  pond:{name:'작은 연못', cost:80, icon:'≈', description:'생태 +8 · 수용량 +2'},
  feeder:{name:'먹이 시설', cost:100, icon:'▣', description:'생태 +8 · 수용량 +2'},
  bill:{name:'이수재의 집', cost:300, icon:'⌂', description:'획득한 알을 선택해 반복 생산'},
  police:{name:'경찰서', cost:260, icon:'★', description:'범죄 예방 · 로켓단 자동 퇴치'},
  center:{name:'포켓몬 센터', cost:240, icon:'✚', description:'부상 개체를 자동 치료'}
};
export const PUBLIC = ['bill','police','center'];
export const MISSIONS = [
 {name:'첫 손님 맞이', text:'누적 손님 5명', done:s=>s.visitors>=5},
 {name:'운영의 첫걸음', text:'공공건물 1회 업그레이드', done:s=>PUBLIC.some(t=>facilityLevel(s,t)>=2)},
 {name:'더 넓은 보금자리', text:'부지 1곳 확장', done:s=>s.owned.length>=2},
 {name:'탐사대의 귀환', text:'탐사 1회 완료', done:s=>s.explorations>=1},
 {name:'다채로운 사파리', text:'포켓몬 4종 보유', done:s=>new Set(s.pokemon.map(p=>p.species)).size>=4}
];
export function has(s,type){return s.buildings.some(b=>b.type===type);}
export function facilityLevel(s,type){return s.buildings.find(b=>b.type===type)?.level||0;}
export function facilityInterval(s,type){return {bill:[24,18,12],police:[5,3,1],center:[8,5,3]}[type]?.[Math.max(1,facilityLevel(s,type))-1]||0;}
export function upgradeCost(s,type){const level=facilityLevel(s,type);return level>0&&level<3?TOOLS[type].cost*level:null;}
export function facilityEffect(s,type){const seconds=facilityInterval(s,type);return type==='bill'?`알 생산 ${seconds}초마다`:type==='police'?`발견 ${[5,8,12][facilityLevel(s,type)-1]}칸 · 현장 처리 ${seconds}초`:`간호순·럭키 이송 후 치료 ${seconds}초`;}
export function zoneAt(s,x,y){return s.layout[Math.floor(y/6)*4+Math.floor(x/7)];}
export function bounds(s,plot){const i=s.layout.indexOf(plot);return {x:(i%4)*7,y:Math.floor(i/4)*6,w:7,h:6};}
export function terrain(s,plot){return s.terrains[plot]||'forest';}
export function plotName(s,plot){return `${s.layout.indexOf(plot)+1}번 ${s.owned.includes(plot)?BIOMES[terrain(s,plot)].name:'부지'}`;}
export function road(s,x,y){return s.owned.includes(zoneAt(s,x,y)) && (x%7===3||y%6===4||s.buildings.some(b=>b.x===x&&b.y===y&&b.type==='path'));}
export function sprite(id){return './assets/pokemon/'+SPECIES[id].file;}
