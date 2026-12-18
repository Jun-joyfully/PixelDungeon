// 최상위 컴포넌트. 모든 화면(scene)을 한꺼번에 그려 두고 CSS 클래스(active)로 현재 화면만 보이게 하며,
// 그 위에 열린 모달들을 ModalHost 로 겹쳐 그린다. 키보드 단축키도 여기서 전역으로 처리한다.
//   - 화면 전환: battle.js switchScene() 이 UI.scene 을 바꾸고 refresh()
//   - 모달: store.js openModal/closeModal 이 UI.modals 배열을 바꾸고 refresh()
import { useEffect } from 'react';
import { S, FX } from '../engine/core.js';
import { UI, refresh, useGame, isOpen, topModal, closeModal } from '../engine/store.js';
import { switchScene, startBattle, retreat, skipHome, resultNext, resultRepeat, resultHome } from '../engine/battle.js';
import { chooseEvent, eventDefault } from '../engine/events.js';
import { PD } from '../engine/pd.js';
import { TopBar, TitleScene, MenuScene, BattleScene, ForgeScene, CharacterScene } from './Scenes.jsx';
import ModalHost from './ModalHost.jsx';
import Tutorial from './Tutorial.jsx';

// 키보드 단축키 (원본 "===== 입력 =====" 이식)
// 우선순위: 입력칸 포커스 → 결과 모달 → 그 밖의 모달 → 현재 화면별 키.
//   - 입력칸(검색창 등)에서는 단축키를 무시하고 ESC 만 포커스 해제로 쓴다.
//   - Enter/Space 를 누르고 있을 때의 자동 반복(e.repeat)은 무시해 연속 실행을 막는다.
//   - 결과 모달: Enter = 승리 시 다음 층(레이드·패배면 마을), R = 같은 층 반복, ESC = 마을.
//   - 일반 모달: Enter/ESC 로 맨 위 모달 하나만 닫는다.
//   - 대장간·캐릭터 화면의 ESC 는 강화 진행 중(UI.forgeBusy)이면 무시.
function onKey(e) {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) return;
  if (isOpen('result')) {
    const r = UI.modals.find(m => m.id === 'result').props;
    if (e.key === 'Enter') { e.preventDefault(); r.win && !r.isRaid ? resultNext() : resultHome(); }
    else if ((e.key === 'r' || e.key === 'R') && r.win && !r.isRaid) { e.preventDefault(); resultRepeat(r.clearedStage); }
    else if (e.key === 'Escape') { e.preventDefault(); resultHome(); }
    return;
  }
  if (isOpen('event')) { // 랜덤 이벤트 선택 창: Enter/ESC = 기본 선택(★), 1·2 = 번호 선택
    const n = Number(e.key);
    if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); chooseEvent(eventDefault()); }
    else if (n >= 1 && n <= 2) { e.preventDefault(); chooseEvent(n - 1); }
    return;
  }
  if (UI.modals.length) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); closeModal(topModal()); } return; }
  const sc = UI.scene;
  if (sc === 'scene-title' && e.key === 'Enter') { e.preventDefault(); switchScene('scene-menu'); }
  else if (sc === 'scene-menu') { if (e.key === 'Enter') { e.preventDefault(); startBattle(); } if (e.key === 'Escape') { e.preventDefault(); switchScene('scene-title'); } }
  else if (sc === 'scene-battle') { if (e.key === 'Escape' && UI.questPeek) { UI.questPeek = false; refresh(); } else if (e.key === 'Escape') { if (S.battleSpeed === 'skip') skipHome(); else retreat(); } }
  else if ((sc === 'scene-forge' || sc === 'scene-character') && e.key === 'Escape' && !UI.forgeBusy) switchScene('scene-menu');
}

// useGame() 으로 refresh() 마다 다시 렌더링된다.
// 첫 마운트 때 키 리스너를 달고 PD.emit('ready') 로 모드(PD)에 "화면 준비 완료"를 알린다.
export default function App() {
  useGame();
  useEffect(() => { document.addEventListener('keydown', onKey); PD.emit('ready'); return () => document.removeEventListener('keydown', onKey); }, []);
  useEffect(() => { document.getElementById(UI.scene).scrollTop = 0; }, [UI.scene]); // 화면이 바뀌면 맨 위부터
  return (
    <>
      <div id="game-app">
        <TopBar /><TitleScene /><MenuScene /><BattleScene /><ForgeScene /><CharacterScene />
      </div>
      <div id="modals"><ModalHost /></div>
      <Tutorial />
    </>
  );
}
