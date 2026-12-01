# 1~2세대 수영 NPC 레퍼런스

사용자 요청: 보트보다 수영에 가까운 표현. 기존 포켓몬 1~2세대의 수영을 참고할 것. 확인일 2026-12-01.

- [비교 페이지](preview.html): PNG 원본 6프레임과 단순 교대 예시. HTML 자체에 원본 PNG를 포함해 오프라인에서 열 수 있다. 교대 예시는 원작 애니메이션 속도를 재현하지 않는다.
- [정적 비교 그림](comparison.svg): 원본 픽셀을 4배 정수 배율로 배치한 SVG 문서.
- [PNG 비교 그림](comparison.png): 위 SVG 문서의 래스터 내보내기. 원본 PNG 자체는 수정하지 않았다.
- 원본·고정 커밋·다운로드 URL·SHA-256: sources.json.

| 파일 | 실제 출처 | 용도 |
| --- | --- | --- |
| gen1-swimmer.png | pret/pokered, gfx/sprites/swimmer.png | 1세대 레드·블루의 수영 NPC |
| gen2-swimmer-guy.png | pret/pokecrystal, gfx/sprites/swimmer_guy.png | 2세대 크리스탈의 남성 수영 NPC |
| gen2-swimmer-girl.png | pret/pokecrystal, gfx/sprites/swimmer_girl.png | 2세대 크리스탈의 여성 수영 NPC |
| gen2-surf.png | pret/pokecrystal, gfx/sprites/surf.png | 파도타기와 수영 NPC의 표현 비교 |

확인한 PNG는 모두 16×96px, 16×16px 셀 6개이며 회색조다. 실제 게임의 컬러 팔레트 적용은 별도다. 수집한 1세대 수영 NPC와 2세대 남성 수영 NPC PNG는 SHA-256이 동일하다. 머리·어깨가 수면에 가까이 드러나고, 걷는 인물처럼 다리를 길게 표시하지 않는 표현을 참고한다.

ProjectF v0.5에 직원의 머리·모자·머리색을 유지한 수영 자세와 작은 물결을 적용했다. 원본 수영 시트는 비교 자료로 보존하고, 실제 게임은 web/src/swimming.js에서 기존 역할별 머리를 남기고 하체를 가린 뒤 팔·물결을 코드로 그린다. 수상 구조·추적·로켓단과 수상 탐사 주인공에 적용한다. 럭키는 하단을 수면에 가리고, 환자는 작은 구조용 튜브로 이송한다. 비교 HTML·SVG·PNG의 '게임 미반영' 표시는 자료 확보 당시의 원본 비교 상태이며 현재 게임 스크린샷이 아니다.

자료 재생성: 저장소 루트에서 `node assets/reference/pokemon-swimming/build-preview.mjs`.

PNG까지 내보내려면 두 번째 인자로 `sharp`가 설치된 Node 모듈 루트의 package.json 절대 경로를 전달한다. 이 경로는 실행 인자이며 PC별 경로를 저장소 설정에 기록하지 않는다. 일반 비교 페이지·SVG 생성과 열기에는 외부 패키지가 필요 없다.

검증: PNG 4개 원본 해시·16×96 크기 확인. 내보낸 1040×480 비교 PNG의 글자·프레임 배치·픽셀 경계를 직접 확인했다. 브라우저 보안 정책이 file: 주소의 자동 열기를 차단하여 HTML의 브라우저 실화면 검증은 수행하지 못했다. 다른 브라우저·우회 URL로 재시도하지 않았다.

원본 연결 확인: [1세대 스프라이트 정의](https://github.com/pret/pokered/blob/1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7/gfx/sprites.asm), [2세대 스프라이트 정의](https://github.com/pret/pokecrystal/blob/96e5274b540c3b7f82be6622c18b6c419ea81f72/gfx/sprites.asm), [크리스탈 수영 NPC 배치](https://github.com/pret/pokecrystal/blob/96e5274b540c3b7f82be6622c18b6c419ea81f72/maps/Route40.asm).
