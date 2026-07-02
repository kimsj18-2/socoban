// 소코반 레벨 데이터 (validate-levels.mjs 로 풀이 가능 검증 완료)
// 기호: # 벽, @ 플레이어, + 목표 위 플레이어, $ 박스, * 목표 위 박스, . 목표, ' ' 바닥

export const LEVELS = [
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

// 레벨 문자열 맵을 게임 상태로 파싱
export function parseLevel(rows) {
  const walls = new Set();
  const goals = new Set();
  const boxes = [];
  let player = { r: 0, c: 0 };
  let boxId = 0;
  const cols = Math.max(...rows.map((row) => row.length));

  rows.forEach((row, r) => {
    for (let c = 0; c < cols; c++) {
      const ch = row[c] || " ";
      const k = `${r},${c}`;
      switch (ch) {
        case "#":
          walls.add(k);
          break;
        case ".":
          goals.add(k);
          break;
        case "$":
          boxes.push({ id: boxId++, r, c });
          break;
        case "*":
          boxes.push({ id: boxId++, r, c });
          goals.add(k);
          break;
        case "@":
          player = { r, c };
          break;
        case "+":
          player = { r, c };
          goals.add(k);
          break;
        default:
          break;
      }
    }
  });

  return { walls, goals, boxes, player, rows: rows.length, cols };
}
