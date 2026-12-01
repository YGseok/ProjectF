import {VERSION,DAY,BIOMES,SPECIES,TOOLS,PUBLIC,has,zoneAt,bounds,sprite,terrain,plotName,facilityLevel,facilityInterval,upgradeCost,facilityEffect} from './data.js';
import {createPark,step,action,ecology,population,capacity,canExpand,expansionCost,serialize,restore} from './simulation.js';
import {draw} from './render.js';
import {drawExploration} from './exploration-render.js';
import {ITEMS,gearCost,encounterChance,captureChance,rareChance,createExpedition} from './exploration.js';
import {diet} from './ecosystem.js';
import {icon,amount,RESOURCE_NAMES,TYPE_ICONS} from './icons.js';
import {familyGroups,familyRoot,cardModel} from './pokemon-cards.js';
import {loadNpcs} from './npc.js';
import {EVENT_TYPES,eventCategory,timelineEvents,incomeRates} from './events.js';

const $=id=>document.getElementById(id),esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>n.toLocaleString('ko-KR'),KEY='projectf.safari.v1';
let world=null,storageError=false,storageBlocked=false,paused=false,speed=1,budget=0,last=performance.now(),lastSave=0,toastTimer;
const preview=createPark('나의 사파리','forest',42),ui={tab:'overview',biome:'plot-0',tool:null,hover:null,exploreBiome:'forest',exploreLevel:1,timelineFilter:'all',selectedSpecies:{}};
let hintAnchor=null;
let timelineSignature='';
const s=()=>world?.parks.find(p=>p.id===world.activeId)||preview;
const images={};for(const id of Object.keys(SPECIES)){images[id]=new Image();images[id].src=sprite(id);images[id].onerror=()=>toast(`${SPECIES[id].name} 이미지를 불러오지 못했어요. 새로고침해주세요.`);}
images.npcs=loadNpcs(()=>toast('NPC 이미지를 불러오지 못했어요. 새로고침해주세요.'));
const canvas=$('world'),ctx=canvas.getContext('2d'),modal=$('modal');
function resizeCanvas(){const width=canvas.getBoundingClientRect().width,ratio=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(width*ratio);canvas.height=Math.round(width*18/28*ratio);ctx.setTransform(canvas.width/896,0,0,canvas.height/576,0,0);}
new ResizeObserver(resizeCanvas).observe(canvas);resizeCanvas();
const exploreCanvases=[$('explore-world'),$('explore-mini-world')];
function resizeExploreCanvas(el){const width=el.getBoundingClientRect().width,ratio=Math.min(window.devicePixelRatio||1,2);el.width=Math.round(width*ratio);el.height=Math.round(width*190/896*ratio);el.getContext('2d').setTransform(el.width/896,0,0,el.height/190,0,0);}
for(const el of exploreCanvases){new ResizeObserver(()=>resizeExploreCanvas(el)).observe(el);resizeExploreCanvas(el);}
new IntersectionObserver(entries=>$('exploration-dock').classList.toggle('detail-visible',entries[0].isIntersecting),{threshold:.05}).observe($('exploration-panel'));
function showExploration(){$('exploration-panel').scrollIntoView({behavior:'smooth',block:'start'});}


function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);}
function save(manual=false){
  if(!world||storageBlocked)return;
  try{localStorage.setItem(KEY,serialize(world));storageError=false;$('save-state').textContent='저장됨';$('save-state').classList.remove('status-error');if(manual)toast('이 브라우저에 저장했어요.');}
  catch{storageError=true;$('save-state').textContent='저장 실패';$('save-state').classList.add('status-error');if(manual)toast('브라우저 저장 공간에 접근할 수 없어요. 현재 플레이는 계속할 수 있어요.');}
}
function execute(type,args={}){if(!world)return;const result=action(s(),type,args);if(!result.ok)toast(result.message);else{if(type==='evolve'){const p=s().pokemon.find(p=>p.id===args.id);if(p)ui.selectedSpecies[familyRoot(p.species)]=p.species;}save();renderUi(true);}return result;}
function openModal(html){$('modal-body').innerHTML=html;if(!modal.open)modal.showModal();budget=0;}
function closeModal(){modal.close();budget=0;last=performance.now();}
function newParkModal(){
  if(world&&world.parks.length>=4){toast('첫 테스트에서는 사파리를 최대 4개까지 운영할 수 있어요.');return;}
  openModal(`<div class="modal-kicker">A SMALL PLACE, A BIG BEGINNING</div><h2>${world?'새로운 사파리':'나만의 작은 사파리'}</h2><p>포켓몬이 머물고 싶은 환경을 만들고,<br>손님에게 특별한 하루를 선물하세요.</p><form id="new-park-form"><label class="field"><span>사파리 이름</span><input name="name" maxlength="24" value="${world?'나의 사파리 '+(world.parks.length+1):'초록빛 사파리'}" required autocomplete="off"></label><label class="field"><span>시작 배경 · 나중에 다른 환경으로 확장할 수 있어요</span></label><div class="backgrounds">${Object.entries(BIOMES).map(([id,b],i)=>`<button type="button" data-background="${id}" class="background-option ${i===0?'active':''}" style="--biome:${b.color}" aria-pressed="${i===0}"><span>${b.icon}</span>${b.name}</button>`).join('')}</div><input type="hidden" name="background" value="forest"><div class="generation-row"><span>✓ 1세대 사용</span><span>이후 세대 · 추후 추가</span></div><div class="hint-card">이수재의 집·경찰서·센터와 직원이 기본 제공돼요. 원하는 환경과 포켓몬으로 자유롭게 꾸며보세요.</div><div class="close-row">${world?'<button type="button" data-close>돌아가기</button>':'<span class="legal">첫 테스트 · 22종<br>브라우저에 자동 저장</span>'}<button class="primary" type="submit">사파리 시작</button></div></form>`);
}
function parksModal(){
  if(!world){newParkModal();return;}
  openModal(`<div class="modal-kicker">YOUR SAFARI COLLECTION</div><h2>사파리 관리</h2><p>각 사파리를 자유롭게 꾸며보세요. 선택한 사파리만 시간이 흐르고, 자금과 포켓몬은 각각 보관돼요.</p>${world.parks.map(p=>`<div class="park-slot"><div><strong>${esc(p.name)}</strong><p>${Math.floor(p.time/DAY)+1}일차 · ${p.pokemon.length}마리 · 부지 ${p.owned.length}곳</p></div><button data-switch="${esc(p.id)}" ${p.id===world.activeId?'disabled':''}>${p.id===world.activeId?'운영 중':'이동'}</button></div>`).join('')}<div class="close-row"><button data-close>돌아가기</button><button class="primary" data-new-park ${world.parks.length>=4?'disabled':''}>새 사파리 만들기</button></div>`);
}
function helpModal(){openModal(`<div class="modal-kicker">A KEEPER’S FIELD NOTES</div><h2>사파리 운영 수첩</h2><ol><li><strong>첫 수익:</strong> 시간이 흐르면 손님이 자동 입장하고 관람·포획을 즐겨요. 종마다 건강한 2마리는 포획에서 보호해요.</li><li><strong>환경 꾸미기:</strong> 시설 탭에서 나무·연못을 고른 뒤 빈 땅을 클릭하세요. 좋아하는 환경과 충분한 먹이가 생태계를 건강하게 해요.</li><li><strong>자동 운영:</strong> 먹이 시설은 재고가 부족하면 80으로 먹이 10개를 자동 보충해요. 기본 제공되는 이수재의 집은 알을 재생산해요. 여경은 순찰과 추적을 하고, 간호순과 럭키는 부상 개체를 센터로 이송해 치료해요. 시설 탭에서 업그레이드할 수 있어요.</li><li><strong>새 식구:</strong> 탐사로 포켓몬을 확보하세요. 자연 번식도 일어나고, 좋은 생태계에는 야생 포켓몬이 찾아와요. 입주는 직접 허락할 수 있어요.</li><li><strong>확장:</strong> 맞닿은 구역을 누르고 원하는 환경을 선택해 구매하세요. 같은 환경도 반복해서 선택할 수 있어요. 포켓몬 탭에서 원하는 서식지로 옮길 수 있어요.</li></ol><div class="hint-card">상단에서 정지·배속·저장 가능. 시설 배치는 Esc로 취소해요. 창을 닫거나 다른 사파리로 이동하면 시간이 멈춰요.</div><div class="close-row"><button data-close class="primary wide">운영하러 돌아가기</button></div>`);}
function creditsModal(){openModal(`<div class="modal-kicker">PROJECT F · PLAYTEST 0.5</div><h2>테스트 안내와 출처</h2><p>1세대 22종으로 운영 순환을 확인하는 테스트 버전이에요. 가격·확률·시간·생태 보너스는 테스트용 임시 규칙입니다.</p><p>포켓몬 이미지: <a href="https://github.com/PokeAPI/sprites" target="_blank" rel="noopener noreferrer">PokeAPI/sprites</a>의 기존 메뉴 아이콘. 새로 그린 이미지나 새 보행 프레임이 아니며, 위치 이동과 흔들림으로 표시합니다.</p><p>손님·간호순·주인공·로켓단: <a href="https://github.com/pret/pokefirered/tree/master/graphics/object_events/pics/people" target="_blank" rel="noopener noreferrer">pret/pokefirered의 기존 NPC 도트</a>. 방향별 프레임을 사용해요. 간호순은 정지 프레임의 발 부분을 움직입니다. 여경은 같은 크기의 코드 기반 도트로 제작했어요.</p><p>수영 실루엣은 <a href="https://github.com/pret/pokered/blob/1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7/gfx/sprites/swimmer.png" target="_blank" rel="noopener noreferrer">1세대</a>·<a href="https://github.com/pret/pokecrystal/blob/96e5274b540c3b7f82be6622c18b6c419ea81f72/gfx/sprites/swimmer_guy.png" target="_blank" rel="noopener noreferrer">2세대 수영 NPC</a>를 참고했어요. 기존 역할별 머리·모자를 유지하고 수면 아래 하체를 가린 뒤 팔·물결을 코드로 그립니다.</p><p>서식 환경 분류 참고: <a href="https://github.com/pagefaultgames/pokerogue/blob/beta/src/enums/biome-id.ts" target="_blank" rel="noopener noreferrer">포켓로그 공식 바이옴 목록</a>. 경영·생태 규칙은 ProjectF의 테스트 설계입니다.</p><p class="legal">저장은 현재 브라우저에 보관돼요. PC 간 동기화는 지원하지 않아요. 사파리는 최대 4개까지 별도로 만들 수 있어요.</p><button data-close class="primary wide">닫기</button>`);}
function moveModal(id){
 const p=s().pokemon.find(p=>p.id===Number(id));if(!p)return;
 openModal(`<div class="modal-kicker">A NEW HOME</div><h2>${SPECIES[p.species].name}의 서식지</h2><p>좋아하는 환경: ${SPECIES[p.species].likes.map(b=>BIOMES[b].name).join(' · ')}. 다른 환경에도 자유롭게 배치할 수 있어요.</p>${s().owned.map(b=>`<button class="building-option" data-move-id="${p.id}" data-move-biome="${b}" ${p.biome===b?'disabled':''}><span class="icon">${BIOMES[terrain(s(),b)].icon}</span><span><strong>${plotName(s(),b)}</strong><small>${population(s(),b).length} / ${capacity(s(),b)}마리 ${SPECIES[p.species].likes.includes(terrain(s(),b))?'· 선호 환경':''}</small></span><span class="price">${p.biome===b?'현재':'옮기기'}</span></button>`).join('')}<button data-close class="wide">돌아가기</button>`);
}
function renderOverview(p){
 const b=ui.biome,owned=p.owned.includes(b),eco=ecology(p,b),ps=population(p,b),env=BIOMES[terrain(p,b)];
 if(!owned)return `<div class="panel-heading"><h3>${p.layout.indexOf(b)+1}번 새 부지</h3><span class="badge">${canExpand(p,b)?'확장 가능':'미개방'}</span></div><p class="muted">보유 부지와 맞닿아 있으면 어느 방향이든 넓힐 수 있어요.</p><label class="field"><span>이 부지에 만들 환경</span><select id="expand-terrain">${Object.entries(BIOMES).map(([id,b])=>`<option value="${id}">${b.icon} ${b.name}</option>`).join('')}</select></label><div class="hint-card">모든 부지를 숲이나 수상으로 꾸며도 좋아요. 이 부지를 열 때 직접 환경을 고르세요.</div><div class="metric-row"><span>확장 비용</span><strong>${amount('money',num(expansionCost(p)))}</strong></div><button class="primary wide" data-action="expand" data-biome="${b}" ${!canExpand(p,b)||p.money<expansionCost(p)?'disabled':''}>${canExpand(p,b)?'선택한 환경으로 부지 열기':'맞닿은 부지부터 열어주세요'}</button><p class="muted">현재 ${p.owned.length} / 12개 부지 보유 · 정해진 확장 순서 없음</p>`;
 return `<div class="panel-heading"><h3>${env.icon} ${plotName(p,b)}</h3><span class="badge">운영 중</span></div><p class="muted">${env.description}</p><div class="metric-row"><span>생태 안정도</span><strong>${eco}% · ${eco>=80?'풍요로움':eco>=65?'안정적':'돌봄 필요'}</strong></div><div class="meter"><span style="width:${eco}%"></span></div><div class="metric-row"><span>거주 포켓몬</span><strong>${ps.length} / ${capacity(p,b)}마리</strong></div><div class="metric-row"><span>선호 환경에서 사는 개체</span><strong>${ps.filter(a=>SPECIES[a.species].likes.includes(terrain(p,b))).length}마리</strong></div><div class="hint-card"><strong>${eco>=70?'살고 싶은 보금자리':'환경을 조금 더 꾸며보세요'}</strong>${eco>=70?'좋은 생태계는 관람 만족과 야생 방문에 이점을 줘요. 입주는 직접 허락해주세요.':'나무·연못·먹이 시설과 어울리는 포켓몬으로 환경을 개선해보세요.'}</div>${renderEcosystem(p,b)}<div class="divider"></div><div class="panel-heading"><h3>운영과 수익</h3></div><label class="field"><span>${icon('money')} 입장료 · 가격과 만족도에 따라 방문 수가 달라져요</span><select id="ticket-price">${[20,40,60].map(n=>`<option value="${n}" ${p.ticketPrice===n?'selected':''}>${n} · ${n===20?'부담 없이':n===40?'기본 요금':'특별한 관람'}</option>`).join('')}</select></label>${PUBLIC.map(t=>`<div class="metric-row"><span>${TOOLS[t].name}</span><strong>Lv.${facilityLevel(p,t)} · 기본 제공</strong></div>`).join('')}<div class="two-buttons"><button data-tab="build">시설 건설</button><button data-action="food">${icon('food')} 먹이 +10 · ${amount('money',80)}</button></div><button class="wide" data-guide-expand>옆 부지 살펴보기 · ${expansionCost(p)}</button><label class="toggle"><input type="checkbox" id="wild-toggle" ${p.wildEnabled?'checked':''}>야생 포켓몬 방문 받기</label><p class="muted">방문해도 자동 입주하지 않아요.</p>`;
}
function renderBusiness(p){
 const rates=incomeRates(p),rate=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:1,minimumFractionDigits:1});
 $('income-strip').innerHTML=`<div class="income-rate"><span>초당 수입</span><strong aria-label="초당 수입 ${rate(rates.perSecond)}">${icon('money')} ${rate(rates.perSecond)}<small>/s</small></strong></div><div class="income-rate"><span>분당 수입</span><strong aria-label="분당 수입 ${rate(rates.perMinute)}">${icon('money')} ${rate(rates.perMinute)}<small>/m</small></strong></div><div><span>오늘 매출</span><strong>${icon('money')} +${num(p.dayIncome)}</strong></div><div><span>오늘 지출</span><strong>${icon('money')} −${num(p.dayExpenses)}</strong></div><p class="income-basis">게임 시간 · 최근 ${rates.elapsed<60?rates.elapsed+'초 집계 중':'60초 평균'} · 보상·지원금 제외</p>`;
}
function renderTimeline(p){
 const entries=timelineEvents(p,ui.timelineFilter),signature=p.id+'|'+ui.timelineFilter+'|'+p.logs.length+'|'+p.logs[0]?.time+'|'+p.logs[0]?.text;
 if(signature===timelineSignature)return;
 const el=$('logs'),scroll=el.scrollTop,height=el.scrollHeight,samePark=timelineSignature.startsWith(p.id+'|'+ui.timelineFilter+'|');timelineSignature=signature;
 $('timeline-count').textContent=`${entries.length}건 · 최근 순`;
 document.querySelectorAll('[data-timeline-filter]').forEach(b=>{const active=b.dataset.timelineFilter===ui.timelineFilter;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 el.innerHTML=entries.length?entries.map(e=>{const category=eventCategory(e),type=EVENT_TYPES[category],seconds=e.time%DAY;return `<article class="timeline-event event-${category} ${e.kind==='warn'?'event-warning':''}"><div class="event-symbol">${icon(type.icon)}</div><div class="event-copy"><div class="event-meta"><strong>${type.name}${e.kind==='warn'?' · 주의':''}</strong><time>${Math.floor(e.time/DAY)+1}일 ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}</time></div><p>${esc(e.text)}</p></div></article>`;}).join(''):'<p class="timeline-empty">아직 이 분류의 사건이 없어요.</p>';
 el.scrollTop=samePark&&scroll>8?scroll+el.scrollHeight-height:0;
}
function chooseExpansion(){const plot=s().layout.find(b=>canExpand(s(),b));if(plot){ui.biome=plot;ui.tool=null;ui.tab='overview';renderUi(true);}else toast('모든 부지를 열었어요. 원하는 환경과 포켓몬으로 꾸며보세요.');}
function staffStatus(p,kind){const a=p.staff.find(a=>a.kind===kind);return ({patrol:'순찰 중',seeking:'부상 개체에게 이동 중',return:'럭키와 센터로 이송 중',healing:'센터에서 치료 중',investigating:'범죄자 추적·현장 처리 중'})[a.state];}
function renderEcosystem(p,plot){const r=p.ecosystems[plot];return `<div class="divider"></div><div class="panel-heading"><h3>자연 먹이원</h3><span class="badge">자동 순환</span></div>${['plants','insects','aquatic'].map(k=>`<div class="resource-row"><span>${icon(k)} ${RESOURCE_NAMES[k]}</span><strong>${Math.round(r[k])} / 100</strong></div><div class="meter"><span style="width:${r[k]}%"></span></div>`).join('')}<p class="muted">식물에서 곤충이 자라고, 서식 환경에 따라 수생 먹이가 생겨요. 자연 먹이가 부족하면 ${icon('food')} 먹이를 보충해요. 버터플은 식물 성장을 도와줘요.</p>`;}
function levelRange(p,id){const values=p.pokemon.filter(a=>a.species===Number(id)).map(a=>a.level);return values.length?Math.min(...values)+(Math.max(...values)!==Math.min(...values)?'~'+Math.max(...values):''):'1';}
function cardToken(label,content,kind=''){return `<span class="card-token ${kind}" data-tip="${esc(label)}" tabindex="0" role="img" aria-label="${esc(label)}">${content}</span>`;}
function hideIconHint(){const tip=$('icon-tooltip');if(tip)tip.hidden=true;hintAnchor?.removeAttribute('aria-describedby');hintAnchor=null;}
function showIconHint(anchor){
 if(!anchor?.dataset.tip)return;hintAnchor=anchor;const tip=$('icon-tooltip');tip.textContent=anchor.dataset.tip;tip.hidden=false;anchor.setAttribute('aria-describedby','icon-tooltip');
 const box=anchor.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(window.innerWidth-width-8,box.left))+'px';tip.style.top=(box.bottom+height+10<window.innerHeight?box.bottom+6:Math.max(8,box.top-height-6))+'px';
}
document.addEventListener('pointerover',e=>{const anchor=e.target.closest('[data-tip]');if(anchor)showIconHint(anchor);});
document.addEventListener('pointerout',e=>{if(hintAnchor&&!hintAnchor.contains(e.relatedTarget))hideIconHint();});
document.addEventListener('focusin',e=>{const anchor=e.target.closest('[data-tip]');if(anchor)showIconHint(anchor);});
document.addEventListener('focusout',e=>{if(hintAnchor&&!hintAnchor.contains(e.relatedTarget))hideIconHint();});
document.addEventListener('scroll',hideIconHint,true);window.addEventListener('resize',hideIconHint);
function renderFamilyCard(p,root){
 const m=cardModel(p,root,ui.selectedSpecies[root]),id=m.species,data=SPECIES[id],e=m.evolution,a=m.ps[0],g=m.candidate,plots=[...new Set(m.ps.map(a=>a.biome))];
 const types=data.type.split('·').map(t=>cardToken(`${t} 타입`,icon(TYPE_ICONS[t]),'type-token')).join('');
 const likes=data.likes.map(b=>cardToken(`선호 환경: ${BIOMES[b].name}`,icon(b),'habitat-token')).join('');
 const homes=plots.slice(0,3).map(b=>cardToken(`현재 서식지: ${plotName(p,b)}`,icon(terrain(p,b))+`<b>${p.layout.indexOf(b)+1}</b>`)).join('')+(plots.length>3?cardToken(plots.map(b=>plotName(p,b)).join(', '),`+${plots.length-3}`):'');
 const growth=e&&a?cardToken(e.item?`${e.item} · 자금 ${e.cost}`:`성장 ${Math.round(g?.growth||0)} / ${e.growth}`,icon(e.item?'evolve':'growth')+`<b>${e.item?e.cost:Math.round(g?.growth||0)+'/'+e.growth}</b>`,m.ready?'growth-ready':''):'';
 const ready=m.ready&&p.money>=(e?.cost||0),evolveLabel=e?`${SPECIES[e.to].name} 진화${e.item?' · '+e.item:''}${e.cost?' · 자금 '+e.cost:''}${!m.ready?' · 성장 또는 건강 조건 확인':''}`:'';
 return `<article class="pokemon-card family-card" data-family="${root}"><div class="family-heading"><h4>${SPECIES[root].name}${m.stages.length>1?' 계열':''}</h4>${cardToken(`계열 전체 ${m.total}마리`,icon('pokemon')+`<b>${m.total}</b>`)}</div><div class="family-stages ${m.stages.length===1?'single':''}" style="--stages:${m.stages.length}">${m.stages.map(stage=>{const known=p.known.includes(stage),n=m.members.filter(a=>a.species===stage).length,name=SPECIES[stage].name;return `<button class="evolution-stage ${stage===id?'selected':''} ${known?'':'undiscovered'}" data-family-root="${root}" data-family-species="${stage}" aria-pressed="${stage===id}" aria-label="${name} · ${known?n+'마리 보유':'미발견'}" ${!known?'disabled':''}><img src="${sprite(stage)}" alt=""><strong>${name}</strong><span class="stage-count">${known?icon('pokemon')+n:'?'}</span></button>`;}).join('')}</div><div class="family-details" aria-label="${data.name} 상세"><div class="card-traits"><span class="card-level">Lv.${levelRange(p,id)}</span>${types}<span class="preferred-habitats">${likes}</span></div><div class="card-facts">${cardToken(`건강 ${m.healthy}마리`,icon('healthy')+`<b>${m.healthy}</b>`,'healthy-token')}${cardToken(`부상 ${m.injured}마리`,icon('health')+`<b>${m.injured}</b>`,m.injured?'injured-token':'')}${cardToken(m.capturable?'포획 허용 · 건강한 2마리는 보호':'포획 보호 · 건강한 2마리는 보호',icon(m.capturable?'captureBall':'lock'),m.capturable?'':'protected-token')}${cardToken(`주식: ${RESOURCE_NAMES[diet(id)]}`,icon(diet(id)))}${growth}</div><div class="card-actions"><div class="card-homes">${homes||cardToken('획득했던 알 기록 보유',icon('egg'))}</div>${a?`<button class="card-action" data-move="${a.id}" data-tip="${data.name} 1마리의 서식지 이동" aria-label="${data.name} 1마리 옮기기">${icon('move')}<span>이동</span></button>`:''}${e&&a?`<span class="evolve-wrap" ${!ready?`data-tip="${esc(evolveLabel)}" tabindex="0" role="group" aria-label="${esc(evolveLabel)}"`:''}><button class="card-action ${ready?'primary':''}" data-evolve="${g?.id||a.id}" data-tip="${esc(evolveLabel)}" aria-label="${esc(evolveLabel)}" ${!ready?'disabled':''}>${icon('evolve')}<img src="${sprite(e.to)}" alt=""><span>진화</span>${e.cost?icon('money')+' '+e.cost:''}</button></span>`:''}</div></div></article>`;
}
function renderPokemon(p){
 const injured=p.pokemon.filter(a=>a.injured).length;
 return `<div class="panel-heading"><h3>포켓몬</h3><span class="badge">${p.known.length} / ${Object.keys(SPECIES).length}종</span></div>${injured?`<div class="care-summary">${cardToken(`치료 대기 ${injured}마리 · ${staffStatus(p,'nurse')}`,icon('health')+`<b>${injured}</b>`)}<button class="card-action" data-action="heal" data-tip="응급 치료 1마리 · 자금 60" aria-label="응급 치료 1마리 · 자금 60">${icon('health')}${icon('money')}60</button></div>`:''}${familyGroups(p.known).map(f=>renderFamilyCard(p,f.root)).join('')}`;
}
function renderBuild(p){
 return `<div class="panel-heading"><h3>공공건물 업그레이드</h3><span class="badge">3종 기본 제공</span></div><p class="muted">처음부터 운영 중이에요. 업그레이드하면 작업 속도와 직원의 현장 대응이 좋아져요.</p>${PUBLIC.map(type=>{
  const level=facilityLevel(p,type),cost=upgradeCost(p,type),next=level<3?{...p,buildings:p.buildings.map(b=>b.type===type?{...b,level:level+1}:b)}:null;
  return `<article class="facility-card"><div class="panel-heading"><h3>${TOOLS[type].icon} ${TOOLS[type].name}</h3><span class="badge">Lv.${level}</span></div><p>${facilityEffect(p,type)}</p>${type==='center'?`<p class="staff-status">간호순·럭키 · ${staffStatus(p,'nurse')}</p>`:type==='police'?`<p class="staff-status">여경 · ${staffStatus(p,'officer')}</p>`:''}${next?`<p class="muted">다음: ${facilityEffect(next,type)}</p><button class="wide primary" data-upgrade="${type}" ${p.money<cost?'disabled':''}>Lv.${level+1} 업그레이드 · ${amount('money',cost)}</button>`:'<button class="wide" disabled>최고 레벨</button>'}</article>`;
 }).join('')}<div class="divider"></div><div class="panel-heading"><h3>알 재생산</h3></div><label class="field"><span>획득했던 알</span><select id="egg-species">${p.known.map(id=>`<option value="${id}" ${p.egg?.species===id?'selected':''}>${SPECIES[id].name} · 자금 ${SPECIES[id].fee} + 먹이 2</option>`).join('')}</select></label><div class="resource-row"><span>${icon('money')} 자금 · 종별 비용</span><span>${icon('food')} 먹이 2</span></div><div class="two-buttons"><button data-egg-start class="primary">반복 생산</button><button data-egg-stop ${!p.egg?'disabled':''}>중지</button></div><p class="muted">${p.egg?`${SPECIES[p.egg.species].name} · ${p.eggWait||p.egg.remaining+'초 뒤 부화'}`:`${facilityInterval(p,'bill')}초마다 자동 재생산해요.`}</p><div class="divider"></div><div class="panel-heading"><h3>서식지 꾸미기</h3></div><p class="muted">시설 선택 후 보유 부지의 빈 땅을 클릭하세요.</p>${Object.entries(TOOLS).filter(([id])=>!PUBLIC.includes(id)).map(([id,t])=>`<button class="building-option ${ui.tool===id?'active':''}" data-tool="${id}"><span class="icon">${t.icon}</span><span><strong>${t.name}</strong><small>${t.description}</small></span><span class="price">${amount('money',t.cost)}</span></button>`).join('')}`;
}
function expeditionTask(p){const e=p.expedition;return e?`${BIOMES[e.biome].name} Lv.${e.level} · ${{walk:e.biome==='water'?'수영 중':'걷는 중',encounter:'포켓몬 조우',throw:'포획 시도 중',caught:'합류 완료',escaped:'다음 조우 준비',waiting:'서식 공간 확보 대기',return:'귀환 중'}[e.phase]}`:'탐사대 대기 중';}
function renderExploration(p){
 const e=p.expedition,preview=e||createExpedition(ui.exploreBiome,ui.exploreLevel),report=p.explorationReport,met=report.met;
 $('explore-task').textContent=expeditionTask(p);$('dock-task').textContent=expeditionTask(p);
 $('explore-glance').innerHTML=`<div><span>지금 하는 일</span><strong>${esc(expeditionTask(p))}</strong></div><div><span>만난 포켓몬</span><strong>${met?`<img src="${sprite(met.species)}" alt=""> Lv.${met.level} ${SPECIES[met.species].name}`:'아직 조우 전'}</strong></div><div class="result-${report.resultKind}"><span>최근 결과</span><strong>${esc(report.result)}</strong></div>`;
 if(!$('explore-controls').contains(document.activeElement)||!['SELECT','INPUT'].includes(document.activeElement.tagName)){
  $('explore-controls').innerHTML=`<div class="explore-route"><label class="field"><span>탐사 지역</span><select id="explore-biome" aria-label="탐사 지역" ${e?'disabled':''}>${Object.entries(BIOMES).map(([id,b])=>`<option value="${id}" ${(e?.biome||ui.exploreBiome)===id?'selected':''}>${b.name}</option>`).join('')}</select></label><label class="field"><span>지역 레벨</span><select id="explore-level" aria-label="지역 레벨" ${e?'disabled':''}>${[1,2,3,4,5].map(level=>`<option value="${level}" ${(e?.level||ui.exploreLevel)===level?'selected':''}>Lv.${level} · 포켓몬 Lv.${level*5}~${level*5+4}</option>`).join('')}</select></label>${e?`<button data-stop-explore ${e.returning?'disabled':''}>${e.returning?'귀환 중':'탐사 마치고 귀환'}</button>`:`<button class="primary" data-start-explore ${p.money<150*ui.exploreLevel?'disabled':''}>자동 탐사 출발 · ${amount('money',150*ui.exploreLevel)}</button>`}</div><div class="explore-odds"><span>조우 ${Math.round(encounterChance(p,preview)*100)}%</span><span>${e?.target&&SPECIES[e.target].rare?'희귀 포켓몬':'일반 포켓몬'} 포획 ${Math.round(captureChance(p,preview,e?.target?SPECIES[e.target].rare:false)*100)}%</span><span>희귀 조우 ${Math.round(rareChance(preview.level)*100)}%</span><span>${e?`이번 탐사 조우 ${e.encounters}회 · 포획 ${e.caught}마리`:'자동 이동하며 조우·포획해요.'}</span></div>`;
 }
 $('explore-result').textContent=e?.phase==='waiting'?'잡은 포켓몬을 보호 중이에요. 부지를 확장하거나 나무·연못으로 수용량을 늘리면 자동 합류해요.':e?.lastOutcome||'높은 지역에서는 더 높은 레벨과 희귀한 포켓몬을 만나요. 대신 포획 난도가 높아져요.';
 $('explore-equipment').innerHTML=`${['boots','balls'].map(kind=>{const cost=gearCost(p,kind);return `<article class="expedition-card"><h3>${kind==='boots'?'탐사화':'포획 도구'} Lv.${p.gear[kind]}</h3><p>${kind==='boots'?'조우 확률을 높여줘요.':'포획 성공 확률을 높여줘요.'}</p><button data-gear="${kind}" ${cost===null||p.money<cost?'disabled':''}>${cost===null?'최고 레벨':`업그레이드 · ${amount('money',cost)}`}</button></article>`;}).join('')}${Object.entries(ITEMS).map(([id,item])=>`<article class="expedition-card"><h3>${icon(id)} ${item.name} ${p.items[id]}개</h3><p>${id==='lure'?`조우 확률 +25%p · ${e?.lureChecks||0}회 남음`:`포획 확률 +25%p · ${e?.specialBall?'준비됨':'다음 포획 1회'}`}</p><div class="two-buttons"><button data-buy-item="${id}" ${p.money<item.cost?'disabled':''}>구매 · ${amount('money',item.cost)}</button><button class="primary" data-use-item="${id}" ${!e||e.returning||p.items[id]<1||(id==='lure'?e.lureChecks>0:e.specialBall)?'disabled':''}>사용</button></div></article>`).join('')}`;
}
function renderUi(force=false){
 if(force)hideIconHint();
 const p=s();renderBusiness(p);renderExploration(p);$('park-name').textContent=p.name;$('date').textContent=`${Math.floor(p.time/DAY)+1}일차 · ${p.time%DAY<60?'오전':'오후'}`;$('money').textContent=num(p.money);$('food').innerHTML=`${p.food} <small>개</small>`;$('visitors').innerHTML=`${p.visitors} <small>명</small>`;$('population').innerHTML=`${p.pokemon.length} <small>마리</small>`;$('rating').innerHTML=`${p.rating}<small>%</small>`;
 $('world-status').textContent=paused?'잠시 쉬어가는 중':ui.tool?TOOLS[ui.tool].name+' 배치 중':p.rocket?'로켓단 경보 · 자동 대응을 확인하세요':p.food===0&&p.pokemon.some(a=>a.nourishment<60)?'먹이가 부족해요 · 자원을 보충해주세요':'오늘도 평화로운 사파리';
 $('pause').textContent=paused?'재개':'일시정지';$('pause').setAttribute('aria-label',paused?'재개':'일시정지');$('pause').setAttribute('aria-pressed',String(paused));
 document.querySelectorAll('.speed').forEach(b=>{b.classList.toggle('active',Number(b.dataset.speed)===speed);b.setAttribute('aria-pressed',String(Number(b.dataset.speed)===speed));});
 document.querySelectorAll('.tabs button[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===ui.tab);b.setAttribute('aria-selected',String(b.dataset.tab===ui.tab));});
 const panelBusy=$('panel').contains(document.activeElement)&&(['SELECT','INPUT'].includes(document.activeElement.tagName)||document.activeElement.matches('.evolution-stage'))||hintAnchor&&$('panel').contains(hintAnchor);
 if(force||!panelBusy){
   const scroll=$('panel').scrollTop;$('panel').innerHTML=({overview:renderOverview,pokemon:renderPokemon,build:renderBuild}[ui.tab])(p);$('panel').scrollTop=scroll;
 }
 $('build-banner').hidden=!ui.tool;if(ui.tool)$('build-banner').querySelector('span').textContent=`${TOOLS[ui.tool].icon} ${TOOLS[ui.tool].name} · ${TOOLS[ui.tool].cost} · 빈 땅 클릭`;
 $('event-alerts').innerHTML=(p.rocket?`<div class="alert danger"><div><strong>로켓단 침입 · ${Math.max(0,p.rocket.deadline-p.time)}초 남음</strong>${has(p,'police')?'여경이 현장에서 로켓단을 추적하고 있어요.':'경찰서를 짓거나 긴급 출동으로 포켓몬을 지켜주세요.'}</div>${!has(p,'police')?'<button data-action="rescue">긴급 출동 · 120</button>':''}</div>`:'')+(p.wild?`<div class="alert wild-card"><img src="${sprite(p.wild.species)}" alt="${SPECIES[p.wild.species].name}"><div><strong>야생 ${SPECIES[p.wild.species].name}의 방문</strong>이 환경이 마음에 든대요. ${Math.max(0,p.wild.expires-p.time)}초 동안 기다려요.</div><div class="actions"><button data-wild="accept" class="primary">받아들이기</button><button data-wild="decline">돌려보내기</button></div></div>`:'');
 if(p.money<150&&!p.pokemon.some(a=>!a.injured))$('event-alerts').insertAdjacentHTML('beforeend','<div class="alert"><div><strong>다시 시작할 수 있어요</strong>치료나 탐사에 쓸 회복 지원금을 받아보세요.</div><button data-action="aid">운영 지원금 +300</button></div>');
 renderTimeline(p);
 $('exploration-dock').classList.toggle('expedition-idle',!p.expedition);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.familySpecies){const root=b.dataset.familyRoot,id=b.dataset.familySpecies;ui.selectedSpecies[root]=Number(id);renderUi(true);if(e.detail===0)document.querySelector(`[data-family-root="${root}"][data-family-species="${id}"]`)?.focus();return;}
 if(b.hasAttribute('data-close')){closeModal();return;}
 if(b.dataset.timelineFilter){ui.timelineFilter=b.dataset.timelineFilter;renderTimeline(s());return;}
 if(b.dataset.background){document.querySelector('[name=background]').value=b.dataset.background;document.querySelectorAll('[data-background]').forEach(a=>{a.classList.toggle('active',a===b);a.setAttribute('aria-pressed',String(a===b));});return;}
 if(b.hasAttribute('data-exploration-open')){showExploration();return;}
 if(b.hasAttribute('data-start-explore')){execute('explore',{biome:ui.exploreBiome,level:ui.exploreLevel});return;}
 if(b.hasAttribute('data-stop-explore')){execute('stop-explore');return;}
 if(b.dataset.gear){execute('gear',{gear:b.dataset.gear});return;}
 if(b.dataset.buyItem){execute('buy-item',{item:b.dataset.buyItem});return;}
 if(b.dataset.useItem){execute('use-item',{item:b.dataset.useItem});return;}
 if(b.hasAttribute('data-guide-expand')){chooseExpansion();return;}
 if(b.dataset.tab){ui.tab=b.dataset.tab;renderUi(true);return;}
 if(b.dataset.speed){speed=Number(b.dataset.speed);renderUi();return;}
 if(b.dataset.tool){ui.tool=ui.tool===b.dataset.tool?null:b.dataset.tool;renderUi(true);return;}
 if(b.dataset.action){execute(b.dataset.action,{biome:b.dataset.biome,terrain:$('expand-terrain')?.value});return;}
 if(b.dataset.upgrade){execute('upgrade',{facility:b.dataset.upgrade});return;}
 if(b.dataset.evolve){execute('evolve',{id:Number(b.dataset.evolve)});return;}
 if(b.dataset.explore){execute('explore',{biome:b.dataset.explore});return;}
 if(b.hasAttribute('data-egg-start')){execute('egg',{species:Number($('egg-species').value)});return;}
 if(b.hasAttribute('data-egg-stop')){execute('egg',{species:null});return;}
 if(b.dataset.wild){execute('wild',{accept:b.dataset.wild==='accept'});return;}
 if(b.dataset.move){moveModal(b.dataset.move);return;}
 if(b.dataset.moveId){const r=execute('move',{id:Number(b.dataset.moveId),biome:b.dataset.moveBiome});if(r?.ok)closeModal();return;}
 if(b.dataset.switch){save();world.activeId=b.dataset.switch;ui.biome=s().owned[0];ui.tool=null;budget=0;closeModal();save();renderUi(true);return;}
 if(b.hasAttribute('data-new-park')){newParkModal();return;}
 if(b.hasAttribute('data-reset-confirm')){storageBlocked=false;world=null;newParkModal();return;}
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='new-park-form')return;e.preventDefault();const data=new FormData(e.target),park=createPark(String(data.get('name')),String(data.get('background')));
 if(!world)world={version:VERSION,activeId:park.id,parks:[park]};else{world.parks.push(park);world.activeId=park.id;}
 ui.biome=park.owned[0];ui.tab='overview';ui.tool=null;paused=false;budget=0;closeModal();save();renderUi(true);
});
document.addEventListener('change',e=>{if(e.target.id==='wild-toggle')execute('wild-toggle');if(e.target.id==='ticket-price')execute('ticket',{price:Number(e.target.value)});if(e.target.id==='explore-biome'){ui.exploreBiome=e.target.value;renderUi(true);}if(e.target.id==='explore-level'){ui.exploreLevel=Number(e.target.value);renderUi(true);}});
$('parks-button').onclick=parksModal;$('help-button').onclick=helpModal;$('credits-button').onclick=creditsModal;$('save-button').onclick=()=>save(true);
$('pause').onclick=()=>{paused=!paused;budget=0;renderUi();};$('cancel-build').onclick=()=>{ui.tool=null;renderUi(true);};
const locate=e=>{const r=canvas.getBoundingClientRect();return {x:Math.min(27,Math.floor((e.clientX-r.left)/r.width*28)),y:Math.min(17,Math.floor((e.clientY-r.top)/r.height*18))};};
canvas.addEventListener('pointermove',e=>ui.hover=locate(e));canvas.addEventListener('pointerleave',()=>ui.hover=null);
canvas.addEventListener('click',e=>{if(!world)return;const p=locate(e);ui.biome=zoneAt(s(),p.x,p.y);if(ui.tool)execute('build',{tool:ui.tool,...p});else{ui.tab='overview';renderUi(true);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open){ui.tool=null;renderUi(true);}if(e.code==='Space'&&!modal.open&&!['INPUT','SELECT','BUTTON'].includes(document.activeElement.tagName)){e.preventDefault();paused=!paused;budget=0;renderUi();}});
modal.addEventListener('cancel',e=>{if(!world||storageBlocked)e.preventDefault();});
document.addEventListener('visibilitychange',()=>{save();last=performance.now();budget=0;});window.addEventListener('pagehide',()=>save());
document.querySelectorAll('[data-resource-label]').forEach(el=>{const type=el.dataset.resourceLabel;el.insertAdjacentHTML('afterbegin',icon(type));});
$('biome-legend').innerHTML=Object.values(BIOMES).map(b=>`<span><i class="biome-dot" style="background:${b.color}"></i>${b.name}</span>`).join('');
try{const raw=localStorage.getItem(KEY);if(raw)world=restore(raw);}catch(error){storageBlocked=true;openModal(`<h2>저장 데이터를 확인해주세요</h2><p>기존 저장을 읽을 수 없어 자동 저장을 멈췄어요. 원래 데이터는 브라우저에 보존돼 있습니다.</p><p>${esc(error.message)}</p><div class="hint-card">아래 버튼으로 새로 시작하면 첫 저장 시 기존 데이터를 교체합니다.</div><button class="primary wide" data-reset-confirm>기존 저장을 교체하고 새로 시작</button>`);}
if(world){ui.biome=s().owned[0];}else if(!storageBlocked)newParkModal();renderUi(true);
function loop(now){
 const dt=Math.min(1000,now-last);last=now;
 if(world&&!paused&&!modal.open&&document.visibilityState==='visible'){budget+=dt/1000*speed;let changed=false;while(budget>=1){step(s());budget-=1;changed=true;}if(changed)renderUi();if(now-lastSave>=5000){save();lastSave=now;}}
 draw(ctx,s(),images,{...ui,paused:paused||modal.open,speed},now);for(const el of exploreCanvases)drawExploration(el.getContext('2d'),s(),images,paused||modal.open?s().time*1000:now*speed,ui.exploreBiome);requestAnimationFrame(loop);
}requestAnimationFrame(loop);
