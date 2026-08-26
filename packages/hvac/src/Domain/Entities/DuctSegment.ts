/**
 * DuctSegment — a duct run between two nodes.
 */
export interface DuctSegment {
  /** Unique segment id. */
  id: string;
  /** Origin node id. */
  from: string;
  /** Destination node id. */
  to: string;
  /** Length in meters (precomputed from node positions). */
  length: number;
  /** Maximum flow capacity (arbitrary units, used for split weights later). */
  maxFlow: number;
}