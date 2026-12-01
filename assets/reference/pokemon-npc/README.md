# NPC 도트 참고·적용

출처: [pret/pokefirered](https://github.com/pret/pokefirered/tree/master/graphics/object_events/pics/people). 기존 포켓몬 파이어레드 오버월드 자료이며 ProjectF가 새로 그린 원본이 아니다. 각 PNG의 정확한 주소와 SHA-256은 sources.json에 기록한다.

- 게임에 적용: nurse(간호순), red_normal(탐사 주인공), rocket_m(로켓단), boy·lass·camper·woman_1·youngster(손님 5종).
- 참고만 사용: policeman(제복·모자), woman_2(인물 비율). 빌드에는 포함하지 않는다.
- 여경: 위 참고 자료와 같은 16×32 셀에 들어가는 ProjectF의 코드 기반 도트. 청록색 머리, 푸른 제복·모자, 금색 배지. web/src/npc.js에 정면·후면·측면을 정의하고 오른쪽은 반전한다.
- 손님·주인공은 원본의 방향별 보행 프레임을 사용한다. 간호순 원본은 정면·후면·측면·인사 프레임만 있어 방향별 정지 프레임과 발 부분의 작은 움직임으로 보행을 표시한다. 원본에 보행 프레임을 새로 그렸다는 뜻이 아니다.
- 이미지 확대 시 보간을 끄고, 바닥 기준으로 같은 좌표계에 배치한다. 이동 보간·방향·애니메이션 정보는 화면 전용이며 저장된 게임 상태를 바꾸지 않는다.

포켓몬 1세대 한정은 등장 포켓몬의 세대 범위이며, 기존 포켓몬 메뉴 아이콘과 NPC 표현은 3세대의 작은 도트를 참고한다.
