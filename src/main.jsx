// 앱 진입점 (index.html 이 불러옴). 시작 순서: 모드 로드 → 저장 데이터 로드 → 파생 값 갱신 → React 렌더
// 최상위 await 를 쓰므로 모드가 다 로드될 때까지 화면이 그려지지 않는다.
import { createRoot } from 'react-dom/client';
import './styles.css';
import { load } from './engine/core.js';
import { refresh } from './engine/store.js';
import { loadAllMods } from './engine/pd.js';
import { loadGearArt } from './engine/gearArt.js';
import App from './ui/App.jsx';

// 모드 setup 은 저장 데이터를 읽기 전에 실행되어야 한다 (원본과 같은 순서)
await loadAllMods();
await loadGearArt(); // 검 PNG 그림 미리 읽기 (아이콘·모루가 처음부터 새 그림으로 그려지게)
load();    // localStorage 의 저장 데이터를 S 에 채움 (core.js)
refresh(); // 최대 HP 등 파생 값 맞추기 (아직 구독자는 없음)
createRoot(document.getElementById('root')).render(<App />);
