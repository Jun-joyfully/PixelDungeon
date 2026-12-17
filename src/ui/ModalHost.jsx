// 열린 모달들을 쌓인 순서대로 그린다. id → 컴포넌트 표는 각 모달 파일의 modals 묶음을 합친 것.
import { UI } from '../engine/store.js';
import { modals as core, ModHtmlModal } from './modals/CoreModals.jsx';
import { modals as codex } from './modals/CodexModal.jsx';
import { modals as costumes } from './modals/CostumesModal.jsx';
import { modals as pets } from './modals/PetsModal.jsx';
import { modals as achievements } from './modals/AchievementsModal.jsx';
import { modals as raid } from './modals/RaidModal.jsx';
import { modals as relics } from './modals/RelicsModal.jsx';
import { modals as runes } from './modals/RunesModal.jsx';
import { modals as event } from './modals/EventModal.jsx';
import { modals as roulette } from './modals/RouletteModal.jsx';
import { modals as quests } from './modals/QuestsModal.jsx';
import { modals as patchnotes } from './modals/PatchNotesModal.jsx';

// 모달 id → 컴포넌트 표. 같은 id 가 겹치면 뒤에 펼친 묶음이 이긴다.
const MODALS = { ...core, ...codex, ...costumes, ...pets, ...achievements, ...raid, ...relics, ...runes, ...event, ...patchnotes, ...roulette, ...quests };

// UI.modals 의 각 { id, props } 를 해당 모달 컴포넌트로 바꿔 그린다. 배열 뒤쪽일수록 화면 위에 놓인다.
//   - 'mod-' 로 시작하는 id 는 모드가 등록한 HTML 모달 → ModHtmlModal 로 공통 처리
//   - 표에 없는 id 는 아무것도 그리지 않는다(null)
// 상위 App 이 useGame() 으로 다시 그려지므로 여기서는 따로 구독하지 않는다.
export default function ModalHost() {
  return UI.modals.map(({ id, props }) => {
    if (id.startsWith('mod-')) return <ModHtmlModal key={id} id={id} {...props} />;
    const M = MODALS[id];
    return M ? <M key={id} {...props} /> : null;
  });
}
