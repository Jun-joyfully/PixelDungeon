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
