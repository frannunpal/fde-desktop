/**
 * explodedLayout — pure helpers for the exploded (floors-separated) view.
 * Floor i is lifted by i * EXPLODED_GAP meters when explodedView is on.
 */
import type { DuctNode } from '../../Domain/Entities/DuctNode';
import type { DuctSegment } from '../../Domain/Entities/DuctSegment';

/** Vertical gap between floors in exploded view (meters). */
export const EXPLODED_GAP = 2.5;

/** Y offset applied to a node's position in exploded view. */
export function nodeOffsetY(node: DuctNode, exploded: boolean, gap = EXPLODED_GAP): number {
  if (!exploded) return 0;
  return (node.floor ?? 0) * gap;
}

/** Y offset applied to a particle riding a segment (uses the `to` floor). */
export function segmentOffsetY(
  segment: DuctSegment | undefined,
  network: { getNode: (id: string) => DuctNode | undefined },
  exploded: boolean,
  gap = EXPLODED_GAP,
): number {
  if (!exploded || !segment) return 0;
  const node = network.getNode(segment.to);
  return (node?.floor ?? 0) * gap;
}