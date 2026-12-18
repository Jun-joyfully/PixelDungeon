# PixelDungeon Full 변경 내역 (CHANGELOG)

> 새 버전은 **맨 위에** 추가합니다. 각 버전은 아래 분류를 사용합니다.
> `그래픽` · `구조` · `기능` · `버그 수정` · `밸런스` · `사운드` · `안정성`
>
> 항목마다 **바뀐 파일과 위치**, **변경 전 → 변경 후**, **이유**, **영향 받는 부분**을 적습니다.

<!--
## 새 버전 템플릿 (복사해서 맨 위에 붙여넣기)

## v0.0.0 — YYYY-MM-DD

### [분류] 한 줄 요약
- **파일:** `src/engine/파일.js` → `함수이름()` (또는 `src/ui/파일.jsx` → `컴포넌트`)
- **변경 전:** …
- **변경 후:** …
- **이유:** …
- **영향 받는 부분:** …
-->

---

## v0.9.3 — 2026-12-18

### [그래픽] 갑옷 5종을 Ludo.ai 픽셀아트로 교체 (등급마다 다른 모양)
- **파일:**
  - `public/assets/gear/armor_1.png` ~ `armor_5.png` (새 파일)
  - `artwork/gear/armor_*_ludo.png` (새 파일, Ludo.ai 768px 원본)
  - `src/engine/gearArt.js` → `gearSprite()`, `loadGearArt()`, `ARMOR_PNG`(새 객체)
  - `src/engine/core.js` → `drawArmorIcon()` 앞부분, `drawForgeBackdrop()`의 `itemOf`
- **변경 전:** 갑옷은 32x32 아이콘(`ARMOR_ROWS`) 하나에 색만 바꿔 5등급에 썼다. 모루 위에는 그 아이콘을 3.5배로 늘려 올렸다.
- **변경 후:** 사용자 레퍼런스(armor_ref: 어깨 갑옷이 달린 정면 흉갑, 진한 외곽선, 큰 픽셀)의 그림체로 등급마다 다른 갑옷을 그렸다.
  - **일반:** 가죽 흉갑
  - **희귀:** 사슬 몸통 + 은빛 어깨 갑옷, 청록 보석, 가죽 벨트
  - **영웅:** 연보라 판금 + 금테, 분홍 보석
  - **전설:** 검은 비늘 + 붉은 용의 눈 보석, 주황 불씨
  - **신화:** 은백 판금 + 청록 보석, 금 장식
  - 크기: 원본 768px의 24픽셀 칸을 1칸=1픽셀로 줄여 약 24~28 x 24~27로 만들었다.
  - 아이콘은 32x32 가운데에 1:1로 찍는다. 모루 위에는 4배로 올린다(`itemOf`가 검·갑옷 모두 `gearSprite` 사용, 배율은 검 1·갑옷 4).
  - PNG를 못 읽으면 기존 `ARMOR_ROWS` 아이콘으로 대체된다.
- **이유:** 등급마다 갑옷 모양이 같아 구분이 안 되던 문제를 고치고, 새 검 그림과 화풍을 맞추기 위해.
- **영향 받는 부분:**
  - 인벤토리·장비·상자 결과의 갑옷 아이콘, 캐릭터 정보의 장착 갑옷, 대장간 방어구 탭의 모루 그림
  - 보스 유물 방어구(rank 6)와 빈 슬롯 외곽선은 기존 아이콘 그대로다.
  - 생성 메모: Ludo "Generate from References"는 픽셀이 큰 레퍼런스를 넣으면 결과를 확대해 잘라 버려서, "Generate with Style" 모드를 썼다.
  - 세이브(`S`) 구조와 수치는 변경 없다. 영웅 스프라이트는 손대지 않았다(칼·마법 손 규칙 무관).

## v0.9.2 — 2026-12-18

### [그래픽] 검 그림 4종 + 보스 유물 무기를 Ludo.ai 픽셀아트로 교체
- **파일:**
  - `public/assets/gear/sword_1.png`·`sword_2.png`·`sword_3.png`·`sword_5.png`·`sword_6.png` (새 파일)
  - `artwork/gear/sword_*_ludo.png` (새 파일, Ludo.ai 1024px 원본)
  - `src/engine/gearArt.js` → `gearSprite()`, `loadGearArt()`(새 함수), `RANK`
  - `src/main.jsx` → 시작 순서
  - `src/engine/core.js` → `drawSwordIcon()` 맨 앞
- **변경 전:** 일반·희귀·영웅·신화 검은 `gearArt.js`가 코드로 그린 가늘고 긴 검이었고, 등급끼리 색만 다르고 모양이 비슷했다. 보스 유물 무기 카드는 32x32 단순 아이콘(`drawSwordIcon(cv, 6)`)이었다.
- **변경 후:**
  - **일반:** 단검
  - **희귀:** 은빛 기사 장검
  - **영웅:** 보라 물결 칼날(플랑베르주)
  - **신화:** 청록→분홍 그라데이션 칼날
  - **보스 유물 무기:** 끝으로 갈수록 두꺼워지는 진홍 크리스탈 장검
  - **전설(드래곤 슬레이어):** 사용자 요청대로 기존 코드 그림(용이 칼날을 무는 rank4)을 그대로 유지
  - Ludo.ai 원본은 4픽셀이 1칸인 그림이라, 1칸=1픽셀로 줄여(일반 단검은 8픽셀) 진짜 도트 크기로 만들었다. 크기: 37x151 · 59x245 · 63x241 · 78x318 · 67x253.
  - `loadGearArt()`가 PNG를 미리 읽어 RGBA로 바꾸고, `gearSprite()`는 PNG가 있으면 PNG를, 없으면 기존 코드 그림을 돌려준다. `RANK`에 `'보스': 6` 추가(6은 PNG 전용, 코드 그림 없음).
  - `main.jsx`가 모드 로드 다음에 `await loadGearArt()`를 해서, 첫 화면부터 새 그림으로 그려진다(아이콘이 예전 그림으로 캐시되지 않음).
  - `drawSwordIcon(cv, 6)`은 보스 그림이 있으면 일반 검 아이콘과 같은 `drawGearSword()`(96x96, 45°)로 그린다. 다른 rank를 그릴 때 `imageRendering`을 원래대로 돌려 놓는다.
- **이유:** 검 등급마다 모양 차이를 크게 하고, 참고 이미지(크리스탈 검) 느낌으로 다듬기 위해.
- **영향 받는 부분:**
  - 대장간 모루 위 검(1:1), 인벤토리·장비·상자 결과의 검 아이콘, 캐릭터 정보의 보스 유물 무기 카드
  - PNG를 못 읽으면 콘솔 경고 후 코드 그림으로 대체된다.
  - 모드 아이콘(`ITEM_ICON_MOD`)이 우선인 것은 그대로다.
  - 세이브(`S`) 구조와 수치는 변경 없다.
  - 영웅 스프라이트는 손대지 않았으므로 칼(왼손)·마법(오른손) 규칙과는 무관하다.

## v0.9.1 — 2026-12-18

### [그래픽] 스킬 전용 모션 7종 적용 (25개 스킬)
- **파일:** `scripts/build-sprites.js` (`splitFx`, `buildAtlas`), `public/assets/hero_atlas.{png,json}`, `public/assets/hero_skillfx.png`(신규), `src/engine/core.js` (`HERO_ATLAS`, `HERO_FPS`, `HERO_BLADE`, `SKILL_MOTION`, `HeroView`, `fxSkillCast/fxSkillHit`), `src/engine/battle.js` → `playerSkill()`
- **변경 전 → 후:** 모든 스킬이 8프레임 `skill` 동작 하나 → S1·S2·S3·S4·S5·S6·S9 모션 7종(12프레임)을 스킬 25개에 나눠 적용. S7·S8 대응 스킬(질풍 베기·전격 찌르기·칼날 선풍)과 모드 스킬은 예전 동작 그대로.
- **레이어 분리:** 시트를 몸(`hero_atlas`)과 이펙트(회색조 `hero_skillfx`)로 나눠, 이펙트를 스킬 색으로 물들여 몸 위에 덮어 그림. 기존 9개 동작은 픽셀 단위로 동일함을 확인.
- **타이밍:** 발사 프레임(S1=10, S2=5, S3=6, S4=6, S5=8, S6=9, S9=8)까지 기다린 뒤 피해·이펙트·몬스터 피격이 터짐. 2배속이면 모션도 2배로 재생. 스킵 모드는 기존대로 즉시 계산.
- **영향:** 칼은 항상 왼손(화면 오른쪽), 마법 이펙트는 시트 그대로(좌우 반전 없음). 무기 오라 위치표(`HERO_BLADE`)는 몸 레이어에서 자동 추출, 칼이 빛으로 바뀌는 프레임은 오라 없음. `S` 저장 구조 변경 없음.

## v0.9.0 — 2026-12-17

### [그래픽] 타이틀 배경을 코드로 그린 픽셀 아트로 교체
- **파일:** `src/engine/titleArt.js`(새 파일) → `makeTitle()`, `src/engine/heroBack.js`(새 파일), `src/engine/core.js` → `drawTitleBackdrop()`, `src/styles.css` → `#scene-title`
- **변경 전:** 단색 사각형 몇 개로 된 정적 배경.
- **변경 후:** 픽셀마다 광선을 쏴서 그린 석조 복도 → 내려가는 계단 → 초록빛 철창 아치. 벽 횃불·랜턴이 일렁이고(초당 10회 다시 그림, 타이틀이 보일 때만), 모험가 뒷모습(사용자 캐릭터 시트에서 추출, 46x72·20색)이 장면 빛을 받아 칠해짐. 비네트를 약하게 줄임.
- **이유:** 시작 화면 분위기 개선.
- **영향:** `Canvas`(`src/ui/common.jsx`)가 draw 함수의 반환값(정리 함수)을 effect 정리로 부르도록 바뀜. '동작 줄이기' 설정이면 정지 그림.

### [그래픽] 대장간 강화 장면: 모루 위 장비 + 망치 모션
- **파일:** `src/engine/forgeArt.js`(새 파일) → `makeForge()`, `src/engine/core.js` → `drawForgeBackdrop()`·`forgeAnchor()`·`fxForgeTap()`, `src/engine/actions.js` → `forgeOnce()`·`forgeAuto()`, `src/ui/Scenes.jsx` → `ForgeScene`, `src/styles.css` → `.altar`
- **변경 전:** 보라 마법진 안에 장비 아이콘이 떠 있고, 🔨 이모지가 CSS 로 까딱임.
- **변경 후:** 아치·보라 깃발·은은한 보라 횃불이 있는 석조 대장간(640x360, 그림 좌표 320x180 의 2배로 잘게), 룬 모루 위에 지금 탭의 장착 장비(검은 눕혀서, 갑옷은 세워서). 강화할 때 짧고 뭉툭한 쇠망치가 내려치고(0.15초) 주황 섬광이 장면을 밝힘, 불꽃 이펙트는 타격 지점에서. 평소 초당 12회, 타격 직후 초당 20회 다시 그림(대장간이 보일 때만, 그림 준비는 처음 보일 때 한 번).
- **이유:** 강화 손맛·분위기 개선.
- **영향:** `#forge-hammer`·`#forge-item-canvas`·`.magic-circle` 제거. 이펙트 기준점은 배경 그림 좌표에서 계산.

### [그래픽] 검 5종 그림 새로 그림
- **파일:** `src/engine/gearArt.js`(새 파일) → `gearSprite()`, `src/engine/dragonHead.js`(새 파일, 보스 용 스프라이트에서 뽑은 머리), `src/engine/core.js` → `drawItemIcon()`·`drawGearSword()`·`drawForgeBackdrop()`, `src/engine/forgeArt.js` → 모루 위 장비
- **변경 전:** 32x32 아이콘을 등급 색만 바꿔 씀. 모루 위에도 그 아이콘을 3.5배로 키워 올림.
- **변경 후:** 이름별로 코드로 그린 세로 검 그림(약 30~48x127~253, 6단계 명암·빛 번짐·반짝이). 철 단검 / 푸른 룬의 백은 롱소드 / 보라→분홍 빛 물결 플랑베르주 / 보스 용 머리가 입을 벌려 날을 문 드래곤 슬레이어 / 금 십자 가드에 시안→마젠타 빛 칼날의 엑스칼리버. 모루 위엔 1:1, 작은 아이콘은 96x96 에 45° 눕혀 부드럽게 줄여 그림.
- **영향:** 모드 아이콘·보스 유물 무기·빈 슬롯·갑옷은 기존 아이콘 그대로. `forgeArt` 의 item 형식이 `{ kind, w, h, data, s }` 로 바뀜.

### [기능] 튜토리얼
- **파일:** `src/engine/tutorial.js`(새 파일) → `STEPS`·`TIPS`·`tutCheck()` 등, `src/ui/Tutorial.jsx`(새 파일), `src/ui/App.jsx`, `src/ui/Scenes.jsx` → `MenuBtn`(tut)·`ForgeScene`·`TitleScene`, `src/engine/core.js` → `defaultState()`·`load()`, `src/styles.css` → `.tut-card`·`.tut-glow`
- **변경 전:** 안내 없음.
- **변경 후:** 새 게임이면 8단계 안내(던전 입장 → 전투 → 마을 귀환 → 소환 상자 → 대장간 → 1회 강화 → 끝). 화면 위쪽 카드에 글이 나오고 눌러야 할 버튼이 반짝이며, 그 버튼이 화면 밖이면 가운데로 스크롤(모바일). 좁은 화면(≤580px)에선 카드를 작게. 단계는 화면 상태(현재 화면·열린 창·강화 횟수)를 보고 넘어가며 '건너뛰기' 가능. 안내가 끝나면 훈련소·스킬·도감·유물·룬·코스튬·펫·업적·레이드·퀘스트·룰렛·배속·캐릭터 정보를 처음 열 때 팁 카드 한 번. 타이틀 '📘 튜토리얼 다시 보기' 로 처음부터.
- **영향:** 저장에 `tutorial: { step, seen, off, mark }` 추가. 튜토리얼 전에 만든 저장은 안내·팁 없이 시작(다시 보기를 누르면 켜짐).

## v0.8.1 — 2026-12-17

### [버그 수정] 전투 중 브라우저가 완전히 멈춤
- **파일:** `src/vendor/pixelfx.js` → `shadowTendrils` 의 `spine()`, `Surface.line()`
- **원인:** 촉수 끝점에서 `u = s / L` 이 1 을 살짝 넘어 `Math.pow(1 - u, 0.75)` 가 NaN. 촉수가 거의 다 숨어 끝점만 수면 위에 있을 때 그 NaN 폭으로 `line()` 을 그리는데, `line()` 의 브레즌햄 루프는 좌표가 NaN 이면 끝나지 않아 메인 스레드가 영원히 멈춤 (브금·F12 포함)
- **변경:** `Math.pow(Math.max(0, 1 - u), 0.75)` 로 NaN 원인 제거 + `line()` 이 유한하지 않은 좌표면 그리지 않고 반환 (다른 이펙트의 같은 유형 멈춤 방지)
- **영향 받는 부분:** 스킬 '암흑 참격', '심연의 어둠폭풍' 연출. 재현: seed 23757 의 15번째 프레임에서 멈춤 → 수정 후 4000 seed 통과

---

## v0.8.0 — 2026-12-17

### [기능] 일일·주간 퀘스트
- **파일:** `src/engine/quests.js`(새) · `src/ui/modals/QuestsModal.jsx`(새) · `src/ui/Scenes.jsx` → `MenuScene`(📋 버튼) · `src/engine/core.js` → `defaultState().quests`
- **내용:** 일일 3개(처치 50 · 강화 10 · 최고층 +3) + 전부 완료 보너스, 주간 4개(처치 1500 · 강화 150 · 레이드 5 · 최고층 +30) + 전부 완료 보너스. 보상은 열쇠·강화권·골드·조각·룬
- **전투 화면 미션 탭:** `QuestsModal.jsx` → `QuestPeek`. 왼쪽 가장자리 탭 → 어두운 막 + 작은 플로팅 창(`UI.questPeek`). 열려 있을 때 ESC 는 창만 닫음(`App.jsx` `onKey`)
- **[그래픽] 마을 버튼 색 재배치:** `styles.css` 새 색 `blue/teal/indigo/pink/lime/bronze`, `Scenes.jsx` `MenuScene` 의 `cls`
- **방식:** 새 카운터 없이 `S.achievements` 카운터와 `maxStage` 의 (현재값 − 기간 시작 스냅샷). 일일은 자정, 주간은 월요일 자정에 `syncQuests()` 가 초기화

---

## v0.7.1 — 2026-12-17

### [그래픽] 일일 룰렛을 마을 화면 오른쪽 가장자리로 이동
- **파일:** `src/ui/modals/RouletteModal.jsx` → `RouletteTab`(새) · `src/ui/Scenes.jsx` → `MenuScene` · `src/styles.css` → `.roulette-tab`
- **변경 전:** 메뉴의 `🎡 일일 룰렛` 버튼
- **변경 후:** 오른쪽 끝에 바퀴가 1/3쯤 튀어나와 있고 클릭하면 룰렛 창이 열림. 무료 회전이 남으면 회전·금빛 맥동·흔들림 + FREE 배지, 사용 후엔 어둡게 정지. 메뉴 버튼은 삭제
- **이유:** 진입점이 눈에 잘 띄지 않아서

---

## v0.7.0 — 2026-12-17

### [기능] 일일 룰렛
- **파일:** `src/engine/roulette.js`(새 파일) · `src/ui/modals/RouletteModal.jsx`(새 파일) · `src/ui/Scenes.jsx` → `MenuScene`(🎡 버튼) · `src/engine/core.js` → `defaultState().roulette`
- **내용:** 하루 1번 무료(로컬 날짜 기준) + 열쇠 3개로 최대 3번 추가. 8칸(골드 ×40·×120, 열쇠 3, 룬 5, 강화권 5·15, 한 번 더, 잭팟). 잭팟이면 4칸 잭팟 룰렛(무지개별 조각 3 · 열쇠 50 · 강화권 50 · 룬 30). 연속 출석 7일째 보너스(열쇠 30 + 강화권 20 + 룬 10)
- **보상 확정 방식:** `spin()` 이 결과를 먼저 정해 지급·저장하고, 화면은 그 칸에 멈추는 연출만 한다

### [기능] 무료 강화권
- **파일:** `src/engine/core.js` → `enhanceTry()`, `S.hero.tickets` · `src/engine/actions.js` → `forgeOnce()`, `forgeAuto()` · `src/ui/Scenes.jsx` → 대장간·상단 바
- **내용:** 강화권이 있으면 골드 대신 1장씩 먼저 쓴다. 강화 횟수 업적은 올라가고 골드 소모 업적은 오르지 않는다

### [기능] 무지개별 조각 새 사용처
- **스킬 옵션 확정 재조정:** 조각 2개로 S 이상(S 75% / SS 25%) — `core.js` `rollOption(minRank)`, `actions.js` `doRerollGuaranteed()`, `CoreModals.jsx` `RerollModal`
- **펫 각성 ★1~5:** 조각 2/3/4/5/6 + 같은 펫 중복 1/1/2/2/3. 별 하나당 동행 효과·지원 스킬 위력 +6% — `core.js` `petAwaken()`, `petBonus()`, `battle.js` `petSupport()`, `PetsModal.jsx`
- **룬 공명 Lv.1~10:** 조각 2,2,3,3,4,4,5,5,6,6. 룬 스탯(세트 효과 제외) +1.5%/레벨 — `core.js` `runeBonus()`, `RunesModal.jsx`
- **한정 코스튬·오라:** 🌈 무지개별 수호자(스킨, 조각 20, 전체 +8%) · 🌈 무지개별 오라(조각 12, 치피 +30) — `core.js` `COSTUMES`, `AURA_FX`, `drawWeaponAura()`, `CostumesModal.jsx`
- **영향 받는 부분:** 도감 코스튬 항목이 2개 늘어(67 → 69) 도감 달성률 계산이 약간 바뀐다

## v0.6.0 — 2026-12-17

### [기능] 층 사이 랜덤 이벤트 7종
- **파일:** `src/engine/events.js`(새 파일) · `src/engine/battle.js` → `victory()`, `afterStage()`, `startBattle(evMon)`, `monsterFled()` · `src/ui/modals/EventModal.jsx`(새 파일) · `src/ui/App.jsx` → `onKey()` · `src/engine/core.js` → `defaultState()`, `sanitize()`, `stats()`(`S.eventBuff`)
- **내용:** 새 최고층(11층부터)의 일반 층을 깰 때 8% 확률. 황금 슬라임(3턴 안에 처치 시 골드 ×10) · 수상한 상자/미믹 · 도박꾼 고블린 · 현상수배범 · 부상당한 모험가 · 축복의 샘(공격 +30%, 10층) · 행운의 클로버(골드 ×2, 5회)
- **스킵 모드:** 선택 창이 5초 동안 뜨고, 고르지 않으면 기본 선택(★)으로 진행. 키보드는 Enter/ESC = 기본 선택, 1·2 = 번호 선택
- **이벤트 전투:** 층 사이의 추가 전투. 층은 오르지 않고 끝나면 원래 진행(다음 층/결과창)으로 이어진다. 지면 일반 패배와 같다
- **영향 받는 부분:** 이벤트 골드·열쇠로 골드 수입이 소폭 늘어난다 (기본 선택만 쓰는 스킵 모드는 슬라임·상자·버프만 해당, 대략 +20% 이하). 시험용: 콘솔에서 `__pdEvt.force = 'slime'`(이벤트 강제), `__pdEvt.chance`

### [기능] 타이틀 화면 패치노트
- **파일:** `src/patchnotes.js`(새 파일) · `src/ui/modals/PatchNotesModal.jsx`(새 파일) · `src/ui/Scenes.jsx` → `TitleScene`
- **내용:** 타이틀에 `📜 패치노트` 버튼. 새 버전이면 `NEW` 표시와 함께 처음 한 번 자동으로 열린다 (`localStorage` 키 `PIXEL_DUNGEON_SEEN_PATCH`, 세이브와 별개)
- **앞으로:** 새 버전을 낼 때 `CHANGELOG.md` 와 함께 `PATCH_NOTES` 맨 앞에도 플레이어용 요약을 추가한다

## v0.5.0 — 2026-12-16

### [밸런스] 1000층까지 약 5시간이 걸리는 난이도 곡선
- **파일:** `src/engine/core.js` → `makeMonster()`, `goldScale()`
- **변경 전:** 거듭제곱 + 지수(1.02^x 대) + 50층마다 ×1.5~1.8 계단. 1~49층은 한 방, 49→50층에서 HP 약 16배 급등, 수백 층 안에서 벽
- **변경 후:** 지수·계단 제거, 6층 이후 거듭제곱(HP 2.72 · 공격 2.0 · 방어 1.6). 골드에 `×(1 + 층/200)`
- **이유:** 1000층을 넘길 수 있되 오래 걸리게
- **영향 받는 부분:** 전 층 몬스터 능력치·골드. 시뮬레이션(스킵 모드, 업적 수령, 도감 각인) 1000층 중앙값 약 4.7시간(2.3~5.6). 도감 각인을 하지 않으면 270층 부근에서 막힘

### [밸런스] 레이드 골드 보상과 열쇠 환급
- **파일:** `src/engine/core.js` → `RAID_BOSSES`, `raidGold()` · `src/engine/battle.js` → `startRaidBattle()` · `src/ui/modals/RaidModal.jsx`
- **변경 전:** 골드 15만/45만/120만 고정, 열쇠 3/6/12개 환급 (입장 비용 3/4/5 이상이라 무한 파밍)
- **변경 후:** 골드 = 현재 최고층 일반 몬스터 골드의 12/20/35배, 환급 1/1/2개

### [버그 수정] 강화·골드 소모 업적이 오르지 않음
- **파일:** `src/engine/core.js` → `buyTrain()`, `enhanceTry()`, `engrave()`, `excavate()` · `src/engine/actions.js` → `doReroll()`
- **변경 전:** 강화 횟수와 대부분의 골드 소모가 업적에 반영되지 않음
- **변경 후:** 모두 반영

## v0.4.1 — 2026-12-15

### [사운드] 배경음악을 분위기별 5곡으로 교체 (엘리트·대장간 곡 추가)
- **파일:** `src/engine/bgm.js` → `TRACKS`, `bgmForScene()` / `public/assets/bgm/` (`town`·`battle`·`boss` 교체, `elite`·`forge` 추가) / 새 `scripts/make-forge-bgm.py`, `artwork/sfx/anvil_heavy.wav`, `anvil_light.wav`
- **변경 전:** 3곡. 마을·대장간 = 밝은 중세 칩튠, 일반·엘리트 전투 = 빠른 8비트 전투곡, 보스 = 8비트 던전곡
- **변경 후:**
  | 화면 | 파일 | 곡 · 작곡가 (모두 CC0, OpenGameArt) | 분위기 |
  |---|---|---|---|
  | 타이틀·마을·캐릭터 | `town.mp3` | Town Theme RPG · cynicmusic (1분 37초) | 하프·리코더, 밝고 잔잔함 |
  | 대장간 | `forge.mp3` | 직접 만든 소리 (23초 반복) | 모루를 깡깡 두드리는 리듬 + 쇠 울림 + 낮은 화음 + 화덕 소리 |
  | 일반 층 전투 | `battle.mp3` | Dark Music [SLOW] · celestialghost8 (1분 17초) | 어둡고 느린 8비트 |
  | 엘리트 전투 (5층마다) | `elite.mp3` | Heavy Dungeon · MintoDog (1분 36초, 160BPM) | 어두운 메탈, 빠른 비트 |
  | 보스 (10층·50층·레이드) | `boss.mp3` | Epic Boss Battle · Juhani Junkala (2분 3초) | 합창·북·오케스트라, 웅장하고 어두움 |
  - 대장간 소리는 모루 망치 소리 두 개(CC0)를 재료로 `scripts/make-forge-bgm.py`가 만듦. 강화할 때 나는 망치 효과음이 묻히지 않게 다른 곡보다 조금 작게 맞춤
  - 모두 128kbps mp3, 소리 크기 통일. 합계 약 6.4MB. 곡은 그 화면에 처음 들어갈 때 불러옴
- **이유:** 장면마다 분위기를 다르게 해 달라는 요청 (마을은 밝고 잔잔하게, 일반 전투는 어둡고 느리게, 엘리트는 어둡고 빠르게, 보스는 웅장하고 어둡게, 대장간은 망치 소리가 울리게)
- **영향 받는 부분:** 엘리트 층(`S.battle.monster.isElite`)과 대장간 화면(`scene-forge`)에서 곡이 바뀜. 그 밖의 재생·음량 동작은 v0.4.0과 같음

## v0.4.0 — 2026-12-15

### [사운드] 배경음악(BGM) 추가 — 시험용, 곡은 바뀔 수 있음
- **파일:** 새 `src/engine/bgm.js` (`playBgm()`, `bgmForScene()`, `syncBgmVolume()`) / 새 `public/assets/bgm/town.mp3`, `battle.mp3`, `boss.mp3` / `src/engine/battle.js` → `switchScene()` / `src/ui/Scenes.jsx` → `TopBar` 음량 버튼
- **변경 전:** 배경음악 없음. 효과음(ZzFX)만 재생
- **변경 후:** 화면에 맞는 곡을 반복 재생하고, 바뀔 때 0.6초 동안 줄어들고 커지며 넘어감
  - 타이틀·마을·대장간·캐릭터 → `town.mp3` (RandomMind "The Old Tower Inn" 루프판, 33초)
  - 일반 전투 → `battle.mp3` (Wolfgang_ "8-Bit Battle Loop", 27초)
  - 10층 보스·차원 레이드 → `boss.mp3` (HydroGene "8-bit - Perilous Dungeon", 1분 53초)
  - 세 곡 모두 OpenGameArt의 CC0 곡. 원본(wav·ogg·320kbps mp3)을 128kbps mp3로 바꾸고 소리 크기를 같은 수준으로 맞춤 (합계 약 2.7MB)
  - 음량은 기존 🔊/🔉/🔇 버튼을 따름. 배경음악은 효과음의 0.35배 크기. 버튼 툴팁을 '효과음'에서 '소리'로 바꿈
  - 첫 클릭·키 입력 때 재생 시작 (브라우저 자동재생 정책). 탭을 내리거나 화면이 꺼지면 멈췄다가 돌아오면 이어서 재생
- **이유:** 효과음만 있어서 게임이 조용했음
- **영향 받는 부분:** 모든 화면 전환(`switchScene`). 같은 곡이 이어지는 전환(예: 스킵 모드의 연속 전투)에서는 곡을 처음부터 다시 틀지 않음. 곡 파일이 없으면 콘솔 경고만 남기고 게임은 그대로 진행

## v0.3.0 — 2026-12-15

### [사운드] 스킬 시전음·버튼 클릭음 교체
- **파일:** `src/engine/sfx.js` → `SFX.click`, `SFX.skill`, 새 `SFX.skillHit`, `SFX.skillChime` / `src/engine/core.js` → `fxSkill()`
- **변경 전:** 클릭 = 900Hz 사각파 '삐', 스킬 = 톱니파 휘몰아침
- **변경 후:** 클릭 = 사인파가 빠르게 내려가는 짧은 '톡'. 스킬 = 기운이 차오르는 소리 → 0.12초 뒤 묵직한 '쿵' + 높은 종소리 두 음 (3겹)
- **이유:** 기존 소리가 거슬렸음. 소리는 숫자 배열이라 `sfx.js`에서 바로 다듬을 수 있음

### [기능] 스킵 모드를 자동 연속 진행으로 변경
- **파일:** `src/engine/battle.js` → `scheduleSkip()`, `stopSkip()`, `skipHome()`, `victory()`, `startBattle()`, `startRaidBattle()`, `cycleSpeed()` / `src/ui/Scenes.jsx` → `BattleScene` 스킵 오버레이 / `src/ui/App.jsx`, `src/styles.css`
- **변경 전:** 스킵 버튼을 누를 때마다 한 전투만 즉시 결판, 이긴 뒤 결과창에서 다음 층을 직접 선택
- **변경 후:** 스킵 모드로 입장하면 0.3초 뒤 자동 결판 → 이기면 결과창 없이 0.5초 뒤 다음 층 자동 입장을 반복. 보상은 전투 일지에 남음. 패배하거나 레이드가 끝나면 결과창이 떠서 멈춤
  - 전투 화면 아래쪽 가운데에 `🏠 마을로 돌아가기`(확인창 없음, ESC도 같음)와 `⏹ 스킵 멈추기`(1배속으로 돌려 일반 자동 전투로 이어감) 버튼 표시
- **영향 받는 부분:** 배속 설정 창·마을 버튼 문구. Enter/Space 스킵 단축키 삭제
- **참고:** 스킵 진행으로 올라간 층은 층마다 저장됨

## v0.2.3 — 2026-12-15

### [그래픽] 영웅 쓰러짐 원본에서 피 웅덩이 삭제
- **파일:** `artwork/hero/hooded-adventurer/hooded-adventurer_death.png` → 마지막 두 칸(3줄 2·3번째 칸 = 아틀라스 death 7·8번째 프레임)
- **변경 전:** 원본 두 칸에 새빨간 피 웅덩이(RGB 약 253,3,4)가 있음 (칸마다 410·464픽셀). 게임 아틀라스에는 피가 지워져 있어서, `node scripts/build-sprites.js` 를 돌리면 피가 다시 생기는 상태였음
- **변경 후:** 피 픽셀만 지움 (몸·칼·망토는 그대로). 지운 뒤 스크립트로 영웅 아틀라스를 통째로 다시 만들어도 지금 게임 아틀라스와 **픽셀 하나까지 같음**을 확인
- **이유:** 원본과 게임 그림을 맞춰서, 앞으로 스프라이트를 다시 빌드해도 피가 되살아나지 않게 함
- **영향 받는 부분:** 게임 화면은 바뀌지 않음 (이미 피가 없는 그림을 쓰고 있었음). 이제 `node scripts/build-sprites.js` 를 그대로 실행해도 됨

---

## v0.2.2 — 2026-12-15

### [그래픽] 영웅 대기·달리기 동작 교체
- **파일:** `artwork/hero/hooded-adventurer/hooded-adventurer_idle_breath.png`, `hooded-adventurer_run_loop.png` (새 원본, PixelLab "Animate with text")
- **변경 전:**
  - 대기(`idle.png`): 발은 고정인데 몸이 좌우로 흔들림
  - 달리기(`run.png`): 원본이 '출발 → 질주 → 멈춤' 동작이라 `pick: [1,2,3,4,5,2,3,4]`로 골라 반복 → 5번에서 2번으로 넘어갈 때 다리가 튀어 절뚝여 보임
- **변경 후:**
  - 대기 8프레임: 제자리에 선 채 숨 쉬듯 상체·후드만 1~2px 위아래로 움직임 (좌우 흔들림 없음)
  - 달리기 7프레임: 상체를 앞으로 크게 숙이고 왼발·오른발이 번갈아 나가는 반복 달리기 (첫 프레임은 출발 자세라 버림)
  - 칼·마법 손 규칙 확인: 두 동작 모든 프레임에서 칼은 캐릭터 기준 왼손
- **이유:** 대기가 좌우로 흔들려 부자연스럽고, 달리기가 절뚝여 보였음
- **영향 받는 부분:** 영웅이 나오는 모든 화면(마을, 전투 입장 달리기, 캐릭터 창, 코스튬 미리보기). 예전 `idle.png`, `run.png` 원본 파일은 지우지 않고 남겨 둠

### [구조] 아틀라스 빌드 스크립트에 줄별 shift 추가, 대기·달리기 원본 교체
- **파일:** `scripts/build-sprites.js` → `buildAtlas()` (줄별 옵션 `shift`), `buildHero()` 의 `rows` (idle·run 줄)
- **변경 전:**
  ```js
  // 모든 줄을 같은 shift(영웅 12px)로 내림
  const dy = Math.min(shift, CELL - 1 - bottom(f));
  ['idle', dir + 'idle.png'], ..., ['run', dir + 'run.png', { pick: [1, 2, 3, 4, 5, 2, 3, 4] }],
  ```
- **변경 후:**
  ```js
  // 줄 옵션에 shift 가 있으면 그 값으로 내림 (없으면 예전처럼 전체 shift)
  const dy = Math.min(o?.shift ?? shift, CELL - 1 - bottom(f));
  ['idle', dir + 'idle_breath.png', { shift: 0 }], ..., ['run', dir + 'run_loop.png', { skip: 1, shift: 0 }],
  ```
- **이유:** 새 동작은 이미 발이 칸 바닥(y=124)에 맞춰진 아틀라스 그림으로 만들어서, 12px 를 또 내리면 발이 칸 밖으로 밀려남
- **영향 받는 부분:** 몬스터 줄은 shift 옵션을 쓰지 않아서 결과가 그대로

### [그래픽] 영웅 아틀라스의 대기·달리기 줄 교체
- **파일:** `public/assets/hero_atlas.png` (1줄 idle, 3줄 run), `public/assets/hero_atlas.json`, `src/engine/core.js` → `HERO_ATLAS` (9줄), `HERO_BLADE` 의 `idle`·`run` (약 1476·1478줄)
- **변경 전:** `run_right` 8프레임, `HERO_BLADE.idle/run` 은 예전 그림의 칼날 위치
- **변경 후:** `run_right` 7프레임. `HERO_BLADE.idle/run` 을 새 그림에서 칼날(밝은 회색 덩어리) 양 끝을 다시 뽑은 값으로 교체 → 무기 오라가 새 칼 위치를 따라감
- **주의:** 아틀라스 PNG 는 `build-sprites.js` 를 통째로 다시 돌리지 않고 **대기·달리기 두 줄만** 새 빌드 결과로 바꿔 넣음. 현재 아틀라스의 death 6·7프레임은 피 웅덩이가 지워져 있는데, 원본 `death.png` 에는 피가 남아 있어서 스크립트를 통째로 돌리면 피가 다시 생기기 때문
- **영향 받는 부분:** 프레임 수는 `HeroView.step()` 이 아틀라스 길이로 계산하므로 7프레임이어도 문제없음. `dist/` 는 고치지 않음 → `npm run build` 를 해야 빌드 결과물에도 들어감

---

## v0.2.1 — 2026-12-14

### [기능] 마을 화면의 상자 3줄 → "소환 상자" 버튼 1개, 대장간 2개 → 1개
- **파일:** `src/ui/Scenes.jsx` → `MenuScene` (상자 등급 패널·`ChestRow`·`ChestRates` 삭제, 버튼 2개 추가), `src/ui/modals/CoreModals.jsx` → 새 `ChestModal`·`ChestRates`, `src/engine/store.js` → `UI.chestType`, `src/engine/actions.js` → `goForge(t = S.forgeTarget)`
- **변경 전:** 마을에 검/방어구/스킬 상자 줄 3개와 검/방어구 대장간 버튼 2개가 따로 있었음
- **변경 후:** `📦 소환 상자` 버튼 → 창 안에서 검·방어구·스킬 탭 선택 후 개봉. `🔨 초월 대장간` 버튼 하나(마지막에 보던 대상으로 열리고 안에서 탭 전환). 메뉴 번호는 2~13으로 당겨짐
- **이유:** 대장간 안에 이미 검/방어구 탭이 있어 버튼이 중복이고, 마을 화면이 길었음
- **영향 받는 부분:** 스킬 획득 안내 문구의 메뉴 번호(8 → 5). 개봉 결과 창은 상자 창 위에 뜨고 확인하면 상자 창으로 돌아옴

### [기능] 대기 모션 느리게, 전투 입장 달리기를 부드러운 이동으로
- **파일:** `src/engine/core.js` → `HERO_FPS`(idle 8/1.2, run 20), `COSTUME_FX_FPS` 12→8 / `src/engine/battle.js` → `startBattle()` 입장 연출(`steps(16)` → `linear` 0.8초)
- **이유:** 코스튬 미리보기가 너무 빠르고, 계단식 이동이 걸음과 어긋나 절뚝여 보였음

## v0.2.0 — 2026-12-14

### [그래픽] 무기 오라 4종을 칼날을 따라가는 픽셀 이펙트로 교체
- **파일:** `src/engine/core.js` → 새 상수 `HERO_BLADE`, `AURA_FX`, `COSTUME_FX_FPS`, 새 함수 `hash01()`, `drawWeaponAura()`, `hasCostumeFx()` ("주인공: 제공된 스프라이트 시트…" 주석 바로 위)
- **변경 전:** 오라 종류와 상관없이 색만 다른 점 몇 개를 고정 위치에 찍음
- **변경 후:** 칼날 선분을 따라 종류별로 다른 픽셀 이펙트를 그림
  - 🔥 화염: 칼날에서 불씨가 피어오르며 노랑 → 빨강 → 검붉은색으로 식음
  - ❄️ 빙결: 칼 주위를 도는 서리 + 아래로 떨어지는 눈
  - ✨ 성광: 칼날 위에서 반짝이는 십자 별빛
  - 🌌 공허: 칼 중심으로 빨려드는 보라색 소용돌이
  - 칼날 테두리 1px 빛이 천천히 깜빡임
- **칼날 위치표 `HERO_BLADE`:** `public/assets/hero_atlas.png`의 칼날(밝은 회색 덩어리)을 프로그램으로 찾아 만든 표. 9동작 × 8프레임마다 `[x1, y1, x2, y2]`(칸 128 좌표)
- **이유:** 상점 설명과 달리 오라 4종이 거의 구분되지 않았음
- **영향 받는 부분:** 영웅이 나오는 모든 곳(마을, 전투, 캐릭터 창, 상점 미리보기). 영웅 아틀라스를 바꾸면 `HERO_BLADE`도 다시 만들어야 함

### [그래픽] 발밑 마법진 3종을 픽셀 그림으로 교체
- **파일:** `public/assets/fx/circle_rune.png`, `circle_flame.png`, `circle_cosmos.png` (새 파일)
  - PixelLab(Pixen, 탑다운 64×64)으로 그린 마법진을 32방향으로 미리 돌리고 위아래로 눌러(원근) 만든 가로 스트립. 칸 64×20, 32프레임
  - 🌀 고대 룬 결계진: 청록 이중 고리 + 룬 문자 + 사각 봉인
  - 🔥 연옥 화염 연성진: 붉은 이중 고리 + 육망성 + 불꽃
  - 🪐 시공간 차원진: 보라·남색 은하 소용돌이 + 분홍 테두리와 별
- **파일:** `src/engine/core.js` → 새 상수 `CIRCLE_FX`, `CIRCLE_CELL`, `CIRCLE_FRAMES`, 새 함수 `circleImg()`, `drawFootCircle()` (`COSTUME_FX_FPS` 바로 아래)
  - 이미지는 처음 쓸 때 불러오고, 다 불러오면 모든 영웅 뷰를 다시 그림
  - 회전 주기: 룬 10초, 화염 6초(반대 방향), 차원 8초. 같은 프레임을 `lighter`로 한 번 더 겹쳐 빛이 숨쉬듯 깜빡임
- **파일:** `src/engine/core.js` → `HeroView.draw()`의 "발밑 마법진" 블록
- **변경 전:**
  ```js
  // 색만 다른 원 + 회전하는 사각형을 선으로 그림
  const col = c.circle === 'circle_rune' ? '#4deeea' : ...;
  this.ctx.translate(w / 2, h - 8); this.ctx.scale(1, 0.35);
  this.ctx.arc(0, 0, 24, 0, Math.PI * 2); this.ctx.stroke();
  this.ctx.rotate(angle); this.ctx.strokeRect(-16, -16, 32, 32);
  ```
- **변경 후:**
  ```js
  // 픽셀 마법진 스트립을 시간에 맞춰 돌려 발밑에 깔고, 영웅은 그 위에 그림 (칸 128 → 2배 크기)
  drawFootCircle(this.ctx, c.circle, w / 2, h - 4, h, Date.now() / 1000, h / 64);
  ```
- **이유:** 설명(룬이 회전 / 불꽃 기하학 / 은하 소용돌이)과 달리 세 마법진이 색만 다른 원+사각형이었음. 회전은 AI 애니메이션 대신 같은 그림을 정확히 돌려 흔들림 없이 만듦
- **영향 받는 부분:** 영웅이 나오는 모든 곳

### [기능] 오라·마법진이 영웅 동작과 따로 움직이도록 갱신
- **파일:** `src/engine/core.js` → `HeroView` 생성자(`costume`, `fxT` 추가), 새 메서드 `costumes()`, `step()` 끝부분
- **변경 전:** 동작 프레임이 바뀔 때만 다시 그려서, 오라·마법진도 동작 속도에 묶여 있었음
- **변경 후:** 오라나 마법진을 장착하면 동작 프레임이 그대로여도 초당 12번(`COSTUME_FX_FPS`) 다시 그림. `costumes()`는 미리보기용 `this.costume`이 있으면 그것을, 없으면 장착 중인 코스튬(`S.hero.costumes`)을 돌려줌
- **영향 받는 부분:** 오라·마법진을 장착하지 않으면 예전과 똑같이 동작

### [기능] 코스튬 상점 카드에 움직이는 미리보기 추가
- **파일:** `src/engine/core.js` → 새 함수 `mountCostumePreview(cv, costume)` (`requestAnimationFrame(heroTick)` 아래), export 목록에 `HERO_BLADE`, `AURA_FX`, `drawWeaponAura`, `mountCostumePreview` 추가
- **파일:** `src/ui/modals/CostumesModal.jsx` → `CostumesModal` 카드 맨 위에 `<canvas className="costume-prev" ref={cv => mountCostumePreview(cv, pv)} />`
  - `pv`: 보고 있는 탭의 항목만 바꾸고 나머지는 장착 중인 코스튬 (예: 오라 탭이면 현재 스킨 + 그 오라)
- **파일:** `src/styles.css` → `.costume-prev` (96×96, 픽셀 그대로, 발밑 은은한 원형 배경)
- **변경 전:** 카드에 글만 있어서 사기 전에 모습을 볼 수 없었음
- **변경 후:** 카드마다 그 코스튬을 입은 영웅이 움직이며 표시됨. 화면에서 빠진 미리보기 캔버스는 다음 호출 때 `heroViews`에서 정리
- **영향 받는 부분:** 저장 데이터(`S`)는 바꾸지 않음

### 참고
- 작업 환경에 `node_modules`가 없어 빌드를 못 하고 `dist/assets/index-C4YZQso9.js`, `index-DQ8zGg8R.css`를 직접 고쳐 확인했음. `src`에 같은 내용이 있으므로 `npm run build`를 하면 정상 빌드 결과로 바뀜
- 웹판(PixelDungeon_simple)에도 같은 내용 적용 (그쪽 CHANGELOG v10.6, v10.7)

---

## v0.1.0 — 첫 Full 버전 (2026-12-14 기록)

[PixelDungeon_simple](https://github.com/Jun-joyfully/PixelDungeon_simple)을 React 19 + Vite로 옮긴 첫 버전입니다.
게임 규칙, 수치, 화면 구성은 원본과 같고, 원본과 같은 localStorage 키를 써서 세이브도 그대로 이어집니다.

### 구조
- 원본의 DOM 조작 코드를 React 컴포넌트로 다시 작성
  - 화면: `src/ui/Scenes.jsx` (타이틀 · 마을 · 전투 · 대장간 · 캐릭터)
  - 모달: `src/ui/modals/` (각 파일의 `modals` 묶음을 `src/ui/ModalHost.jsx`가 합침)
- 원본 `game.js`를 역할별 엔진 파일로 분리
  - `src/engine/core.js`: 데이터, 세이브(`S`), 공식, 픽셀 아트, 영웅 애니메이션, 이펙트
  - `src/engine/store.js`: 화면 상태(`UI`)와 React 구독. 상태를 바꾼 뒤 `refresh()`를 부르면 필요한 부분만 다시 그림
  - `src/engine/battle.js`: 전투 진행 (턴, 자동 전투, 스킵, 레이드, 결과)
  - `src/engine/actions.js`: 대장간, 상자, 훈련, 스킬 장착 등 화면 공용 행동
  - `src/engine/pd.js`: 모드 API `window.PD` (원본과 같은 인터페이스)
- 빌드된 게임용 로컬 서버 `public/server.cjs`와 실행 파일 `public/게임실행.cmd` 추가 (npm 패키지 없이 Node만으로 동작)
- `src/`의 모든 JS/JSX에 한국어 설명 주석 추가 (`src/vendor/` 제외)

### 그래픽
- 영웅 스프라이트를 PixelLab으로 만든 아틀라스로 교체
  - `public/assets/hero_atlas.png/.json`: 9동작(idle, walk, run, attack, guard, hit, death, skill, drink) × 8프레임, 칸 128×128
  - 원본: `artwork/hero/hooded-adventurer/`
  - 물약을 마시면 `drink` 동작 재생
- 몬스터 스프라이트 아틀라스 추가 (`public/assets/monsters/<id>.png/.json`, 동작마다 1줄)
  - 일반 몬스터: 고블린, 스켈레톤, 박쥐, 슬라임, 트롤, 리치, 골렘
  - 10층 보스: 데스나이트(`deathknight`), 발록(`balrog`), 고대 드래곤은 흑룡(`dragon`)으로 그림 — `core.js`의 `BOSS_MONSTERS` 6번째 값
  - 차원 레이드 보스: 히드라(`hydra`), 대천사(`archangel`), 공허 드래곤(`void_dragon`) — `RAID_BOSSES`의 `id`
  - 공격·피격·사망 동작 재생, 보스는 3턴마다 `breath`(특수 공격) 동작 재생
  - 등록되지 않은 몬스터·보스는 예전 픽셀 그림을 그대로 사용
  - 원본: `artwork/monsters/<id>/`
- 마법진 이펙트 이미지 추가: `public/assets/fx/` (`circle_cosmos`, `circle_flame`, `circle_rune`)
- 아틀라스 빌드·검증 스크립트: `scripts/build-sprites.js`, `scripts/verify-hero.js`
  - 주의: `scripts/build-hero.js`는 예전 영웅(`artwork/hero/hero.unified-source.png`)으로 아틀라스를 덮어씀

### 버그 수정
- 전투 입장 시 달리기 애니메이션(24fps × 8프레임)과 이동 칸 수를 맞춰 미끄러지듯 보이던 문제 수정

### 사운드
- ZzFX(v1.4.0) 효과음 추가: `src/engine/sfx.js`
  - 전투 입장 발소리
  - 강화 망치질(모루 금속음 + 타격음)
  - 기본 공격·치명타(칼 베는 소리), 스킬 시전 소리
  - 고음을 잘라 귀가 덜 아프게 조정

### 안정성
- 예전 외형 꾸미기 데이터는 불러올 때 자동으로 정리, 장비·골드·코스튬은 그대로 유지
- `index.html`을 `file://`로 직접 열면 아틀라스·모드를 못 불러오므로 로컬 서버로 실행하도록 안내
