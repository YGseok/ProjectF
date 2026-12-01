# ProjectF

회사 PC와 집 PC에서 GitHub를 통해 이어서 개발하는 독립 게임 프로젝트.

GitHub 저장소: https://github.com/YGseok/ProjectF

## 개발 범위

모든 개발 파일은 각 PC의 ProjectF 폴더 안에서 관리한다. 다른 프로젝트 및 채팅과 기억이나 설정을 공유하지 않는다. 개발에 필요한 진행 상황은 이 저장소의 문서로 전달한다.

카이로소프트 게임 같은 느낌으로 포켓몬 사파리존을 운영하는 경영 게임. PC 웹 첫 테스트는 Canvas 2D와 표준 JavaScript로 구현했다. 최초 방향은 [게임 구상](docs/GAME_CONCEPT.md), 현재 테스트 규칙은 [첫 테스트 기획서](docs/PLAYTEST_SPEC.md)에서 확인한다.

후속 논의의 확정 사항과 미정 항목은 [게임 요소 정리](docs/GAME_ELEMENTS.md)에서 확인한다. [1세대 도트 검토 페이지](assets/reference/pokemon-gen1/preview.html)는 브라우저에서 로컬 파일로 열 수 있다.

수영 표현 참고: [1~2세대 수영 NPC 비교](assets/reference/pokemon-swimming/preview.html), [원본·출처와 적용 범위](assets/reference/pokemon-swimming/README.md). v0.5는 역할별 머리를 유지한 수영 표현과 진화 계통별 포켓몬 카드를 제공한다.

## 첫 테스트 실행

비공개 웹 버전: [ProjectF 사파리](https://projectf-safari.afootturaco17.chatgpt.site). 기존 소유자 전용 접근을 유지한다. 로컬 버전과 저장 공간은 별개다.

1. PC에 Node.js 22 이상과 Chrome을 준비한다. 외부 패키지 설치는 필요 없다.
2. Windows에서는 ProjectF 폴더의 **Play-ProjectF.cmd**를 더블클릭한다. 또는 저장소 루트에서 아래 명령을 실행한다.

   ```powershell
   node web/tools/play.mjs
   ```

3. Chrome의 http://127.0.0.1:4173/ 에서 플레이한다. 새 서버를 실행한 콘솔은 닫지 않는다. 이미 같은 서버가 실행 중이면 재사용한다.
4. 이름과 시작 환경을 골라 개장한다. 이수재의 집·경찰서·센터와 직원은 처음부터 제공된다. 시설 탭에서 나무·연못·먹이 시설을 배치하고, 알 생산과 건물 업그레이드를 조작한다. 먹이 시설은 재고가 부족하면 자금을 써서 자동 보충한다.
5. 화면 한쪽의 **탐사 상세**를 눌러 지역·레벨 선택 후 자동 탐사를 시작한다. 고정 패널에서 현재 행동·만난 포켓몬·최근 결과를 계속 볼 수 있다. 큰 탐사 화면은 메인 하단에 있다.

- 저장은 브라우저별 localStorage에 보관하며 PC 간 자동 동기화하지 않는다. 구역 12개를 인접 조건으로 자유 확장하고, 각 부지 환경을 직접 선택한다.
- 현재 v0.5는 같은 진화 계통을 한 카드로 묶고 각 단계의 보유 수와 선택한 단계의 건강·성장·서식지·이동·진화를 표시한다. 상세 항목은 아이콘으로 간결하게 표현하고 마우스·키보드 설명을 제공한다. 정착·성장·번식이 관람 동선·체류·수입과 다음 투자로 이어지는 기존 경영 구조를 유지한다. 1세대 22종·자동 탐사·직원 치료와 치안·사건 타임라인·동전 /s·/m 수입 표시를 제공한다.
- 부지 환경은 숲·늪·바닷가·수상·산. 수상은 물로만 이루어진 배경이다. 같은 환경을 여러 부지에 지정할 수 있다.
- 수상과 해안의 물 영역은 고정 잔교·시설 발판과 수면을 구분한다. 손님과 평상시 순찰은 잔교, 수상 구조·추적과 수상 탐사는 수영으로 표현한다. 럭키는 수면에 떠서 동행하고 환자는 작은 구조용 튜브로 이송한다. 포켓몬은 물·지상·비행 역할에 맞는 영역으로 이동한다.
- 저장 형식은 version 5를 유지한다. version 1~4의 자금·포켓몬·진행 중 작업을 보존해 이전한다. 유효하지 않은 기존 포켓몬 위치는 같은 부지 안에서 보정한다. 검증은 [v0.5 기록](docs/PLAYTEST_V05_VERIFICATION.md) 참고.
- 빌드만 실행: `node web/tools/build.mjs`. 서버만 실행: `node web/tools/serve.mjs`.
- 자동 검증: `node --test web/tests/*.test.mjs`.
- 포트 변경: 해당 PC의 실행 환경 변수 `PORT`에 다른 포트 지정. PC별 값은 커밋하지 않는다.
- `web/dist/`, `web/node_modules/`, `web/outputs/`, `.local/`은 Git에서 제외한다. 소스·기획·리소스·검증 기록은 저장소에서 관리한다.

## 다른 PC에서 처음 시작할 때

1. Git을 설치하고 이 프로젝트의 GitHub 저장소에 접근할 수 있는 계정으로 인증한다.
2. 원하는 상위 폴더에서 아래 명령으로 복제한다. Sourcetree의 Clone 기능에 같은 주소를 입력해도 된다. 이미 ProjectF를 복제한 PC에서는 이 단계를 반복하지 않는다.

   ```powershell
   git clone https://github.com/YGseok/ProjectF.git ProjectF
   cd ProjectF
   ```

3. ProjectF 폴더를 개발 도구에서 열고 AGENTS.md와 docs/HANDOFF.md를 읽는다.
4. 아래 설정을 해당 PC의 ProjectF 폴더에서 한 번 실행한다.

```powershell
git config --local pull.ff only
```

Git 커밋 작성자 이름과 이메일은 각 PC에서 사용할 GitHub 계정에 맞게 설정한다. 현재 PC의 경로는 D:\Claude\ProjectF이며, 다른 PC에서는 경로가 달라도 된다.

## 매번 작업을 시작할 때

```powershell
git status
git pull --ff-only
```

진행 중인 로컬 변경이 있다면 먼저 확인한다. pull이 실패하면 원인을 해결한 뒤 작업을 이어간다. 최신 docs/HANDOFF.md에서 이전 PC의 완료 사항과 다음 작업을 확인한다.

## 작업을 마치거나 PC를 바꿀 때

1. 실행 및 변경에 필요한 검증을 한다.
2. docs/HANDOFF.md에 완료 사항, 검증 결과, 다음 작업과 미해결 사항을 기록한다.
3. 아래 명령으로 변경을 검토하고 저장한다. 커밋 메시지는 실제 작업 내용으로 바꾼다.

```powershell
git status
git diff
git add --all
git diff --cached
git commit -m "작업 내용 요약"
git push
```

push 성공을 확인한 뒤 다른 PC로 이동한다. commit은 현재 PC에 저장하며, 다른 PC에서 받으려면 push까지 완료해야 한다.

## 파일 관리

- GitHub에는 소스 코드, 필요한 게임 리소스, 재현 가능한 프로젝트 설정과 문서를 올린다.
- 인증 정보와 PC별 환경 설정, 임시 파일은 .gitignore로 제외한다.
- 게임 엔진을 결정하면 캐시와 빌드 결과물 등 엔진별 제외 항목을 추가한다.
- 대용량 리소스를 도입할 때는 업로드 전에 Git LFS 적용 여부를 결정하고 두 PC에 같은 구성을 적용한다.
- PC를 번갈아 사용하는 동안에는 한 PC의 push를 완료한 뒤 다른 PC에서 pull한다.
