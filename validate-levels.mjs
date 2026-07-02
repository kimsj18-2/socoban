// 소코반 레벨 풀이 가능성 검증용 BFS 솔버 (임시 스크립트)
// 기호: # 벽, @ 플레이어, + 목표위 플레이어, $ 박스, * 목표위 박스, . 목표, ' ' 바닥

const LEVELS = [
  // L1 - 박스 1개, 오른쪽으로 밀기
  [
    "#####",
    "#@$.#",
    "#####",
  ],
  // L2 - 박스 2개, 좌우 대칭
  [
    "#######",
    "#.$@$.#",
    "#######",
  ],
  // L3 - 박스 2개, 방향 전환
  [
    "#######",
    "#  .  #",
    "#  $  #",
    "#.$@  #",
    "#     #",
    "#######",
  ],
  // L4 - 박스 2개, 양쪽 방
  [
    "########",
    "#  #   #",
    "# .$ $.#",
    "#  @   #",
    "#  #   #",
    "########",
  ],
  // L5 - 박스 2개, ㄱ자 이동
  [
    "######",
    "#. . #",
    "# $$ #",
    "# @  #",
    "######",
  ],
  // L6 - 박스 3개
  [
    "########",
    "#  .   #",
    "# $$$. #",
    "# @  . #",
    "########",
  ],
  // L7 - 박스 3개, 통로
  [
    "########",
    "#.     #",
    "#.$$$ @#",
    "#.     #",
    "########",
  ],
  // L8 - 박스 4개, 십자 밀어내기
  [
    "#######",
    "#  .  #",
    "#  $  #",
    "#.$@$.#",
    "#  $  #",
    "#  .  #",
    "#######",
  ],
  // L9 - 박스 3개
  [
    "########",
    "#   #  #",
    "# . $  #",
    "# .$@$ #",
    "# .    #",
    "########",
  ],
  // L10 - 박스 4개, 네 모서리로
  [
    "#######",
    "#.   .#",
    "# $ $ #",
    "#  @  #",
    "# $ $ #",
    "#.   .#",
    "#######",
  ],
];

function parse(rows) {
  const walls = new Set();
  const goals = new Set();
  const boxes = new Set();
  let player = null;
  rows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      const k = `${r},${c}`;
      if (ch === "#") walls.add(k);
      else if (ch === ".") goals.add(k);
      else if (ch === "$") boxes.add(k);
      else if (ch === "*") { boxes.add(k); goals.add(k); }
      else if (ch === "@") player = k;
      else if (ch === "+") { player = k; goals.add(k); }
    });
  });
  return { walls, goals, boxes, player };
}

function key(player, boxes) {
  return player + "|" + [...boxes].sort().join(";");
}

function solved(boxes, goals) {
  for (const b of boxes) if (!goals.has(b)) return false;
  return true;
}

const DIRS = [[-1,0],[1,0],[0,-1],[0,1]];

function bfs(level) {
  const { walls, goals, boxes, player } = parse(level);
  if (solved(boxes, goals)) return 0;
  const start = key(player, boxes);
  const visited = new Set([start]);
  let frontier = [{ player, boxes }];
  let depth = 0;
  while (frontier.length) {
    depth++;
    const next = [];
    for (const state of frontier) {
      const [pr, pc] = state.player.split(",").map(Number);
      for (const [dr, dc] of DIRS) {
        const nr = pr + dr, nc = pc + dc;
        const nk = `${nr},${nc}`;
        if (walls.has(nk)) continue;
        let newBoxes = state.boxes;
        if (state.boxes.has(nk)) {
          const br = nr + dr, bc = nc + dc;
          const bk = `${br},${bc}`;
          if (walls.has(bk) || state.boxes.has(bk)) continue;
          newBoxes = new Set(state.boxes);
          newBoxes.delete(nk);
          newBoxes.add(bk);
        }
        const sk = key(nk, newBoxes);
        if (visited.has(sk)) continue;
        visited.add(sk);
        if (solved(newBoxes, goals)) return depth;
        next.push({ player: nk, boxes: newBoxes });
      }
    }
    frontier = next;
    if (depth > 200) break;
  }
  return -1;
}

let allOk = true;
LEVELS.forEach((lvl, i) => {
  const { boxes, goals } = parse(lvl);
  const sameCount = boxes.size === goals.size;
  const res = bfs(lvl);
  const ok = res >= 0 && sameCount;
  if (!ok) allOk = false;
  console.log(
    `L${i + 1}: ${ok ? "OK" : "FAIL"} | boxes=${boxes.size} goals=${goals.size} | minMoves=${res}`
  );
});
console.log(allOk ? "\nALL SOLVABLE ✅" : "\nSOME LEVELS FAILED ❌");
