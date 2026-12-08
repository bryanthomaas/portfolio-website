import { describe, expect, it } from 'vitest';
import { createDefaultTerrain, solveGraph } from '../pathfindingEngine';

describe('pathfindingEngine', () => {
  it('finds an optimal weighted route with Dijkstra and A*', () => {
    const terrain = createDefaultTerrain();
    const dijkstra = solveGraph(terrain, 'dijkstra');
    const astar = solveGraph(terrain, 'astar');
    const bfs = solveGraph(terrain, 'bfs');

    expect(dijkstra.found).toBe(true);
    expect(astar.found).toBe(true);
    expect(astar.pathCost).toBe(dijkstra.pathCost);
    expect(bfs.pathCost).toBeGreaterThanOrEqual(dijkstra.pathCost);
  });

  it('reports blocked when start is completely walled off', () => {
    const blocked = new Map([
      ['3,1', 'wall' as const],
      ['5,1', 'wall' as const],
      ['4,0', 'wall' as const],
      ['4,2', 'wall' as const],
    ]);
    const res = solveGraph(blocked, 'astar');
    expect(res.found).toBe(false);
    expect(res.finalPath).toHaveLength(0);
  });
});
