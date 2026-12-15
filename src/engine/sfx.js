// ===== 효과음 (zzfx npm 패키지, MIT License - Frank Force) =====
// 소리 파일 없이 코드로 8비트 효과음을 만든다. 사용: sfx('hit'), sfx('coin', 150) ← 150ms 뒤 재생
// 각 배열은 zzfx 인자 순서: [볼륨, 랜덤, 주파수, 어택, 서스테인, 릴리즈, 파형, 파형곡선, 슬라이드, 델타슬라이드,
//                          피치점프, 점프시간, 반복시간, 노이즈, 변조, 비트크러시, 딜레이, 서스테인볼륨, 디케이, 트레몰로, 필터]
// 소리를 바꾸고 싶으면 https://killedbyapixel.github.io/ZzFX/ 에서 만들어 배열을 붙여넣으면 된다.
import { zzfx, ZZFX } from 'zzfx';

export const SFX = {
  hit:       [.45, .1, 520, .01, .02, .13, 4, 1, -8, , , , , 2, , , , .5, .02, , -1800], // 기본 공격: 칼 휘두르는 쉭 소리 (저역통과로 귀 안 아프게)
  crit:      [.55, .1, 700, .01, .03, .2, 4, 1, -10, , , , , 2, , , , .6, .03, , -2200], // 치명타: 더 길고 날카로운 베기
  // 스킬 시전은 3겹: 기운이 차오르는 소리(skill) → 묵직한 타격(skillHit, 0.12초 뒤) → 반짝이는 종소리(skillChime). core.js fxSkill 참고
  skill:     [.45, 0, 300, .04, .1, .2, 0, 1, 7, , , , , , , , , .7, .04],             // 스킬 1: 사인파가 부드럽게 차오르는 소리 (톱니파의 거친 소리 제거)
  skillHit:  [.7, .05, 120, 0, .02, .22, 0, 1.5, -5, , , , , , , , , .5, .06],        // 스킬 2: 사인파 저음이 내려가는 묵직한 '쿵'
  skillChime:[.35, 0, 1318, 0, .06, .4, 0, 1.2, , , 659, .07, , , , , , .6, .1],     // 스킬 3: 높은 종소리 두 음 (타격 순간 반짝임)
  enemyHit:  [.9, .05, 60, , .02, .1, 4, , , , , , , 9, 35, .3, , .3, .02],          // 몬스터 반격
  breath:    [1, .1, 55, .05, .25, .45, 4, 2, -2, , , , , 1, , .4, .08, .6, .1],     // 보스 브레스
  heal:      [.6, 0, 520, .02, .12, .2, 0, 1.5, , , 260, .07, .07, , , , , .7, .04], // 물약
  coin:      [.7, 0, 1675, , .06, .24, 1, 1.82, , , 837, .06],                     // 승리 · 골드
  bossDown:  [1.2, .05, 333, .01, 0, .9, 4, 1.9, , , , , , .5, , .6],               // 보스 처치
  death:     [.8, .05, 300, .02, .2, .6, 2, 1, -3, , , , , , , , .1, .6, .1],       // 패배
  tap:       [.55, .04, 1250, 0, .01, .4, 1, 1.6, , , , , , .3, , .12, , .45, .015], // 망치질: 모루 금속 울림 (변조 빼서 뿅 소리 제거)
  tapThud:   [.8, .05, 75, 0, .01, .07, 4, , , , , , , 9, , .25, , .3, .02],          // 망치질: 내려치는 둔탁한 타격
  success:   [.7, 0, 400, .02, .18, .3, 0, 1.5, , , 400, .1, .1, , , , , .8, .05],  // 강화 성공
  fail:      [.7, .05, 200, .02, .1, .3, 2, 1, -4, , , , , , , , , .6, .05],       // 강화 실패
  fanfare:   [1, 0, 523, .02, .4, .5, 0, 1.5, , , 262, .12, .12, , , , , .8, .1],   // 승급 · 각성
  chest:     [.6, 0, 800, .01, .05, .2, 1, 1.5, , , 600, .05, , , , , , .7],       // 상자 열기
  chestRare: [.8, 0, 1200, .02, .2, .4, 0, 1.8, , , 800, .06, .06, , , , , .7, .05, .2], // 영웅 이상
  step:      [.3, .2, 1400, 0, .01, .035, 4, , , , , , , 3, , , , .3, , , 1200],   // 전투 입장 달리기 발소리 '츠' (고역통과로 쉭쉭하게, 3번 연속 재생)
  click:     [.3, 0, 520, 0, .004, .05, 0, 1, -14, , , , , , , , , .5, .012],      // 버튼: 사인파가 빠르게 내려가는 짧고 말랑한 '톡' (예전 삐 소리 제거)
};

// 음량 설정은 게임 저장(S)과 별도로 localStorage 의 KEY 에 저장. BASE: zzfx 기본 볼륨(여기에 vol 배율을 곱한다)
// last: 효과음 이름별 마지막 재생 시각 (겹침 방지용)
const KEY = 'PD_SFX_V1', LEVELS = [1, .5, 0]; // 🔊 → 🔉 → 🔇
const BASE = ZZFX.volume;
let vol = 1;
try { const v = JSON.parse(localStorage.getItem(KEY) || '{}').vol; if (LEVELS.includes(v)) vol = v; } catch (e) { }
const last = {};

export const sfxVolume = () => vol;
// 음량 단계 순환 (🔊 → 🔉 → 🔇), 저장 후 확인용 클릭음. 반환: 새 음량 배율
export function cycleVolume() {
  vol = LEVELS[(LEVELS.indexOf(vol) + 1) % LEVELS.length];
  try { localStorage.setItem(KEY, JSON.stringify({ vol })); } catch (e) { }
  sfx('click');
  return vol;
}

// 효과음 재생. name: SFX 의 키 또는 zzfx 인자 배열(모드용 즉석 소리). delayMs > 0 이면 그만큼 뒤에 재생.
// 음소거·오디오 잠김·45ms 안 같은 소리 재호출이면 무시. 재생 오류는 삼켜서 게임을 멈추지 않는다.
export function sfx(name, delayMs = 0) {
  if (delayMs > 0) return void setTimeout(() => sfx(name), delayMs);
  const p = Array.isArray(name) ? name : SFX[name];
  if (!p || !vol || ZZFX.audioContext.state !== 'running') return; // 첫 클릭 전에는 브라우저가 소리를 막음
  const now = performance.now(), k = Array.isArray(name) ? 'custom' : name;
  if (now - (last[k] || 0) < 45) return; // 연속 단조 등에서 같은 소리 겹침 방지
  last[k] = now;
  ZZFX.volume = BASE * vol;
  try { zzfx(...p); } catch (e) { }
}

// 브라우저 자동재생 정책: 첫 사용자 입력 때 오디오 켜기
const unlock = () => { if (ZZFX.audioContext.state !== 'running') ZZFX.audioContext.resume().catch(() => { }); };
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));
// 버튼 클릭음 (.btn 만)
document.addEventListener('click', (e) => { const b = e.target.closest?.('.btn'); if (b && !b.disabled) sfx('click'); }, true);
