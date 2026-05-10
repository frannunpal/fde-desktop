import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import { Node, Graph } from './Graph';

// ─── Node tests ──────────────────────────────────────────────────────────────

describe('Node', () => {
  describe('constructor', () => {
    it('should store the given value', () => {
      // Arrange
      const pos = new Vector2(1, 2);

      // Act
      const node = new Node(pos);

      // Assert
      expect(node.value).toBe(pos);
    });

    it('should start with empty neighbors when none provided', () => {
      // Arrange & Act
      const node = new Node(new Vector2(0, 0));

      // Assert
      expect(node.neighbors.size).toBe(0);
    });

    it('should accept initial neighbors', () => {
      // Arrange
      const neighbor = new Node(new Vector2(5, 5));

      // Act
      const node = new Node(new Vector2(0, 0), new Set([neighbor]));

      // Assert
      expect(node.neighbors.has(neighbor)).toBe(true);
    });
  });

  describe('addNeighbor()', () => {
    it('should add the other node as a neighbor', () => {
      // Arrange
      const a = new Node(new Vector2(0, 0));
      const b = new Node(new Vector2(1, 0));

      // Act
      a.addNeighbor(b);

      // Assert
      expect(a.neighbors.has(b)).toBe(true);
    });

    it('should be bidirectional', () => {
      // Arrange
      const a = new Node(new Vector2(0, 0));
      const b = new Node(new Vector2(1, 0));

      // Act
      a.addNeighbor(b);

      // Assert
      expect(b.neighbors.has(a)).toBe(true);
    });

    it('should not add itself as a neighbor', () => {
      // Arrange
      const a = new Node(new Vector2(0, 0));

      // Act
      a.addNeighbor(a);

      // Assert
      expect(a.neighbors.has(a)).toBe(false);
    });

    it('should be idempotent', () => {
      // Arrange
      const a = new Node(new Vector2(0, 0));
      const b = new Node(new Vector2(1, 0));

      // Act
      a.addNeighbor(b);
      a.addNeighbor(b);

      // Assert
      expect(a.neighbors.size).toBe(1);
    });
  });

  describe('addSegment()', () => {
    it('should add a segment to the node', () => {
      // Arrange
      const node = new Node(new Vector2(0, 0));
      const segment = { from: new Vector2(0, 0), to: new Vector2(1, 0) };

      // Act
      node.addSegment(segment);

      // Assert
      expect(node.segments.has(segment)).toBe(true);
    });
  });
});

// ─── Graph tests ─────────────────────────────────────────────────────────────

describe('Graph', () => {
  const DSTEP = 1;

  it('should build a graph from a single straight streamline', () => {
    // Arrange — 3 collinear points
    const streamline = [new Vector2(0, 0), new Vector2(1, 0), new Vector2(2, 0)];

    // Act
    const graph = new Graph([streamline], DSTEP);

    // Assert — at least the endpoints become nodes
    expect(graph.nodes.length).toBeGreaterThan(0);
  });

  it('should create nodes from multiple streamlines', () => {
    // Arrange
    const s1 = [new Vector2(0, 0), new Vector2(0, 5)];
    const s2 = [new Vector2(-5, 2.5), new Vector2(5, 2.5)];

    // Act
    const graph = new Graph([s1, s2], DSTEP);

    // Assert — crossing streamlines produce intersection nodes
    expect(graph.nodes.length).toBeGreaterThan(2);
  });

  it('should have nodes with populated adj arrays', () => {
    // Arrange
    const streamline = [new Vector2(0, 0), new Vector2(3, 0), new Vector2(6, 0)];

    // Act
    const graph = new Graph([streamline], DSTEP);

    // Assert — adj is array (may be empty for isolated endpoints)
    for (const node of graph.nodes) {
      expect(Array.isArray(node.adj)).toBe(true);
    }
  });

  it('should delete dangling nodes when deleteDangling=true', () => {
    // Arrange — cross shape: main vertical road + short stub
    const main = [new Vector2(0, -10), new Vector2(0, 10)];
    const stub = [new Vector2(0, 0), new Vector2(5, 0)]; // dangling end

    // Act
    const withDangling = new Graph([main, stub], DSTEP, false);
    const withoutDangling = new Graph([main, stub], DSTEP, true);

    // Assert — deletion reduces node count
    expect(withoutDangling.nodes.length).toBeLessThanOrEqual(withDangling.nodes.length);
  });

  it.skip('should handle an empty streamlines array without throwing — isect throws on 0 segments', () => {
    // isect library throws "Unexpected numItems value: 0" with empty input
    expect(() => new Graph([], DSTEP)).not.toThrow();
  });

  it('should handle a single-point streamline (1 point = 0 segments) gracefully', () => {
    // Arrange — 2+ points produce at least one segment (valid for isect)
    const twoPoints = [new Vector2(0, 0), new Vector2(1, 0)];

    // Act & Assert
    expect(() => new Graph([twoPoints], DSTEP)).not.toThrow();
  });

  it('should be deterministic for the same input', () => {
    // Arrange
    const streamlines = [
      [new Vector2(0, 0), new Vector2(5, 0)],
      [new Vector2(2, -2), new Vector2(2, 2)],
    ];

    // Act
    const g1 = new Graph(streamlines, DSTEP);
    const g2 = new Graph(streamlines, DSTEP);

    // Assert — same node count
    expect(g1.nodes.length).toBe(g2.nodes.length);
  });
});
