/**
 * DuctNode — a node in the duct network graph.
 */
import type { Vector3Like } from './Vector3Like';

export type DuctNodeType = 'unit' | 'junction' | 'grill';

export interface DuctNode {
  /** Unique node id, e.g. 'supply-junc-0'. */
  id: string;
  /** 3D position in building space (Three.js Y-up). */
  position: Vector3Like;
  /** Node role. */
  type: DuctNodeType;
  /** Floor this node serves (0 = ground floor). Undefined for the AHU. */
  floor?: number;
  /** true = supply side (from AHU to grills); false = return side. */
  isSupply: boolean;
}