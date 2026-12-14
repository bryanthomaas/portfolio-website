export const SANDBOX_ROWS = 8;
export const SANDBOX_COLS = 16;
export const SANDBOX_START = { r: 4, c: 1 } as const;
export const SANDBOX_TARGET = { r: 4, c: 14 } as const;

export type TerrainType = 'empty' | 'wall' | 'swamp' | 'mountain';
export type AlgoMode = 'astar' | 'dijkstra' | 'bfs' | 'greedy';

export interface SolveResult {
  readonly visitedOrder: string[];
  readonly finalPath: string[];
  readonly pathCost: number;
  readonly found: boolean;
}

const TERRAIN_WEIGHTS: Readonly<Record<TerrainType, number>> = {
  empty: 1,
  swamp: 5,
  mountain: 10,
  wall: Infinity,
};

export const cellKey = (r: number, c: number) => `${r},${c}`;

export function createDefaultTerrain(): Map<string, TerrainType> {
  const m = new Map<string, TerrainType>();
  ['2,5', '3,5', '5,5', '6,5'].forEach((k) => m.set(k, 'wall'));
  ['4,5', '4,6', '3,6', '5,6'].forEach((k) => m.set(k, 'mountain'));
  ['1,5', '1,6', '7,5', '7,6'].forEach((k) => m.set(k, 'swamp'));
  ['1,10', '2,10', '3,10', '5,10', '6,10'].forEach((k) => m.set(k, 'wall'));
  ['4,10', '4,11'].forEach((k) => m.set(k, 'mountain'));
  ['0,10', '7,10', '4,9'].forEach((k) => m.set(k, 'swamp'));
  return m;
}

export function generateWallMaze(): Map<string, TerrainType> {
  const next = new Map<string, TerrainType>();
  for (let r = 0; r < SANDBOX_ROWS; r++) {
    for (let c = 0; c < SANDBOX_COLS; c++) {
      if ((r === SANDBOX_START.r && c === SANDBOX_START.c) || (r === SANDBOX_TARGET.r && c === SANDBOX_TARGET.c)) {
        continue;
      }
      if (Math.abs(r - SANDBOX_START.r) + Math.abs(c - SANDBOX_START.c) === 1) continue;
      if (Math.abs(r - SANDBOX_TARGET.r) + Math.abs(c - SANDBOX_TARGET.c) === 1) continue;

      if (c % 2 === 1 && r % 2 === 0 && Math.random() < 0.65) {
        next.set(cellKey(r, c), 'wall');
      } else if (Math.random() < 0.22) {
        next.set(cellKey(r, c), 'wall');
      }
    }
  }
  return next;
}

export function generateWeightedTerrain(): Map<string, TerrainType> {
  const next = new Map<string, TerrainType>();
  for (let r = 0; r < SANDBOX_ROWS; r++) {
    for (let c = 0; c < SANDBOX_COLS; c++) {
      if ((r === SANDBOX_START.r && c === SANDBOX_START.c) || (r === SANDBOX_TARGET.r && c === SANDBOX_TARGET.c)) {
        continue;
      }
      const roll = Math.random();
      if (roll < 0.16) next.set(cellKey(r, c), 'wall');
      else if (roll < 0.34) next.set(cellKey(r, c), 'mountain');
      else if (roll < 0.5) next.set(cellKey(r, c), 'swamp');
    }
  }
  return next;
}

export function solveGraph(terrain: Map<string, TerrainType>, mode: AlgoMode): SolveResult {
  const startKey = cellKey(SANDBOX_START.r, SANDBOX_START.c);
  const targetKey = cellKey(SANDBOX_TARGET.r, SANDBOX_TARGET.c);
  const heuristic = (r: number, c: number) =>
    Math.abs(r - SANDBOX_TARGET.r) + Math.abs(c - SANDBOX_TARGET.c);

  const openSet: { r: number; c: number; g: number; f: number }[] = [
    {
      r: SANDBOX_START.r,
      c: SANDBOX_START.c,
      g: 0,
      f: mode === 'astar' || mode === 'greedy' ? heuristic(SANDBOX_START.r, SANDBOX_START.c) : 0,
    },
  ];

  const cameFrom = new Map<string, { r: number; c: number }>();
  const gScore = new Map<string, number>([[startKey, 0]]);
  const closedSet = new Set<string>();
  const visitedOrder: string[] = [];
  let found = false;

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;

  while (openSet.length > 0) {
    if (mode !== 'bfs') openSet.sort((a, b) => a.f - b.f);
    const current = openSet.shift()!;
    const currKey = cellKey(current.r, current.c);

    if (closedSet.has(currKey)) continue;
    closedSet.add(currKey);

    if (currKey !== startKey && currKey !== targetKey) {
      visitedOrder.push(currKey);
    }

    if (currKey === targetKey) {
      found = true;
      break;
    }

    for (const [dr, dc] of dirs) {
      const nr = current.r + dr;
      const nc = current.c + dc;
      if (nr < 0 || nr >= SANDBOX_ROWS || nc < 0 || nc >= SANDBOX_COLS) continue;

      const nKey = cellKey(nr, nc);
      const tType = terrain.get(nKey) ?? 'empty';
      if (tType === 'wall' || closedSet.has(nKey)) continue;

      const stepCost = mode === 'bfs' ? 1 : TERRAIN_WEIGHTS[tType];
      const tentativeG = (gScore.get(currKey) ?? 0) + stepCost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, { r: current.r, c: current.c });
        gScore.set(nKey, tentativeG);
        const h = heuristic(nr, nc);
        const fScore =
          mode === 'dijkstra' || mode === 'bfs'
            ? tentativeG
            : mode === 'greedy'
              ? h
              : tentativeG + h * 1.05;
        openSet.push({ r: nr, c: nc, g: tentativeG, f: fScore });
      }
    }
  }

  const finalPath: string[] = [];
  let pathCost = 0;

  if (found) {
    let curr: { r: number; c: number } = SANDBOX_TARGET;
    while (!(curr.r === SANDBOX_START.r && curr.c === SANDBOX_START.c)) {
      const pKey = cellKey(curr.r, curr.c);
      pathCost += TERRAIN_WEIGHTS[terrain.get(pKey) ?? 'empty'];
      const parent = cameFrom.get(pKey);
      if (!parent) break;
      if (!(parent.r === SANDBOX_START.r && parent.c === SANDBOX_START.c)) {
        finalPath.unshift(cellKey(parent.r, parent.c));
      }
      curr = parent;
    }
  }

  return { visitedOrder, finalPath, pathCost, found };
}
