/**
 * SerializeMapData - Pure conversion between GeneratedMapData (with Vector2)
 * and a plain JSON-safe shape suitable for IndexedDB storage.
 *
 * Vector2 instances cannot be structured-cloned with their prototype, so we
 * reduce them to {x, y} on write and re-hydrate on read.
 */

import { Vector2 } from 'three';
import type { GeneratedMapData, GeneratedRoads } from '../Ports/IMapGenerator';

export interface PlainPoint {
  x: number;
  y: number;
}

export interface SerializedRoads {
  main: PlainPoint[][];
  major: PlainPoint[][];
  minor: PlainPoint[][];
}

export interface SerializedMapData {
  roads: SerializedRoads;
  coastline: PlainPoint[];
  seaPolygon: PlainPoint[];
  riverPolygon: PlainPoint[];
  coastlineRoads: PlainPoint[][];
  secondaryRiver: PlainPoint[];
  parks: PlainPoint[][];
}

const v2ToPlain = (v: Vector2): PlainPoint => ({ x: v.x, y: v.y });
const plainToV2 = (p: PlainPoint): Vector2 => new Vector2(p.x, p.y);

const lineToPlain = (line: Vector2[]): PlainPoint[] => line.map(v2ToPlain);
const plainToLine = (line: PlainPoint[]): Vector2[] => line.map(plainToV2);

const linesToPlain = (lines: Vector2[][]): PlainPoint[][] => lines.map(lineToPlain);
const plainToLines = (lines: PlainPoint[][]): Vector2[][] => lines.map(plainToLine);

export function mapDataToJSON(data: GeneratedMapData): SerializedMapData {
  return {
    roads: {
      main: linesToPlain(data.roads.main),
      major: linesToPlain(data.roads.major),
      minor: linesToPlain(data.roads.minor),
    },
    coastline: lineToPlain(data.coastline),
    seaPolygon: lineToPlain(data.seaPolygon),
    riverPolygon: lineToPlain(data.riverPolygon),
    coastlineRoads: linesToPlain(data.coastlineRoads),
    secondaryRiver: lineToPlain(data.secondaryRiver),
    parks: linesToPlain(data.parks),
  };
}

export function mapDataFromJSON(json: SerializedMapData): GeneratedMapData {
  const roads: GeneratedRoads = {
    main: plainToLines(json.roads.main),
    major: plainToLines(json.roads.major),
    minor: plainToLines(json.roads.minor),
  };
  return {
    roads,
    coastline: plainToLine(json.coastline),
    seaPolygon: plainToLine(json.seaPolygon),
    riverPolygon: plainToLine(json.riverPolygon),
    coastlineRoads: plainToLines(json.coastlineRoads),
    secondaryRiver: plainToLine(json.secondaryRiver),
    parks: plainToLines(json.parks),
  };
}
