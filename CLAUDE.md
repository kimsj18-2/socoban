# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

동굴(cave) 테마의 소코반(Sokoban) 퍼즐 게임. Vite + React 18 단일 페이지 앱이며, 라우터·백엔드·외부 상태관리 라이브러리 없이 React state만으로 동작한다. 제품 요구사항은 `02-prd.md` 참고 (1~10단계, 동굴 테마, 부드러운 이동 애니메이션, 가볍게 즐기는 작은 규모가 목표).

## Commands

```bash
npm run dev          # Vite 개발 서버
npm run build        # dist/ 로 프로덕션 빌드
npm run preview      # 빌드 결과 로컬 미리보기
node validate-levels.mjs   # 모든 레벨이 풀이 가능한지 BFS 솔버로 검증
```

테스트 프레임워크는 없다. 레벨 검증은 `validate-levels.mjs`가 담당한다(아래 참고).

## Architecture

- **화면 전환**: `src/App.jsx`가 `screen` state(`"menu"` / `"game"`)로 메뉴와 게임 화면을 토글한다. 라우터 없음. 클리어 진행도는 `localStorage` 키 `cave-sokoban-cleared`에 클리어한 레벨 인덱스 배열로 저장된다.
- **레벨 데이터**: `src/levels.js`의 `LEVELS`는 ASCII 문자열 배열의 배열이다. 기호 — `#` 벽, `@` 플레이어, `+` 목표 위 플레이어, `$` 박스, `*` 목표 위 박스, `.` 목표, `' '` 바닥. `parseLevel(rows)`이 이를 게임 상태로 변환한다: `walls`/`goals`는 `"r,c"` 문자열 `Set`, `boxes`는 `{id, r, c}` 배열(`id`는 React key 및 애니메이션 연속성에 사용), `player`는 `{r, c}`.
- **게임 로직**: `src/Game.jsx`가 단일 컴포넌트로 입력·이동·승리 판정·undo·restart를 모두 처리한다.
  - `move(dir)`: 벽 충돌, 박스 밀기(박스 뒤가 벽이거나 박스면 막힘), 히스토리 push, 승리 판정(`isWin` = 모든 박스가 goal 위)을 수행. 박스는 밀기만 가능, 당기기 불가.
  - **ref 미러 패턴**: `boxes`/`player`/`history`/`won` 각각에 대응하는 `*Ref`가 있다. 키보드/터치 이벤트 핸들러가 stale closure 없이 최신 state를 읽기 위함이니, 관련 state를 추가하면 ref 미러도 함께 갱신할 것.
  - 입력 경로 3가지: 키보드(방향키/WASD, undo=Z·U, restart=R/`KEY_MAP`), 터치 스와이프(`onTouchStart`/`onTouchEnd`), 화면 방향 패드 버튼. 모두 `move()`로 수렴.
- **렌더링·애니메이션**: 보드는 absolute 포지셔닝. CSS 변수 `--cell`로 셀 크기를 잡고 각 타일/엔티티를 `transform: translate(...)`로 배치한다. 위치를 좌표가 아닌 transform으로 옮기므로 CSS transition만으로 부드러운 이동 애니메이션이 나온다. 셀 크기(`cell` state)는 `useEffect`에서 화면 크기에 맞춰 동적 계산(모바일 대응). 스타일은 `src/Game.css`, 전역은 `src/index.css`.

## Gotchas

- **`LEVELS` 데이터가 두 곳에 중복**되어 있다: `src/levels.js`(게임용)와 `validate-levels.mjs`(검증용 BFS 솔버). 레벨을 추가·수정하면 **두 파일을 모두** 갱신한 뒤 `node validate-levels.mjs`로 풀이 가능 여부와 박스 수=목표 수 일치를 반드시 확인할 것.
- `validate-levels.mjs`는 게임 코드를 import하지 않는 독립 스크립트라 자체 `parse`/`bfs`를 따로 갖고 있다.
