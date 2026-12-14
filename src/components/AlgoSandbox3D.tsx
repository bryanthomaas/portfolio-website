import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Ban, Check } from 'lucide-react';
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

interface StaticCellMeta {
  readonly r: number;
  readonly c: number;
  readonly key: string;
  readonly isStart: boolean;
  readonly isTarget: boolean;
}

const SANDBOX_CELLS: readonly StaticCellMeta[] = (() => {
  const cells: StaticCellMeta[] = [];
  for (let r = 0; r < SANDBOX_ROWS; r++) {
    for (let c = 0; c < SANDBOX_COLS; c++) {
      cells.push({
        r,
        c,
        key: cellKey(r, c),
        isStart: r === SANDBOX_START.r && c === SANDBOX_START.c,
        isTarget: r === SANDBOX_TARGET.r && c === SANDBOX_TARGET.c,
      });
    }
  }
  return cells;
})();

export const AlgoSandbox3D: React.FC<AlgoSandbox3DProps> = React.memo(({ className = '' }) => {
  const [algo, setAlgo] = useState<AlgoMode>('astar');
  const [brush, setBrush] = useState<TerrainType>('wall');
  const [terrain, setTerrain] = useState<Map<string, TerrainType>>(() => createDefaultTerrain());
  const [isRunning, setIsRunning] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [metrics, setMetrics] = useState({ scanned: 0, cost: 0, optimalCost: 0, found: true });

  const rootRef = useRef<HTMLDivElement>(null);
  const tileNodesRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const isDrawingRef = useRef(false);
  const eraseModeRef = useRef(false);
  const lastPaintedRef = useRef<string | null>(null);
  const hasSolvedInitialRef = useRef(false);
  const playbackRafRef = useRef<number>(0);

  const stopPlayback = useCallback(() => {
    if (playbackRafRef.current !== 0) {
      window.cancelAnimationFrame(playbackRafRef.current);
      playbackRafRef.current = 0;
    }
  }, []);

  const clearTileOverlayClasses = useCallback(() => {
    tileNodesRef.current.forEach((node) => {
      delete node.dataset.overlay;
    });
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
      stopPlayback();

      const result = solveGraph(activeTerrain, activeAlgo);
      const dijkstraBaseline =
        activeAlgo === 'dijkstra' ? result : solveGraph(activeTerrain, 'dijkstra');

      setMetrics({
        scanned: result.visitedOrder.length,
        cost: result.pathCost,
        optimalCost: dijkstraBaseline.pathCost,
        found: result.found,
      });

      clearTileOverlayClasses();

      if (!animate) {
        setIsRunning(false);
        const nodes = tileNodesRef.current;
        for (let i = 0; i < result.visitedOrder.length; i++) {
          const el = nodes.get(result.visitedOrder[i]);
          if (el) el.dataset.overlay = 'visited';
        }
        for (let i = 0; i < result.finalPath.length; i++) {
          const el = nodes.get(result.finalPath[i]);
          if (el) el.dataset.overlay = 'path';
        }
        return;
      }

      // Drive playback directly via rAF + tile DOM data-overlay (0 React re-renders during animation)
      setIsRunning(true);
      const startTime = performance.now();
      const visited = result.visitedOrder;
      const finalPath = result.found ? result.finalPath : [];
      const visitedMsPerStep = 11;
      const pathStartMs = visited.length * visitedMsPerStep + 40;
      const pathMsPerStep = 28;
      let visitedCursor = 0;
      let pathCursor = 0;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const nodes = tileNodesRef.current;

        const targetVisited = Math.min(visited.length, Math.floor(elapsed / visitedMsPerStep));
        while (visitedCursor < targetVisited) {
          const el = nodes.get(visited[visitedCursor]);
          if (el) el.dataset.overlay = 'visited';
          visitedCursor++;
        }

        if (elapsed >= pathStartMs) {
          const targetPath = Math.min(
            finalPath.length,
            Math.floor((elapsed - pathStartMs) / pathMsPerStep) + 1
          );
          while (pathCursor < targetPath) {
            const el = nodes.get(finalPath[pathCursor]);
            if (el) el.dataset.overlay = 'path';
            pathCursor++;
          }
        }

        if (visitedCursor < visited.length || pathCursor < finalPath.length) {
          playbackRafRef.current = window.requestAnimationFrame(step);
        } else {
          playbackRafRef.current = 0;
          setIsRunning(false);
        }
      };

      playbackRafRef.current = window.requestAnimationFrame(step);
    },
    [stopPlayback, clearTileOverlayClasses]
  );

  // Defer initial solve until scrolled near the sandbox so startup stays light
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      executeSimulation(terrain, algo, false);
      return stopPlayback;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !hasSolvedInitialRef.current) {
          hasSolvedInitialRef.current = true;
          executeSimulation(terrain, algo, false);
          observer.disconnect();
        }
      },
      { rootMargin: '0px', threshold: 0.12 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      stopPlayback();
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

  const handleGridPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const tile = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-cell]');
      const cell = tile?.dataset.cell;
      if (!cell) return;
      event.preventDefault();
      isDrawingRef.current = true;
      lastPaintedRef.current = cell;
      const [rStr, cStr] = cell.split(',');
      applyBrushAt(Number(rStr), Number(cStr), true);
    },
    [applyBrushAt]
  );

  const handleGridPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!isDrawingRef.current) return;
      const directTile = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-cell]');
      const tile =
        directTile ??
        (document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null)?.closest<HTMLElement>(
          '[data-cell]'
        );
      const cell = tile?.dataset.cell;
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
              {!metrics.found ? (
                <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : isOptimal ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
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
            <div
              className="iso-grid"
              onPointerDown={handleGridPointerDown}
              onPointerMove={handleGridPointerMove}
            >
              {SANDBOX_CELLS.map((cell) => {
                const tType = terrain.get(cell.key) ?? 'empty';
                const classes = `iso-tile terrain-${tType}${cell.isStart ? ' tile-start' : ''}${
                  cell.isTarget ? ' tile-target' : ''
                }`;

                return (
                  <button
                    key={cell.key}
                    ref={(el) => {
                      if (el) tileNodesRef.current.set(cell.key, el);
                      else tileNodesRef.current.delete(cell.key);
                    }}
                    type="button"
                    data-cell={cell.key}
                    className={classes}
                    aria-label={`Row ${cell.r + 1} Col ${cell.c + 1} (${tType})`}
                  >
                    <span className="iso-tile-top">
                      {cell.isStart
                        ? 'S'
                        : cell.isTarget
                          ? 'G'
                          : tType === 'mountain'
                            ? '10'
                            : tType === 'swamp'
                              ? '5'
                              : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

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
