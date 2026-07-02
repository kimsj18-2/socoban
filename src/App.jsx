import { useCallback, useEffect, useState } from "react";
import { LEVELS } from "./levels";
import Game from "./Game.jsx";

const STORAGE_KEY = "cave-sokoban-cleared";

function loadCleared() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

export default function App() {
  const [screen, setScreen] = useState("menu"); // "menu" | "game"
  const [level, setLevel] = useState(0);
  const [cleared, setCleared] = useState(loadCleared);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...cleared]));
    } catch {
      /* 저장 실패는 무시 */
    }
  }, [cleared]);

  const handleClear = useCallback((idx) => {
    setCleared((prev) => {
      if (prev.has(idx)) return prev;
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
  }, []);

  const goToLevel = useCallback((idx) => {
    setLevel(idx);
    setScreen("game");
  }, []);

  if (screen === "game") {
    return (
      <Game
        levelIndex={level}
        totalLevels={LEVELS.length}
        onExit={() => setScreen("menu")}
        onClear={handleClear}
        goToLevel={goToLevel}
      />
    );
  }

  const allCleared = cleared.size === LEVELS.length;

  return (
    <div className="menu">
      <div className="menu-inner">
        <h1 className="title">
          <span className="title-emoji">🪨</span> 동굴 소코반
        </h1>
        <p className="subtitle">박스를 밀어 모든 빛나는 지점에 올려놓으세요</p>

        <button
          className="btn primary big"
          onClick={() => goToLevel(firstUncleared(cleared))}
        >
          ▶ 이어서 하기
        </button>

        <div className="level-grid">
          {LEVELS.map((_, i) => (
            <button
              key={i}
              className={`level-cell${cleared.has(i) ? " done" : ""}`}
              onClick={() => goToLevel(i)}
            >
              <span className="level-num">{i + 1}</span>
              {cleared.has(i) && <span className="level-check">✓</span>}
            </button>
          ))}
        </div>

        <div className="progress">
          클리어 {cleared.size} / {LEVELS.length}
          {allCleared && " — 🏆 전체 클리어!"}
        </div>

        <div className="hint">
          ⌨️ 방향키 / WASD · ↶ 되돌리기(Z) · ⟳ 다시하기(R) · 📱 스와이프 · 화면 버튼
        </div>
      </div>
    </div>
  );
}

// 아직 클리어하지 않은 첫 단계 (없으면 1단계)
function firstUncleared(cleared) {
  for (let i = 0; i < LEVELS.length; i++) {
    if (!cleared.has(i)) return i;
  }
  return 0;
}
