import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { LEVELS, parseLevel } from "./levels";
import { loadApples, saveApples } from "./supabaseClient";
import "./Game.css";

const DIRS = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

const KEY_MAP = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
  W: "up",
  S: "down",
  A: "left",
  D: "right",
};

export default function Game({ levelIndex, totalLevels, onExit, onClear, goToLevel }) {
  const base = useMemo(() => parseLevel(LEVELS[levelIndex]), [levelIndex]);

  const [boxes, setBoxes] = useState(base.boxes);
  const [player, setPlayer] = useState(base.player);
  const [facing, setFacing] = useState("down");
  const [moves, setMoves] = useState(0);
  const [history, setHistory] = useState([]);
  const [won, setWon] = useState(false);
  const [cell, setCell] = useState(46);
  const [apples, setApples] = useState([]); // 바닥에 떨어진 사과 {id, r, c}
  const [applesCollected, setApplesCollected] = useState(0); // 주운 사과 개수

  // 핸들러에서 최신값을 읽기 위한 ref 미러
  const boxesRef = useRef(boxes);
  const playerRef = useRef(player);
  const historyRef = useRef(history);
  const wonRef = useRef(won);
  const applesRef = useRef(apples);
  const collectedRef = useRef(applesCollected);
  const appleIdRef = useRef(0); // 사과 React key 발급용
  boxesRef.current = boxes;
  playerRef.current = player;
  historyRef.current = history;
  wonRef.current = won;
  applesRef.current = apples;
  collectedRef.current = applesCollected;

  // Supabase에 저장된 사과 개수를 앱 시작 시 한 번 불러온다.
  const applesLoadedRef = useRef(false); // 초기 로드 완료 전에는 저장하지 않음
  const lastSavedRef = useRef(null); // 중복 저장 방지
  useEffect(() => {
    let cancelled = false;
    loadApples().then((n) => {
      if (cancelled || n == null) {
        applesLoadedRef.current = true;
        return;
      }
      lastSavedRef.current = n;
      setApplesCollected(n);
      applesLoadedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 사과 개수가 바뀔 때마다 Supabase에 저장 (초기 로드 값은 제외)
  useEffect(() => {
    if (!applesLoadedRef.current) return;
    if (lastSavedRef.current === applesCollected) return;
    lastSavedRef.current = applesCollected;
    saveApples(applesCollected);
  }, [applesCollected]);

  // 레벨 변경 시 초기화
  useEffect(() => {
    setBoxes(base.boxes);
    setPlayer(base.player);
    setFacing("down");
    setMoves(0);
    setHistory([]);
    setWon(false);
    setApples([]);
    // applesCollected는 초기화하지 않음 — Supabase에 저장되는 전역 지갑이라 유지한다.
  }, [base]);

  // 빈 바닥 칸(벽·박스·플레이어·목표·기존 사과가 없는 칸) 목록
  const emptyFloors = useCallback(
    (boxList, pl, appleList) => {
      const taken = new Set();
      boxList.forEach((b) => taken.add(`${b.r},${b.c}`));
      appleList.forEach((a) => taken.add(`${a.r},${a.c}`));
      taken.add(`${pl.r},${pl.c}`);
      const cells = [];
      for (let r = 0; r < base.rows; r++) {
        for (let c = 0; c < base.cols; c++) {
          const k = `${r},${c}`;
          if (base.walls.has(k) || base.goals.has(k) || taken.has(k)) continue;
          cells.push({ r, c });
        }
      }
      return cells;
    },
    [base]
  );

  // 셀 크기를 화면에 맞게 계산 (모바일 대응)
  useEffect(() => {
    const calc = () => {
      const maxW = (window.innerWidth - 40) / base.cols;
      const maxH = (window.innerHeight - 250) / base.rows;
      const size = Math.max(22, Math.min(54, Math.floor(Math.min(maxW, maxH))));
      setCell(size);
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, [base]);

  const isWin = useCallback(
    (boxList) => boxList.every((b) => base.goals.has(`${b.r},${b.c}`)),
    [base]
  );

  const move = useCallback(
    (dir) => {
      if (wonRef.current) return;
      const { dr, dc } = DIRS[dir];
      setFacing(dir);

      const p = playerRef.current;
      const bs = boxesRef.current;
      const nr = p.r + dr;
      const nc = p.c + dc;
      const nk = `${nr},${nc}`;

      if (base.walls.has(nk)) return; // 벽

      const boxIdx = bs.findIndex((b) => b.r === nr && b.c === nc);
      let nextBoxes = bs;

      if (boxIdx >= 0) {
        const br = nr + dr;
        const bc = nc + dc;
        const bk = `${br},${bc}`;
        if (base.walls.has(bk)) return; // 박스 뒤가 벽
        if (bs.some((b) => b.r === br && b.c === bc)) return; // 박스 뒤가 박스
        nextBoxes = bs.map((b, i) => (i === boxIdx ? { ...b, r: br, c: bc } : b));
      }

      const prevApples = applesRef.current;

      // 히스토리 저장 (되돌리기용) — 사과 상태도 함께 저장해 undo 일관성 유지
      setHistory((h) => [
        ...h,
        { boxes: bs, player: p, apples: prevApples, applesCollected: collectedRef.current },
      ]);
      setMoves((m) => m + 1);
      setPlayer({ r: nr, c: nc });
      if (nextBoxes !== bs) setBoxes(nextBoxes);

      // 사과 처리: 줍기 → 박스에 덮인 사과 제거 → 10% 확률로 새 사과 떨어뜨리기
      let apples = prevApples;

      // 1) 도착 칸의 사과 줍기 (개수 +1)
      const pickedIdx = apples.findIndex((a) => a.r === nr && a.c === nc);
      if (pickedIdx >= 0) {
        apples = apples.filter((_, i) => i !== pickedIdx);
        setApplesCollected((n) => n + 1);
      }

      // 2) 밀려난 박스에 깔린 사과 제거 (겹침 방지)
      if (nextBoxes !== bs) {
        const boxCells = new Set(nextBoxes.map((b) => `${b.r},${b.c}`));
        apples = apples.filter((a) => !boxCells.has(`${a.r},${a.c}`));
      }

      // 3) 10% 확률로 빈 바닥에 사과 생성
      if (Math.random() < 0.1) {
        const spots = emptyFloors(nextBoxes, { r: nr, c: nc }, apples);
        if (spots.length) {
          const spot = spots[Math.floor(Math.random() * spots.length)];
          apples = [...apples, { id: appleIdRef.current++, r: spot.r, c: spot.c }];
        }
      }

      if (apples !== prevApples) setApples(apples);

      if (isWin(nextBoxes)) setWon(true);
    },
    [base, isWin, emptyFloors]
  );

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (!h.length) return;
    const last = h[h.length - 1];
    setBoxes(last.boxes);
    setPlayer(last.player);
    setApples(last.apples);
    setApplesCollected(last.applesCollected);
    setHistory(h.slice(0, -1));
    setMoves((m) => Math.max(0, m - 1));
    setWon(false);
  }, []);

  const restart = useCallback(() => {
    setBoxes(base.boxes);
    setPlayer(base.player);
    setHistory([]);
    setMoves(0);
    setWon(false);
    setFacing("down");
    setApples([]);
    // applesCollected는 초기화하지 않음 — Supabase에 저장되는 전역 지갑이라 유지한다.
  }, [base]);

  // 클리어되면 상위에 알림 (진행도 저장)
  useEffect(() => {
    if (won) onClear(levelIndex);
  }, [won, levelIndex, onClear]);

  // 키보드 입력
  useEffect(() => {
    const onKey = (e) => {
      if (e.key in KEY_MAP) {
        e.preventDefault();
        move(KEY_MAP[e.key]);
      } else if (e.key === "z" || e.key === "Z" || e.key === "u" || e.key === "U") {
        undo();
      } else if (e.key === "r" || e.key === "R") {
        restart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, undo, restart]);

  // 스와이프 입력
  const touchStart = useRef(null);
  const onTouchStart = (e) => {
    const t = e.changedTouches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    if (!touchStart.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return; // 너무 작은 움직임 무시
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
    else move(dy > 0 ? "down" : "up");
  };

  const isLast = levelIndex >= totalLevels - 1;

  // 정적 타일(벽/바닥/목표) 렌더
  const tiles = [];
  for (let r = 0; r < base.rows; r++) {
    for (let c = 0; c < base.cols; c++) {
      const k = `${r},${c}`;
      if (base.walls.has(k)) {
        tiles.push(<div key={k} className="tile wall" style={pos(r, c)} />);
      } else {
        const goal = base.goals.has(k);
        tiles.push(
          <div key={k} className={`tile floor${goal ? " goal" : ""}`} style={pos(r, c)}>
            {goal && <span className="goal-dot" />}
          </div>
        );
      }
    }
  }

  function pos(r, c) {
    return {
      width: "var(--cell)",
      height: "var(--cell)",
      transform: `translate(calc(${c} * var(--cell)), calc(${r} * var(--cell)))`,
    };
  }

  return (
    <div className="game">
      <header className="hud">
        <button className="btn ghost" onClick={onExit}>
          ← 목록
        </button>
        <div className="hud-info">
          <span className="stage">단계 {levelIndex + 1}</span>
          <span className="moves">이동 {moves}</span>
          <span className="apples">
            🍎 <b key={applesCollected} className="apple-count">{applesCollected}</b>
          </span>
        </div>
        <div className="hud-actions">
          <button className="btn ghost" onClick={undo} disabled={!history.length} title="되돌리기 (Z)">
            ↶
          </button>
          <button className="btn ghost" onClick={restart} title="다시 시작 (R)">
            ⟳
          </button>
        </div>
      </header>

      <div className="board-wrap" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div
          className="board"
          style={{
            "--cell": `${cell}px`,
            width: `calc(${base.cols} * var(--cell))`,
            height: `calc(${base.rows} * var(--cell))`,
          }}
        >
          {tiles}
          {apples.map((a) => (
            <div key={a.id} className="entity apple" style={pos(a.r, a.c)} />
          ))}
          {boxes.map((b) => (
            <div
              key={b.id}
              className={`entity box${base.goals.has(`${b.r},${b.c}`) ? " on-goal" : ""}`}
              style={pos(b.r, b.c)}
            />
          ))}
          <div className={`entity player face-${facing}`} style={pos(player.r, player.c)}>
            <span className="player-face" />
          </div>

          {won && (
            <div className="clear-overlay">
              <div className="clear-card">
                <div className="clear-title">단계 클리어! 🎉</div>
                <div className="clear-sub">이동 {moves}회</div>
                <div className="clear-buttons">
                  {!isLast ? (
                    <button className="btn primary" onClick={() => goToLevel(levelIndex + 1)}>
                      다음 단계 →
                    </button>
                  ) : (
                    <button className="btn primary" onClick={onExit}>
                      🏆 전체 완료!
                    </button>
                  )}
                  <button className="btn" onClick={restart}>
                    다시하기
                  </button>
                  <button className="btn ghost" onClick={onExit}>
                    목록
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 모바일용 방향 패드 */}
      <div className="dpad">
        <button className="dbtn up" onClick={() => move("up")} aria-label="위">▲</button>
        <div className="dpad-mid">
          <button className="dbtn left" onClick={() => move("left")} aria-label="왼쪽">◀</button>
          <button className="dbtn right" onClick={() => move("right")} aria-label="오른쪽">▶</button>
        </div>
        <button className="dbtn down" onClick={() => move("down")} aria-label="아래">▼</button>
      </div>
    </div>
  );
}
