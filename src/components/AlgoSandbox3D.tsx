import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SANDBOX_COLS,
  SANDBOX_ROWS,
  SANDBOX_START,
  SANDBOX_TARGET,
  cellKey,
  createDefaultTerrain,
  generateWallMaze,
  generateWeightedTerrain,
  solveGraph,
  type AlgoMode,
  type TerrainType,
} from '../lib/pathfindingEngine';

export interface AlgoSandbox3DProps {
  className?: string;
}

const ALGORITHMS: readonly { readonly id: AlgoMode; readonly label: string; readonly hint: string }[] = [
  { id: 'astar', label: 'A* (smart)', hint: 'Avoids Mountains & Swamps fast' },
  { id: 'dijkstra', label: 'Dijkstra', hint: 'Guaranteed cheapest route' },
  { id: 'bfs', label: 'BFS (fewest steps)', hint: 'Ignores terrain cost completely' },
  { id: 'greedy', label: 'Greedy', hint: 'Rushes goal, can get tricked' },
];

const BRUSHES: readonly {
  readonly id: TerrainType;
  readonly label: string;
  readonly chipText: string;
  readonly chipClass: string;
  readonly hint: string;
}[] = [
  { id: 'wall', label: 'Wall', chipText: '', chipClass: 'wall', hint: 'Blocks path' },
  { id: 'mountain', label: 'Mountain (10)', chipText: '10', chipClass: 'mountain', hint: 'Heavy cost' },
  { id: 'swamp', label: 'Swamp (5)', chipText: '5', chipClass: 'swamp', hint: 'Medium cost' },
  { id: 'empty', label: 'Eraser', chipText: '×', chipClass: 'erase', hint: 'Reset tile' },
];

export const AlgoSandbox3D: React.FC<AlgoSandbox3DProps> = React.memo(({ className = '' }) => {
  const [algo, setAlgo] = useState<AlgoMode>('astar');
  const [brush, setBrush] = useState<TerrainType>('wall');
  const [terrain, setTerrain] = useState<Map<string, TerrainType>>(() => createDefaultTerrain());
  const [visitedSet, setVisitedSet] = useState<Set<string>>(() => new Set());
  const [pathSet, setPathSet] = useState<Set<string>>(() => new Set());
  const [isRunning, setIsRunning] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [metrics, setMetrics] = useState({ scanned: 0, cost: 0, optimalCost: 0, found: true });

  const rootRef = useRef<HTMLDivElement>(null);
  const isDrawingRef = useRef(false);
  const eraseModeRef = useRef(false);
  const lastPaintedRef = useRef<string | null>(null);
  const hasSolvedInitialRef = useRef(false);
  const timeoutsRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  }, []);

  useEffect(() => {
    const onUp = () => {
      isDrawingRef.current = false;
      lastPaintedRef.current = null;
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const executeSimulation = useCallback(
    (activeTerrain: Map<string, TerrainType>, activeAlgo: AlgoMode, animate = true) => {
      clearTimers();

      const result = solveGraph(activeTerrain, activeAlgo);
      const dijkstraBaseline = solveGraph(activeTerrain, 'dijkstra');

      setMetrics({
        scanned: result.visitedOrder.length,
        cost: result.pathCost,
        optimalCost: dijkstraBaseline.pathCost,
        found: result.found,
      });

      if (!animate) {
        setIsRunning(false);
        setVisitedSet(new Set(result.visitedOrder));
        setPathSet(new Set(result.finalPath));
        return;
      }

      setIsRunning(true);
      setVisitedSet(new Set());
      setPathSet(new Set());

      // Batch 3 scanned tiles per step (36ms) instead of 1 tile per 14ms to cut React re-renders 3x
      const chunkSize = 3;
      const visitedSteps = Math.ceil(result.visitedOrder.length / chunkSize);
      for (let step = 0; step < visitedSteps; step++) {
        const end = Math.min(result.visitedOrder.length, (step + 1) * chunkSize);
        timeoutsRef.current.push(
          window.setTimeout(() => {
            setVisitedSet(new Set(result.visitedOrder.slice(0, end)));
          }, step * 36)
        );
      }

      const pathStartDelay = visitedSteps * 36 + 40;
      if (result.found) {
        result.finalPath.forEach((nKey, idx) => {
          timeoutsRef.current.push(
            window.setTimeout(
              () => setPathSet((prev) => new Set(prev).add(nKey)),
              pathStartDelay + idx * 32
            )
          );
        });
        timeoutsRef.current.push(
          window.setTimeout(() => setIsRunning(false), pathStartDelay + result.finalPath.length * 32 + 30)
        );
      } else {
        timeoutsRef.current.push(window.setTimeout(() => setIsRunning(false), pathStartDelay + 30));
      }
    },
    [clearTimers]
  );

  // Defer initial animated solve until scrolled near the sandbox so cold startup stays free of 65+ tile re-renders
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      executeSimulation(terrain, algo, false);
      return clearTimers;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !hasSolvedInitialRef.current) {
          hasSolvedInitialRef.current = true;
          // Show initial optimal route in a single render so scrolling into the sandbox never drops frames
          executeSimulation(terrain, algo, false);
          observer.disconnect();
        }
      },
      { rootMargin: '0px', threshold: 0.12 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyBrushAt = useCallback(
    (r: number, c: number, isInitialClick: boolean) => {
      if ((r === SANDBOX_START.r && c === SANDBOX_START.c) || (r === SANDBOX_TARGET.r && c === SANDBOX_TARGET.c)) {
        return;
      }
      setHasInteracted(true);
      const k = cellKey(r, c);
      const next = new Map(terrain);
      const currentType = next.get(k) ?? 'empty';

      if (brush === 'empty') {
        next.delete(k);
      } else {
        if (isInitialClick) eraseModeRef.current = currentType === brush;
        if (eraseModeRef.current) next.delete(k);
        else next.set(k, brush);
      }

      setTerrain(next);
      executeSimulation(next, algo, false);
    },
    [terrain, brush, algo, executeSimulation]
  );

  const handleGenerateMaze = useCallback(() => {
    setHasInteracted(true);
    const next = generateWallMaze();
    setTerrain(next);
    executeSimulation(next, algo, true);
  }, [algo, executeSimulation]);

  const handleGenerateWeightedTerrain = useCallback(() => {
    setHasInteracted(true);
    const next = generateWeightedTerrain();
    setTerrain(next);
    executeSimulation(next, algo, true);
  }, [algo, executeSimulation]);

  const handleClear = useCallback(() => {
    setHasInteracted(true);
    const empty = new Map<string, TerrainType>();
    setTerrain(empty);
    executeSimulation(empty, algo, true);
  }, [algo, executeSimulation]);

  const handleAlgoChange = useCallback(
    (nextAlgo: AlgoMode) => {
      setHasInteracted(true);
      setAlgo(nextAlgo);
      executeSimulation(terrain, nextAlgo, true);
    },
    [terrain, executeSimulation]
  );

  const handleGridPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!isDrawingRef.current) return;
      const hit = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
      const tile = hit?.closest<HTMLElement>('[data-cell]');
      if (!tile) return;
      const cell = tile.dataset.cell;
      if (!cell || cell === lastPaintedRef.current) return;
      lastPaintedRef.current = cell;
      const [rStr, cStr] = cell.split(',');
      applyBrushAt(Number(rStr), Number(cStr), false);
    },
    [applyBrushAt]
  );

  const activeBrushMeta = BRUSHES.find((b) => b.id === brush) ?? BRUSHES[0];
  const isOptimal = useMemo(
    () => metrics.found && metrics.cost === metrics.optimalCost,
    [metrics]
  );

  return (
    <div ref={rootRef} className={`iso-workbench ${className}`}>
      <div className="iso-header-bar">
        <div className="iso-title-row">
          <div className="iso-title-group">
            <h3 className="iso-title">3D Pathfinding Sandbox</h3>
            <p className="iso-instructions">
              <strong>Try it yourself:</strong> tap or drag across the grid to draw obstacles, then switch between{' '}
              <strong>A*</strong> and <strong>BFS</strong> to watch how the route reacts.
            </p>
          </div>

          <div className="iso-telemetry">
            <span className="iso-stat-box">
              Checked: <strong>{metrics.scanned}</strong>
            </span>
            <span className="iso-stat-box">
              Cost: <strong>{metrics.found ? metrics.cost : 'Blocked'}</strong>
            </span>
            <span
              className={`iso-optimality-badge ${
                !metrics.found ? 'blocked' : isOptimal ? 'optimal' : 'suboptimal'
              }`}
            >
              <span className="status-dot" />
              {!metrics.found
                ? 'Blocked'
                : isOptimal
                  ? 'Cheapest route'
                  : `+${metrics.cost - metrics.optimalCost} extra cost`}
            </span>
          </div>
        </div>
      </div>

      <div className="iso-stage-wrapper">
        <div className="iso-stage-frame">
          {!hasInteracted && (
            <div className="iso-try-prompt" aria-hidden="true">
              Tap or drag tiles to paint {activeBrushMeta.label.toLowerCase()}
            </div>
          )}

          <div className="iso-perspective-wrap">
            <div className="iso-grid" onPointerMove={handleGridPointerMove}>
              {Array.from({ length: SANDBOX_ROWS }).map((_, r) =>
                Array.from({ length: SANDBOX_COLS }).map((__, c) => {
                  const k = cellKey(r, c);
                  const tType = terrain.get(k) ?? 'empty';
                  const isStart = r === SANDBOX_START.r && c === SANDBOX_START.c;
                  const isTarget = r === SANDBOX_TARGET.r && c === SANDBOX_TARGET.c;
                  const isPath = pathSet.has(k);
                  const isVisited = visitedSet.has(k);

                  const classes = [
                    'iso-tile',
                    `terrain-${tType}`,
                    isStart ? 'tile-start' : '',
                    isTarget ? 'tile-target' : '',
                    isPath ? 'tile-path' : isVisited ? 'tile-visited' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <button
                      key={k}
                      type="button"
                      data-cell={`${r},${c}`}
                      className={classes}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        isDrawingRef.current = true;
                        lastPaintedRef.current = `${r},${c}`;
                        applyBrushAt(r, c, true);
                      }}
                      aria-label={`Row ${r + 1} Col ${c + 1} (${tType})`}
                    >
                      <span className="iso-tile-top">
                        {isStart ? 'S' : isTarget ? 'G' : tType === 'mountain' ? '10' : tType === 'swamp' ? '5' : ''}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Interactive Legend: exact visual swatches; click Wall/Mountain/Swamp/Eraser to paint immediately */}
        <div className="sim-legend-bar" role="group" aria-label="Interactive tile legend and brush picker">
          <div className="sim-legend-group">
            <span className="sim-legend-item">
              <span className="legend-tile start">S</span>
              <span>Start</span>
            </span>
            <span className="sim-legend-item">
              <span className="legend-tile target">G</span>
              <span>Goal</span>
            </span>
            <span className="sim-legend-item">
              <span className="legend-tile visited" />
              <span>Scanned</span>
            </span>
            <span className="sim-legend-item">
              <span className="legend-tile path" />
              <span>Route</span>
            </span>
          </div>

          <div className="sim-legend-brushes">
            <span className="sim-brush-prompt">Paint:</span>
            {BRUSHES.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={brush === b.id}
                onClick={() => {
                  setHasInteracted(true);
                  setBrush(b.id);
                }}
                className={`legend-brush-chip ${brush === b.id ? 'active' : ''}`}
                title={b.hint}
              >
                <span className={`legend-tile ${b.chipClass}`}>{b.chipText}</span>
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="iso-controls-dock iso-controls-dock-two">
        <div className="iso-control-block">
          <span className="iso-group-label">1. Switch algorithm</span>
          <div className="iso-btn-grid" role="group" aria-label="Select pathfinding algorithm">
            {ALGORITHMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`iso-grid-btn ${algo === item.id ? 'active' : ''}`}
                onClick={() => handleAlgoChange(item.id)}
                title={item.hint}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="iso-control-block">
          <span className="iso-group-label">2. Reset or generate map</span>
          <div className="iso-btn-grid">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => executeSimulation(terrain, algo, true)}
            >
              {isRunning ? 'Solving...' : 'Replay'}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-surface"
              onClick={handleGenerateWeightedTerrain}
            >
              Random hills
            </button>
            <button
              type="button"
              className="btn btn-sm btn-surface"
              onClick={handleGenerateMaze}
            >
              Wall maze
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={handleClear}>
              Clear grid
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

AlgoSandbox3D.displayName = 'AlgoSandbox3D';
export default AlgoSandbox3D;
