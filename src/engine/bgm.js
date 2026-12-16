// ===== 배경음악 (BGM) =====
// 화면에 맞는 곡을 반복 재생한다. 곡 파일은 public/assets/bgm/ 에 있다 (모두 CC0, 출처는 README 참고).
//   - town  : 타이틀 · 마을 · 캐릭터 화면 (밝고 잔잔한 곡)
//   - forge : 대장간 (모루 망치 소리와 쇠 울림)
//   - battle: 일반 층 전투 (어둡고 느린 곡)
//   - elite : 5층마다 나오는 엘리트 전투 (어둡고 빠른 곡)
//   - boss  : 10층 보스 · 50층 심연 대군주 · 차원 레이드 (웅장하고 어두운 곡)
// 사용: battle.js switchScene() 이 bgmForScene(화면id) 를 부른다. 음량 버튼을 누르면 syncBgmVolume().
// 음량은 효과음 음량 단계(🔊 1 · 🔉 0.5 · 🔇 0)를 그대로 따르고, 효과음보다 작게(BGM_BASE) 깐다.
// 파일이 없거나 재생이 막혀도 조용히 넘어가서 게임은 멈추지 않는다.
import { S } from './core.js';
import { sfxVolume } from './sfx.js';

const TRACKS = {
  town: 'assets/bgm/town.mp3',
  forge: 'assets/bgm/forge.mp3',
  battle: 'assets/bgm/battle.mp3',
  elite: 'assets/bgm/elite.mp3',
  boss: 'assets/bgm/boss.mp3',
};
const BGM_BASE = 0.35; // 효과음 대비 배경음악 크기
const FADE_MS = 600;   // 곡이 바뀔 때 줄어들고 커지는 시간

const players = {};      // 곡 이름 → Audio (처음 쓸 때 만든다)
let current = null;      // 지금 틀어야 하는 곡 이름
let fadeTimer = null;

function player(key) {
  if (!players[key]) {
    const a = new Audio(TRACKS[key]);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    a.onerror = () => console.warn(`[bgm] ${TRACKS[key]} 를 불러오지 못했습니다.`);
    players[key] = a;
  }
  return players[key];
}
const target = () => BGM_BASE * sfxVolume();

// 지금 곡(current)을 재생하고, 나머지 곡은 줄였다가 멈춘다. 음소거면 전부 멈춘다.
function apply() {
  clearInterval(fadeTimer);
  const vol = target();
  const cur = current && vol > 0 ? player(current) : null;
  if (cur && cur.paused) cur.play().catch(() => { }); // 첫 입력 전에는 브라우저가 막음 → unlock 에서 다시 시도
  const step = 50 / FADE_MS;
  fadeTimer = setInterval(() => {
    let done = true;
    for (const [k, a] of Object.entries(players)) {
      const want = a === cur ? vol : 0;
      const d = want - a.volume;
      if (Math.abs(d) > 0.001) { a.volume = Math.min(1, Math.max(0, a.volume + Math.sign(d) * Math.min(Math.abs(d), step * Math.max(vol, 0.05)))); done = false; }
      else if (want === 0 && !a.paused) { a.pause(); a.currentTime = 0; }
    }
    if (done) clearInterval(fadeTimer);
  }, 50);
}

// 곡 바꾸기. 같은 곡이면 처음부터 다시 틀지 않는다.
export function playBgm(key) {
  if (!TRACKS[key] || key === current) return;
  current = key;
  apply();
}
// 화면 id 에 맞는 곡. 전투 화면은 몬스터 종류로 고른다 (레이드 보스도 isBoss 가 true).
export function bgmForScene(id) {
  if (id === 'scene-battle') {
    const m = S.battle?.monster;
    playBgm(m?.isBoss ? 'boss' : m?.isElite ? 'elite' : 'battle');
  } else if (id === 'scene-forge') playBgm('forge');
  else playBgm('town');
}
// 음량 버튼(🔊 → 🔉 → 🔇)을 누른 뒤 호출
export function syncBgmVolume() { apply(); }

// 첫 화면은 타이틀이라 마을 곡으로 시작. 브라우저 자동재생 정책 때문에 첫 클릭·키 입력 때 실제로 소리가 난다.
current = 'town';
const unlock = () => { if (current && target() > 0 && player(current).paused) apply(); };
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));
// 탭을 내리거나 화면이 꺼지면 멈추고 돌아오면 이어서 재생 (휴대폰 배터리 절약)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { clearInterval(fadeTimer); Object.values(players).forEach(a => a.pause()); }
  else apply();
});
