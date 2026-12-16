# PixelDungeon Full (React 19)

[PixelDungeon_simple](https://github.com/Jun-joyfully/PixelDungeon_simple)을 React 19 + Vite로 옮긴 버전입니다. 게임 규칙, 수치, 화면 구성은 원본과 같고, 세이브도 원본 그대로 이어서 할 수 있습니다.

## ▶ 바로 플레이

**https://jun-joyfully.github.io/PixelDungeon/**

설치 없이 브라우저에서 바로 실행됩니다. 세이브는 브라우저(localStorage)에 저장되므로 기기·브라우저마다 따로입니다.

## 배포 (GitHub Pages 자동 배포)

`main` 브랜치에 push 하면 GitHub Actions([.github/workflows/deploy.yml](.github/workflows/deploy.yml))가 자동으로

1. `npm ci` → `npm run build` 로 `dist/` 를 만들고
2. GitHub Pages 에 올립니다 (약 1분).

내 PC 에 Node.js 가 없어도 push 만 하면 됩니다. 진행 상황은 저장소의 **Actions** 탭 → **Deploy to GitHub Pages** 에서 확인하고, 같은 화면의 **Run workflow** 로 수동 재배포도 할 수 있습니다.

> 처음 한 번만: 저장소 **Settings → Pages → Source** 를 **GitHub Actions** 로 설정해야 합니다.

## 로컬에서 실행

**Node.js 가 있을 때 (개발용)**

```bash
npm install
npm run dev      # 개발 서버 (코드 고치면 바로 반영)
npm run build    # dist/ 에 배포용 파일 생성 (base: './' 라 하위 경로에서도 열림)
npm run preview  # 빌드 결과 미리보기
```

**빌드된 `dist/` 만 열 때**

- Node.js: `dist/게임실행.cmd` 더블클릭 → `http://127.0.0.1:4173/`
- Python: `py -m http.server 4173 --directory dist` → `http://127.0.0.1:4173/`

> `index.html` 을 파일로 직접 열면(`file://`) 브라우저 보안 정책 때문에 아틀라스·모드를 못 불러옵니다. 꼭 서버로 여세요.
> `dist/` 는 저장소에 올라가지 않습니다 (`.gitignore`). 로컬에서 `npm run build` 로 만들어야 합니다.

## 원본과 달라진 점

| 항목 | 내용 |
|---|---|
| 화면 | 원본 DOM 조작 코드를 React 컴포넌트로 다시 작성. `refresh()` 한 번에 필요한 부분만 다시 그림 |
| 영웅 스프라이트 | 8동작 × 8프레임 아틀라스(`public/assets/hero_atlas.png`)로 교체. 같은 원본 시트·같은 배율로 잘라서 동작마다 캐릭터가 똑같이 보임 |
| 전투 입장 | 달리기 애니메이션(24fps × 8프레임)과 이동 칸 수를 맞춰 미끄러지듯 보이던 문제 수정, 발소리 추가 |
| 효과음 | 강화 망치질(모루 금속음 + 타격음), 기본 공격·치명타(칼 베는 소리), 스킬 시전 소리 교체. 고음을 잘라 귀가 덜 아프게 함 |
| 주석 | `src/` 의 모든 JS/JSX 에 한국어 설명 주석 추가 (`src/vendor/` 제외) |

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `src/engine/core.js` | 원본 game.js 의 핵심: 데이터, 세이브(`S`), 공식, 픽셀 아트, 영웅 애니메이션, 이펙트 |
| `src/engine/store.js` | 화면 상태(`UI`)와 React 구독. 상태를 바꾼 뒤 `refresh()` 를 부르면 다시 그려짐 |
| `src/engine/battle.js` | 전투 진행 (턴, 자동 전투, 스킵, 레이드, 결과) |
| `src/engine/actions.js` | 대장간, 상자, 훈련, 스킬 장착 등 화면 공용 행동 |
| `src/engine/pd.js` | 모드 API `window.PD` (원본과 같은 인터페이스) |
| `src/engine/sfx.js` | ZzFX 효과음. 소리 하나 = 숫자 배열 하나 (아래 참고) |
| `src/ui/Scenes.jsx` | 타이틀 · 마을 · 전투 · 대장간 · 캐릭터 화면 |
| `src/ui/modals/` | 모달 (각 파일의 `modals` 묶음을 `ModalHost.jsx` 가 합침) |
| `src/vendor/pixelfx.js` | 픽셀 이펙트 라이브러리 (빌드된 번들, 수정하지 않음) |
| `public/mods/` | 모드. `mods.js` 의 `PD.loadMods([...])` 목록에 폴더 이름을 넣으면 `mods/<id>/main.js` 를 불러옴 |
| `public/server.cjs` | 빌드된 게임용 로컬 서버 (npm 패키지 없이 Node 만으로 동작, 저장소에는 미포함) |
| `artwork/` | 스프라이트 원본 (저장소에는 미포함, 로컬 전용) |
| `scripts/` | 아틀라스 빌드·검증 스크립트 |
| `.github/workflows/deploy.yml` | GitHub Pages 자동 배포 |

## 상태 관리 한눈에 보기

- `S` (core.js): 저장되는 게임 데이터. 값을 바꾸고 `save()` 하면 localStorage 에 기록.
- `UI` (store.js): 저장 안 되는 화면 상태 (현재 화면, 열린 모달, 로그 등).
- 둘 다 평범한 객체라 직접 값을 바꿉니다. 바꾼 뒤 **반드시 `refresh()`** 를 불러야 화면에 반영됩니다.

## 스프라이트 (PixelLab)

영웅과 몬스터 그림은 [PixelLab](https://www.pixellab.ai/)에서 만든 애니메이션입니다.

| 경로 | 내용 |
|---|---|
| `artwork/hero/hooded-adventurer/` | 모험가 동작별 원본 (PixelLab 결과 그대로, 128px 프레임 3열 격자, 첫 칸은 시작 그림) |
| `artwork/monsters/<id>/` | 몬스터 동작별 원본 (`<id>_idle.png`, `_attack`, `_hit`, `_death`) |
| `public/assets/hero_atlas.png/.json` | 모험가 아틀라스: 9동작(idle, walk, run, attack, guard, hit, death, skill, drink) × 8프레임, 128×128 칸 |
| `public/assets/monsters/<id>.png/.json` | 몬스터 아틀라스 (동작마다 1줄) |

> `artwork/` 원본은 `.gitignore` 로 저장소에서 빠져 있습니다. 아틀라스 재생성은 원본이 있는 로컬 PC 에서만 할 수 있고, 만들어진 `public/assets/` 결과물만 올리면 됩니다.

원본 PNG를 바꾸거나 추가한 뒤:

```bash
node scripts/build-sprites.js
```

- 영웅 아틀라스 JSON 내용은 `src/engine/core.js` 의 `HERO_ATLAS` 에도 그대로 넣어야 합니다 (빌드 결과에 포함되는 값).
- 새 몬스터는 `scripts/build-sprites.js` 의 `MONSTERS` 와 `core.js` 의 `MON_SPRITES` 에 같은 id 로 추가합니다. 등록 안 된 몬스터·보스는 예전 픽셀 그림을 그대로 씁니다.
- 물약을 마시면 `drink` 동작을 재생합니다. 스프라이트 몬스터는 공격·피격·사망 동작을 재생합니다.
- 스프라이트가 있는 몬스터: 고블린, 스켈레톤, 박쥐, 슬라임, 트롤, 리치, 골렘(`golem`).
- 10층 보스: `core.js` 의 `BOSS_MONSTERS` 항목 6번째 값이 스프라이트 이름입니다 (데스나이트 `deathknight`, 발록 `balrog`). 값이 없는 보스(고대 드래곤)는 흑룡 `dragon` 으로 그립니다.
- 차원 레이드 보스: `RAID_BOSSES` 의 `id` 와 같은 이름의 스프라이트를 씁니다 (`hydra`, `archangel`, `void_dragon`). 없으면 예전 그림.
- 보스는 3턴마다 `breath` 동작(보스 특수 공격)을 재생합니다.
- 예전 영웅 시트 원본은 `artwork/hero/hero.unified-source.png` 에 남아 있습니다. `scripts/build-hero.js` 는 **예전 영웅으로 아틀라스를 덮어쓰니** 새 영웅을 쓰는 동안에는 실행하지 마세요.

## 효과음 바꾸기

`src/engine/sfx.js` 의 배열을 바꾸면 됩니다. [ZzFX 웹 에디터](https://killedbyapixel.github.io/ZzFX/)에서 소리를 만들고 나온 배열을 붙여넣으세요.

## 배경음악

`src/engine/bgm.js` 가 화면에 맞는 곡을 반복 재생합니다. 곡을 바꾸려면 `public/assets/bgm/` 의 파일을 같은 이름으로 바꾸거나 `TRACKS` 의 경로를 고치세요. 재료는 모두 [OpenGameArt](https://opengameart.org)의 **CC0** 곡·소리입니다.

| 파일 | 쓰는 곳 | 곡 · 작곡가 |
|---|---|---|
| `town.mp3` | 타이틀 · 마을 · 캐릭터 | [Town Theme RPG](https://opengameart.org/content/town-theme-rpg) · cynicmusic |
| `forge.mp3` | 대장간 | 직접 만든 소리 (`scripts/make-forge-bgm.py`). 재료: [Blacksmith's Hammer](https://opengameart.org/node/129607), [Hammer on Anvil](https://opengameart.org/node/108999) · themightyglider |
| `battle.mp3` | 일반 층 전투 | [Dark Music (VRC6 and 2A03)](https://opengameart.org/node/64235) [SLOW] · celestialghost8 |
| `elite.mp3` | 엘리트 전투 (5층마다) | [Heavy Dungeon](https://opengameart.org/node/181405) · MintoDog |
| `boss.mp3` | 10층 보스 · 50층 심연 대군주 · 차원 레이드 | [Boss Battle Music (Epic Boss Battle)](https://opengameart.org/content/boss-battle-music) · Juhani Junkala (SubspaceAudio) |

## 세이브 호환

원본과 같은 localStorage 키를 씁니다. 원본을 열던 주소(같은 호스트·포트)에서 열면 원본 세이브가 그대로 이어집니다. 주소가 다르면(예: 로컬 `127.0.0.1:4173` ↔ GitHub Pages) 세이브가 따로 저장됩니다. 예전 외형 꾸미기 데이터는 불러올 때 자동으로 정리되고, 장비·골드·코스튬은 그대로 유지됩니다.

## 사용한 오픈소스

* **[React](https://react.dev/)** 19 · MIT License
* **[Vite](https://vite.dev/)** · MIT License
* **[pixelfx](https://github.com/patch-gg/pixelfx)** - 픽셀 아트 이펙트 · MIT License · Copyright (c) 2026 Patch, Hugo Duprez (라이선스 전문: `src/vendor/pixelfx.js` 상단, 빌드본은 `dist/pixelfx-LICENSE.txt`)
* **[ZzFX](https://github.com/KilledByAPixel/ZzFX)** (v1.4.0) - 코드로 만드는 8비트 효과음 · MIT License · Copyright (c) 2019 Frank Force
* **[갈무리 (Galmuri)](https://github.com/quiple/galmuri)** - 픽셀 한글 폰트 · SIL Open Font License 1.1 · jsDelivr CDN으로 로드
