import {VERSION,DAY,BIOMES,SPECIES,TOOLS,PUBLIC,MISSIONS,has,zoneAt,bounds,sprite,terrain,plotName} from './data.js';
import {createPark,step,action,ecology,population,capacity,count,canCapture,canExpand,expansionCost,serialize,restore} from './simulation.js';
import {draw} from './render.js';

const $=id=>document.getElementById(id),esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>n.toLocaleString('ko-KR'),KEY='projectf.safari.v1';
let world=null,storageError=false,storageBlocked=false,paused=false,speed=1,budget=0,last=performance.now(),lastSave=0,toastTimer;
const preview=createPark('나의 사파리','forest',42),ui={tab:'overview',biome:'plot-0',tool:null,hover:null};
const s=()=>world?.parks.find(p=>p.id===world.activeId)||preview;
const images={};for(const id of Object.keys(SPECIES)){images[id]=new Image();images[id].src=sprite(id);images[id].onerror=()=>toast(`${SPECIES[id].name} 이미지를 불러오지 못했어요. 새로고침해주세요.`);}
const canvas=$('world'),ctx=canvas.getContext('2d'),modal=$('modal');
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);}
function save(manual=false){
  if(!world||storageBlocked)return;
  try{localStorage.setItem(KEY,serialize(world));storageError=false;$('save-state').textContent='저장됨';$('save-state').classList.remove('status-error');if(manual)toast('이 브라우저에 저장했어요.');}
  catch{storageError=true;$('save-state').textContent='저장 실패';$('save-state').classList.add('status-error');if(manual)toast('브라우저 저장 공간에 접근할 수 없어요. 현재 플레이는 계속할 수 있어요.');}
}
function execute(type,args={}){if(!world)return;const result=action(s(),type,args);if(!result.ok)toast(result.message);else{save();renderUi(true);}return result;}
function openModal(html){$('modal-body').innerHTML=html;if(!modal.open)modal.showModal();budget=0;}
function closeModal(){modal.close();budget=0;last=performance.now();}
function newParkModal(){
  if(world&&world.parks.length>=4){toast('첫 테스트에서는 사파리를 최대 4개까지 운영할 수 있어요.');return;}
  openModal(`<div class="modal-kicker">A SMALL PLACE, A BIG BEGINNING</div><h2>${world?'새로운 사파리':'나만의 작은 사파리'}</h2><p>포켓몬이 머물고 싶은 환경을 만들고,<br>손님에게 특별한 하루를 선물하세요.</p><form id="new-park-form"><label class="field"><span>사파리 이름</span><input name="name" maxlength="24" value="${world?'나의 사파리 '+(world.parks.length+1):'초록빛 사파리'}" required autocomplete="off"></label><label class="field"><span>시작 배경 · 나중에 다른 환경으로 확장할 수 있어요</span></label><div class="backgrounds">${Object.entries(BIOMES).map(([id,b],i)=>`<button type="button" data-background="${id}" class="background-option ${i===0?'active':''}" style="--biome:${b.color}" aria-pressed="${i===0}"><span>${b.icon}</span>${b.name}</button>`).join('')}</div><input type="hidden" name="background" value="forest"><div class="generation-row"><span>✓ 1세대 사용</span><span>이후 세대 · 추후 추가</span></div><div class="hint-card">정해진 테마는 없어요. 어떤 포켓몬이든 들일 수 있고, 어울리는 환경을 꾸미면 생태계와 관람에 이점이 생겨요.</div><div class="close-row">${world?'<button type="button" data-close>돌아가기</button>':'<span class="legal">첫 테스트 · 6종<br>브라우저에 자동 저장</span>'}<button class="primary" type="submit">사파리 시작</button></div></form>`);
}
function parksModal(){
  if(!world){newParkModal();return;}
  openModal(`<div class="modal-kicker">YOUR SAFARI COLLECTION</div><h2>사파리 관리</h2><p>각 사파리를 자유롭게 꾸며보세요. 선택한 사파리만 시간이 흐르고, 자금과 포켓몬은 각각 보관돼요.</p>${world.parks.map(p=>`<div class="park-slot"><div><strong>${esc(p.name)}</strong><p>${Math.floor(p.time/DAY)+1}일차 · ${p.pokemon.length}마리 · 부지 ${p.owned.length}곳</p></div><button data-switch="${esc(p.id)}" ${p.id===world.activeId?'disabled':''}>${p.id===world.activeId?'운영 중':'이동'}</button></div>`).join('')}<div class="close-row"><button data-close>돌아가기</button><button class="primary" data-new-park ${world.parks.length>=4?'disabled':''}>새 사파리 만들기</button></div>`);
}
function helpModal(){openModal(`<div class="modal-kicker">A KEEPER’S FIELD NOTES</div><h2>사파리 운영 수첩</h2><ol><li><strong>첫 수익:</strong> 시간이 흐르면 손님이 자동 입장하고 관람·포획을 즐겨요. 종마다 건강한 2마리는 포획에서 보호해요.</li><li><strong>환경 꾸미기:</strong> 시설 탭에서 나무·연못을 고른 뒤 빈 땅을 클릭하세요. 좋아하는 환경과 충분한 먹이가 생태계를 건강하게 해요.</li><li><strong>자동 운영:</strong> 이수재의 집은 획득했던 알을 재생산하고, 경찰서는 범죄·로켓단을 막고, 센터는 부상을 치료해요.</li><li><strong>새 식구:</strong> 탐사로 포켓몬을 확보하세요. 자연 번식도 일어나고, 좋은 생태계에는 야생 포켓몬이 찾아와요. 입주는 직접 허락할 수 있어요.</li><li><strong>확장:</strong> 맞닿은 구역을 누르고 원하는 환경을 선택해 구매하세요. 같은 환경도 반복해서 선택할 수 있어요. 포켓몬 탭에서 원하는 서식지로 옮길 수 있어요.</li></ol><div class="hint-card">상단에서 정지·배속·저장 가능. 시설 배치는 Esc로 취소해요. 창을 닫거나 다른 사파리로 이동하면 시간이 멈춰요.</div><div class="close-row"><button data-close class="primary wide">운영하러 돌아가기</button></div>`);}
function creditsModal(){openModal(`<div class="modal-kicker">PROJECT F · PLAYTEST 0.1</div><h2>테스트 안내와 출처</h2><p>1세대 6종으로 운영 순환을 확인하는 테스트 버전이에요. 가격·확률·시간·생태 보너스는 테스트용 임시 규칙입니다.</p><p>포켓몬 이미지: <a href="https://github.com/PokeAPI/sprites" target="_blank" rel="noopener noreferrer">PokeAPI/sprites</a>의 기존 메뉴 아이콘. 새로 그린 이미지나 새 보행 프레임이 아니며, 위치 이동과 흔들림으로 표시합니다.</p><p>서식 환경 분류 참고: <a href="https://github.com/pagefaultgames/pokerogue/blob/beta/src/enums/biome-id.ts" target="_blank" rel="noopener noreferrer">포켓로그 공식 바이옴 목록</a>. 경영·생태 규칙은 ProjectF의 테스트 설계입니다.</p><p class="legal">저장은 현재 브라우저에 보관돼요. PC 간 동기화는 지원하지 않아요. 사파리는 최대 4개까지 별도로 만들 수 있어요.</p><button data-close class="primary wide">닫기</button>`);}
function moveModal(id){
 const p=s().pokemon.find(p=>p.id===Number(id));if(!p)return;
 openModal(`<div class="modal-kicker">A NEW HOME</div><h2>${SPECIES[p.species].name}의 서식지</h2><p>좋아하는 환경: ${SPECIES[p.species].likes.map(b=>BIOMES[b].name).join(' · ')}. 다른 환경에도 자유롭게 배치할 수 있어요.</p>${s().owned.map(b=>`<button class="building-option" data-move-id="${p.id}" data-move-biome="${b}" ${p.biome===b?'disabled':''}><span class="icon">${BIOMES[terrain(s(),b)].icon}</span><span><strong>${plotName(s(),b)}</strong><small>${population(s(),b).length} / ${capacity(s(),b)}마리 ${SPECIES[p.species].likes.includes(terrain(s(),b))?'· 선호 환경':''}</small></span><span class="price">${p.biome===b?'현재':'옮기기'}</span></button>`).join('')}<button data-close class="wide">돌아가기</button>`);
}
function renderOverview(p){
 const b=ui.biome,owned=p.owned.includes(b),eco=ecology(p,b),ps=population(p,b),env=BIOMES[terrain(p,b)];
 if(!owned)return `<div class="panel-heading"><h3>${p.layout.indexOf(b)+1}번 새 부지</h3><span class="badge">${canExpand(p,b)?'확장 가능':'미개방'}</span></div><p class="muted">보유 부지와 맞닿아 있으면 어느 방향이든 넓힐 수 있어요.</p><label class="field"><span>이 부지에 만들 환경</span><select id="expand-terrain">${Object.entries(BIOMES).map(([id,b])=>`<option value="${id}">${b.icon} ${b.name}</option>`).join('')}</select></label><div class="hint-card">모든 부지를 숲으로 꾸며도, 바닷가로 꾸며도 좋아요. 이 부지를 열 때 직접 환경을 고르세요.</div><div class="metric-row"><span>확장 비용</span><strong>${num(expansionCost(p))}</strong></div><button class="primary wide" data-action="expand" data-biome="${b}" ${!canExpand(p,b)||p.money<expansionCost(p)?'disabled':''}>${canExpand(p,b)?'선택한 환경으로 부지 열기':'맞닿은 부지부터 열어주세요'}</button><p class="muted">현재 ${p.owned.length} / 12개 부지 보유 · 정해진 확장 순서 없음</p>`;
 return `<div class="panel-heading"><h3>${env.icon} ${plotName(p,b)}</h3><span class="badge">운영 중</span></div><p class="muted">${env.description}</p><div class="metric-row"><span>생태 안정도</span><strong>${eco}% · ${eco>=80?'풍요로움':eco>=65?'안정적':'돌봄 필요'}</strong></div><div class="meter"><span style="width:${eco}%"></span></div><div class="metric-row"><span>거주 포켓몬</span><strong>${ps.length} / ${capacity(p,b)}마리</strong></div><div class="metric-row"><span>선호 환경에서 사는 개체</span><strong>${ps.filter(a=>SPECIES[a.species].likes.includes(terrain(p,b))).length}마리</strong></div><div class="hint-card"><strong>${eco>=70?'살고 싶은 보금자리':'환경을 조금 더 꾸며보세요'}</strong>${eco>=70?'좋은 생태계는 관람 만족과 야생 방문에 이점을 줘요. 입주는 직접 허락해주세요.':'나무·연못·먹이 시설과 어울리는 포켓몬으로 환경을 개선해보세요.'}</div><div class="divider"></div><div class="panel-heading"><h3>운영과 수익</h3></div><label class="field"><span>입장료 · 가격과 만족도에 따라 방문 수가 달라져요</span><select id="ticket-price">${[20,40,60].map(n=>`<option value="${n}" ${p.ticketPrice===n?'selected':''}>${n} · ${n===20?'부담 없이':n===40?'기본 요금':'특별한 관람'}</option>`).join('')}</select></label>${PUBLIC.map(t=>`<div class="metric-row"><span>${TOOLS[t].name}</span><strong>${has(p,t)?'운영 중':'미건설'}</strong></div>`).join('')}<div class="two-buttons"><button data-tab="build">시설 건설</button><button data-action="food">먹이 +10 · 80</button></div><button class="wide" data-guide-expand>옆 부지 살펴보기 · ${expansionCost(p)}</button><label class="toggle"><input type="checkbox" id="wild-toggle" ${p.wildEnabled?'checked':''}>야생 포켓몬 방문 받기</label><p class="muted">방문해도 자동 입주하지 않아요.</p>`;
}
function guide(p){
 if(p.food<3)return {title:'먹이가 얼마 남지 않았어요',text:'먹이를 사두면 알 생산과 자연 번식이 계속돼요.',button:'먹이 +10 · 80',action:'food'};
 if(!p.buildings.some(b=>['tree','pond','feeder'].includes(b.type)))return {title:'먼저, 나무 한 그루를 심어보세요',text:'아래 버튼을 누른 뒤 지도 안의 노란 칸을 클릭하세요.',button:'나무 선택',tool:'tree'};
 if(!has(p,'police'))return {title:'포켓몬이 안심하고 살 수 있도록',text:'경찰서를 선택하고 빈 땅에 놓으면 치안을 자동 관리해요.',button:'경찰서 선택',tool:'police'};
 if(p.explorations===0)return {title:p.expedition?'탐사대가 돌아오는 중이에요':'새로운 포켓몬을 만나보세요',text:p.expedition?'시간이 흐르면 귀환해요. 기다리는 동안 다른 일을 해도 좋아요.':'탐사 탭에서 가고 싶은 목적지를 눌러 출발하세요.',button:'탐사 보기',tab:'explore'};
 return {title:'원하는 환경으로, 나만의 사파리',text:'맞닿은 부지를 열 때마다 환경을 고르세요. 같은 환경도 여러 번 만들 수 있어요.',button:'옆 부지 살펴보기',expand:true};
}
function renderGuide(p){
 const g=guide(p);$('guide-strip').innerHTML=`<div class="guide-icon">✦</div><div><span class="overline">지금 해볼 일</span><h2>${g.title}</h2><p>${g.text}</p></div><button id="guide-action" class="primary">${g.button}</button>`;
 $('income-strip').innerHTML=`<div class="sale-now"><span>방금 벌었어요</span><strong>${p.lastSale?esc(p.lastSale.label)+' +'+p.lastSale.amount:'손님을 기다리는 중'}</strong></div><div><span>오늘 매출</span><strong>+${num(p.dayIncome)}</strong></div><div><span>입장료 누적</span><strong>${num(p.income.entry)}</strong></div><div><span>관람 보너스 누적</span><strong>${num(p.income.tips)}</strong></div><div><span>포획 체험 누적</span><strong>${num(p.income.capture)}</strong></div><div><span>오늘 지출</span><strong>−${num(p.dayExpenses)}</strong></div>`;
}
function chooseExpansion(){const plot=s().layout.find(b=>canExpand(s(),b));if(plot){ui.biome=plot;ui.tool=null;ui.tab='overview';renderUi(true);}else toast('모든 부지를 열었어요. 원하는 환경과 포켓몬으로 꾸며보세요.');}
function renderPokemon(p){
 const injured=p.pokemon.filter(a=>a.injured).length;
 return `<div class="panel-heading"><h3>함께 사는 포켓몬</h3><span class="badge">${new Set(p.pokemon.map(a=>a.species)).size}종 · ${p.pokemon.length}마리</span></div><p class="muted">건강한 개체가 2마리 이하이면 포획을 자동으로 제한해요.</p>${injured?`<div class="hint-card">치료 대기 ${injured}마리 ${has(p,'center')?'· 센터가 8초마다 치료해요.':'· 센터 건설을 권장해요.'}<button class="wide small" data-action="heal">응급 치료 1마리 · 60</button></div>`:''}${p.known.map(id=>{const healthy=count(p,id,true),total=count(p,id),a=p.pokemon.find(a=>a.species===id);return `<article class="pokemon-card"><div class="pokemon-top"><img src="${sprite(id)}" alt="${SPECIES[id].name}"><div><h4>${SPECIES[id].name}${SPECIES[id].rare?' ✧':''}</h4><p>${SPECIES[id].type} · ${SPECIES[id].likes.map(b=>BIOMES[b].name).join('·')}</p></div><span class="badge ${healthy<=2?'warn':''}">${healthy<=2?'부족':healthy>=6?'여유':'적정'}</span></div><div class="mini-line"><span>건강 ${healthy} · 부상 ${total-healthy}</span><span>${canCapture(p,id)?'포획 허용':'포획 보호'}</span></div><div class="mini-line"><span>${[...new Set(p.pokemon.filter(a=>a.species===id).map(a=>plotName(p,a.biome)))].join(' · ')||'알 기록 보유'}</span>${a?`<button data-move="${a.id}">1마리 옮기기</button>`:''}</div></article>`;}).join('')}`;
}
function renderBuild(p){
 return `<div class="panel-heading"><h3>사파리 꾸미기</h3><span class="badge">선택 후 지도 클릭</span></div><p class="muted">보유 부지의 빈 땅에 놓아주세요. 공공시설은 사파리당 하나씩 운영해요.</p>${Object.entries(TOOLS).map(([id,t])=>`<button class="building-option ${ui.tool===id?'active':''}" data-tool="${id}" ${PUBLIC.includes(id)&&has(p,id)?'disabled':''}><span class="icon">${t.icon}</span><span><strong>${t.name}</strong><small>${t.description}</small></span><span class="price">${PUBLIC.includes(id)&&has(p,id)?'운영 중':t.cost}</span></button>`).join('')}${has(p,'bill')?`<div class="divider"></div><div class="panel-heading"><h3>알 재생산</h3></div><label class="field"><span>획득했던 알</span><select id="egg-species">${p.known.map(id=>`<option value="${id}" ${p.egg?.species===id?'selected':''}>${SPECIES[id].name} · ${SPECIES[id].fee} + 먹이 2</option>`).join('')}</select></label><div class="two-buttons"><button data-egg-start class="primary">반복 생산</button><button data-egg-stop ${!p.egg?'disabled':''}>중지</button></div><p class="muted">${p.egg?`${SPECIES[p.egg.species].name} · ${p.eggWait||p.egg.remaining+'초 뒤 부화'}`:'종을 선택하면 24초마다 자동 재생산해요.'}</p>`:''}`;
}
function renderExplore(p){
 const e=p.expedition;
 return `<div class="panel-heading"><h3>밖으로 떠나는 탐사</h3><span class="badge">1팀 운영</span></div><p class="muted">새로운 식구를 찾아 떠나요. 사파리의 배경과 상관없이 목적지를 고를 수 있어요.</p>${e?`<div class="hint-card"><strong>${BIOMES[e.biome].name} 탐사 ${e.remaining===0?'도착':'진행 중'}</strong>${e.remaining===0?'서식 공간이 부족해 대기 중이에요. 부지 확장이나 나무·연못 추가 후 자동 합류해요.':e.remaining+'초 후 돌아와요.'}<div class="progress"><span style="width:${(30-e.remaining)/30*100}%"></span></div>${e.result!==null?SPECIES[e.result].name+' 발견!':''}</div>`:Object.entries(BIOMES).map(([id,b])=>`<button class="building-option" data-explore="${id}" ${p.money<150?'disabled':''}><span class="icon">${b.icon}</span><span><strong>${b.name} 탐사</strong><small>${Object.values(SPECIES).filter(p=>p.likes.includes(id)&&!p.rare).map(p=>p.name).join(' · ')}<br>드물게 희귀 포켓몬 발견</small></span><span class="price">150</span></button>`).join('')}<div class="divider"></div><div class="hint-card"><strong>새로운 종의 알도 기록해요</strong>탐사나 야생 방문으로 처음 만난 종도 이수재의 집에서 알을 재생산할 수 있어요.</div><div class="metric-row"><span>완료한 탐사</span><strong>${p.explorations}회</strong></div>`;
}
function renderUi(force=false){
 const p=s();renderGuide(p);$('park-name').textContent=p.name;$('date').textContent=`${Math.floor(p.time/DAY)+1}일차 · ${p.time%DAY<60?'오전':'오후'}`;$('money').textContent=num(p.money);$('food').innerHTML=`${p.food} <small>개</small>`;$('visitors').innerHTML=`${p.visitors} <small>명</small>`;$('population').innerHTML=`${p.pokemon.length} <small>마리</small>`;$('rating').innerHTML=`${p.rating}<small>%</small>`;
 $('world-status').textContent=paused?'잠시 쉬어가는 중':ui.tool?TOOLS[ui.tool].name+' 배치 중':p.rocket?'로켓단 경보 · 자동 대응을 확인하세요':p.food===0?'먹이가 부족해요 · 자원을 보충해주세요':'오늘도 평화로운 사파리';
 $('pause').textContent=paused?'▶':'Ⅱ';$('pause').setAttribute('aria-label',paused?'시간 재개':'일시 정지');
 document.querySelectorAll('.speed').forEach(b=>{b.classList.toggle('active',Number(b.dataset.speed)===speed);b.setAttribute('aria-pressed',String(Number(b.dataset.speed)===speed));});
 document.querySelectorAll('.tabs button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===ui.tab);b.setAttribute('aria-selected',String(b.dataset.tab===ui.tab));});
 if(force||!$('panel').contains(document.activeElement)||!['SELECT','INPUT'].includes(document.activeElement.tagName)){
   const scroll=$('panel').scrollTop;$('panel').innerHTML=({overview:renderOverview,pokemon:renderPokemon,build:renderBuild,explore:renderExplore}[ui.tab])(p);$('panel').scrollTop=scroll;
 }
 $('build-banner').hidden=!ui.tool;if(ui.tool)$('build-banner').querySelector('span').textContent=`${TOOLS[ui.tool].icon} ${TOOLS[ui.tool].name} · ${TOOLS[ui.tool].cost} · 빈 땅 클릭`;
 $('event-alerts').innerHTML=(p.rocket?`<div class="alert danger"><div><strong>로켓단 침입 · ${Math.max(0,p.rocket.deadline-p.time)}초 남음</strong>${has(p,'police')?'경찰이 자동으로 출동하고 있어요.':'경찰서를 짓거나 긴급 출동으로 포켓몬을 지켜주세요.'}</div>${!has(p,'police')?'<button data-action="rescue">긴급 출동 · 120</button>':''}</div>`:'')+(p.wild?`<div class="alert wild-card"><img src="${sprite(p.wild.species)}" alt="${SPECIES[p.wild.species].name}"><div><strong>야생 ${SPECIES[p.wild.species].name}의 방문</strong>이 환경이 마음에 든대요. ${Math.max(0,p.wild.expires-p.time)}초 동안 기다려요.</div><div class="actions"><button data-wild="accept" class="primary">받아들이기</button><button data-wild="decline">돌려보내기</button></div></div>`:'');
 if(p.money<150&&!p.pokemon.some(a=>!a.injured))$('event-alerts').insertAdjacentHTML('beforeend','<div class="alert"><div><strong>다시 시작할 수 있어요</strong>치료나 탐사에 쓸 회복 지원금을 받아보세요.</div><button data-action="aid">운영 지원금 +300</button></div>');
 $('logs').innerHTML=p.logs.slice(0,6).map(a=>`<div class="log-row ${esc(a.kind)}"><time>${Math.floor(a.time/DAY)+1}일차</time><span>${esc(a.text)}</span></div>`).join('');
 $('missions').innerHTML=MISSIONS.map((m,i)=>`<div class="mission ${p.rewards.includes(i)?'done':''}"><span class="check">${p.rewards.includes(i)?'✓':''}</span><span>${m.name}</span><small>${p.rewards.includes(i)?'완료':m.text}</small></div>`).join('');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.hasAttribute('data-close')){closeModal();return;}
 if(b.dataset.background){document.querySelector('[name=background]').value=b.dataset.background;document.querySelectorAll('[data-background]').forEach(a=>{a.classList.toggle('active',a===b);a.setAttribute('aria-pressed',String(a===b));});return;}
 if(b.id==='guide-action'){const g=guide(s());if(g.tool){ui.tool=g.tool;ui.tab='build';renderUi(true);}else if(g.tab){ui.tab=g.tab;renderUi(true);}else if(g.expand)chooseExpansion();else if(g.action)execute(g.action);return;}
 if(b.hasAttribute('data-guide-expand')){chooseExpansion();return;}
 if(b.dataset.tab){ui.tab=b.dataset.tab;renderUi(true);return;}
 if(b.dataset.speed){speed=Number(b.dataset.speed);renderUi();return;}
 if(b.dataset.tool){ui.tool=ui.tool===b.dataset.tool?null:b.dataset.tool;renderUi(true);return;}
 if(b.dataset.action){execute(b.dataset.action,{biome:b.dataset.biome,terrain:$('expand-terrain')?.value});return;}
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
 ui.biome=park.owned[0];ui.tab='overview';ui.tool=null;paused=false;budget=0;closeModal();save();renderUi(true);toast('첫 단계: 「나무 선택」을 누르고 지도에 나무를 심어보세요.');
});
document.addEventListener('change',e=>{if(e.target.id==='wild-toggle')execute('wild-toggle');if(e.target.id==='ticket-price')execute('ticket',{price:Number(e.target.value)});});
$('parks-button').onclick=parksModal;$('help-button').onclick=helpModal;$('credits-button').onclick=creditsModal;$('save-button').onclick=()=>save(true);
$('pause').onclick=()=>{paused=!paused;budget=0;renderUi();};$('cancel-build').onclick=()=>{ui.tool=null;renderUi(true);};
const locate=e=>{const r=canvas.getBoundingClientRect();return {x:Math.min(27,Math.floor((e.clientX-r.left)/r.width*28)),y:Math.min(17,Math.floor((e.clientY-r.top)/r.height*18))};};
canvas.addEventListener('pointermove',e=>ui.hover=locate(e));canvas.addEventListener('pointerleave',()=>ui.hover=null);
canvas.addEventListener('click',e=>{if(!world)return;const p=locate(e);ui.biome=zoneAt(s(),p.x,p.y);if(ui.tool)execute('build',{tool:ui.tool,...p});else{ui.tab='overview';renderUi(true);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open){ui.tool=null;renderUi(true);}if(e.code==='Space'&&!modal.open&&!['INPUT','SELECT','BUTTON'].includes(document.activeElement.tagName)){e.preventDefault();paused=!paused;budget=0;renderUi();}});
modal.addEventListener('cancel',e=>{if(!world||storageBlocked)e.preventDefault();});
document.addEventListener('visibilitychange',()=>{save();last=performance.now();budget=0;});window.addEventListener('pagehide',()=>save());
$('biome-legend').innerHTML=Object.values(BIOMES).map(b=>`<span><i class="biome-dot" style="background:${b.color}"></i>${b.name}</span>`).join('');
try{const raw=localStorage.getItem(KEY);if(raw)world=restore(raw);}catch(error){storageBlocked=true;openModal(`<h2>저장 데이터를 확인해주세요</h2><p>기존 저장을 읽을 수 없어 자동 저장을 멈췄어요. 원래 데이터는 브라우저에 보존돼 있습니다.</p><p>${esc(error.message)}</p><div class="hint-card">아래 버튼으로 새로 시작하면 첫 저장 시 기존 데이터를 교체합니다.</div><button class="primary wide" data-reset-confirm>기존 저장을 교체하고 새로 시작</button>`);}
if(world){ui.biome=s().owned[0];toast('사파리에 다시 오신 것을 환영해요.');}else if(!storageBlocked)newParkModal();renderUi(true);
function loop(now){
 const dt=Math.min(1000,now-last);last=now;
 if(world&&!paused&&!modal.open&&document.visibilityState==='visible'){budget+=dt/1000*speed;let changed=false;while(budget>=1){step(s());budget-=1;changed=true;}if(changed)renderUi();if(now-lastSave>=5000){save();lastSave=now;}}
 draw(ctx,s(),images,ui,now);requestAnimationFrame(loop);
}requestAnimationFrame(loop);
