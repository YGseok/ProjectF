# 1세대 도트 리소스 검토 v01

현재 v0.2 게임은 1세대 22종을 사용한다. 추가 16종은 이상해풀·이상해꽃·리자드·리자몽·어니부기·거북왕·캐터피·단데기·버터플·구구·피죤·피죤투·라이츄·럭키·잉어킹·갸라도스다. 럭키 아이콘은 간호순의 보조 NPC 표현에도 사용한다. 전체 파일별 원본 URL·SHA-256은 [sources.json](sources.json)에 기록한다.

첫 플레이 테스트에는 아래 4종에 프리져·뮤를 추가한 6종을 사용한다. 기존 preview.html은 최초 4종 비교 자료로 유지한다. 게임 빌드가 이 폴더의 원본 PNG를 복사하며 출처·해시를 게임 결과물에도 포함한다.

| 추가 파일 | 포켓몬 | 원본 URL | SHA-256 |
| --- | --- | --- | --- |
| 144-articuno.png | 프리져 | https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/icons/144.png | 12CBBB7CFA7FE58E11D32DB562D62A8DD8A7D8E7FDCBDC54F6592EDEDC5D0D8E |
| 151-mew.png | 뮤 | https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/icons/151.png | 386875D88342A40B54DB6B3ED4BCE1085D4C57D29D5680A10C25F400327153EC |

검토 페이지: [preview.html](preview.html). 브라우저에서 직접 열 수 있으며 서버나 패키지 설치가 필요 없다.

## 용도와 상태

- 작은 도트에서 종별 특징과 실루엣을 확인하는 기존 리소스 샘플이다.
- 이상해씨·파이리·꼬부기·피카츄 4종만 확보했다. 첫 테스트의 확정 등장 목록 또는 151종 전체 구현이 아니다.
- 원본은 투명 배경의 32×32 메뉴 아이콘이다. 원본 파일은 수정하지 않았으며, 검토 페이지에서 정수 배율로 확대한다.
- 사파리의 최종 시점·캐릭터 크기·보행 애니메이션은 아직 정하지 않았다. 메뉴 아이콘을 완성된 보행 스프라이트로 취급하지 않는다.
- PokeAPI/sprites에서 제공하는 기존 포켓몬 리소스이며, AI로 생성한 독자 리소스가 아니다. 출처 저장소의 공개 여부를 이 프로젝트에 대한 이용 허락으로 해석하지 않는다.
- 새 그림은 기본 image_gen 도구로 제작을 시도했으나 출력 안전 필터에서 차단되어 결과가 없다. CLI/API 대체 생성은 실행하지 않았다. 요청 프롬프트는 [generation-attempt.txt](generation-attempt.txt)에 기록한다.

## 출처

- 제공 저장소: [PokeAPI/sprites](https://github.com/PokeAPI/sprites).
- 설명: [PokeAPI Sprites](https://pokeapi.co/sprites).
- 취득일: 2026-11-30, 한국 시간 기준.
- 소스 경로의 generation-iii는 그림의 원본 게임 세대다. 선택한 포켓몬 4종은 모두 1세대이며, 이후 세대 포켓몬을 사용하도록 결정한 것이 아니다.

| 파일 | 포켓몬 | 원본 URL |
| --- | --- | --- |
| 001-bulbasaur.png | 이상해씨 | https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/icons/1.png |
| 004-charmander.png | 파이리 | https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/icons/4.png |
| 007-squirtle.png | 꼬부기 | https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/icons/7.png |
| 025-pikachu.png | 피카츄 | https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/icons/25.png |

원격 master의 변경 여부와 별개로 아래 SHA-256으로 현재 저장한 파일을 식별한다.

```text
C1691F74832B953BFBF7F89180F371EE6BD86F767C6082160F7815E480C7284D  001-bulbasaur.png
99E7FF231D6F9027DC499E57B43969625847460B74B11CC14FA456E732EFF7E5  004-charmander.png
2EFFCDB356C44E3A4ED1545492B47B7D1F7DCE89B04A60C541E49D306BD4A2DD  007-squirtle.png
5E083B3FE8032F844624A26AFF98DAF735C1F986B0AD674B8D2EADB21FF953CD  025-pikachu.png
```
