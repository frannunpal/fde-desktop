/**
 * Domain types barrel export
 */

export type {
  Point2D,
  SerializedPath,
  SerializedPaths,
  SerializedGenerationResult,
  WorkerGenerationParams,
} from './Serialization';

export {
  vectorToPoint,
  pointToVector,
  vectorsToPoints,
  pointsToVectors,
  serializePaths,
  deserializePaths,
  serializePoints,
  deserializePoints,
  toWorkerParams,
  getTransferables,
} from './Serialization';
export type { ShapeData } from './Serialization';
