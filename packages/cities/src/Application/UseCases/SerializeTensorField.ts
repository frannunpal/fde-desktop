/**
 * SerializeTensorField - Round-trip a TensorField through a JSON-safe recipe.
 *
 * Why a recipe and not a direct dump: TensorField wraps a NoiseFunction2D
 * built from a stateful PRNG (SeededRandom). The closure can't be serialized,
 * so we record the inputs that produced the field — basis fields, polygons,
 * noise params, and the original seed string — and rebuild a fresh equivalent
 * field on read.
 */

import { Vector2 } from 'three';
import {
  GridBasisField,
  RadialBasisField,
  type BasisField,
} from '../../Domain/Geometry/BasisField';
import { TensorField } from '../../Domain/Geometry/TensorField';
import type { TensorFieldRecipe } from '../Ports/ICityCache';
import { SeededRandom } from './SeededRandom';

const v2ToPlain = (v: Vector2) => ({ x: v.x, y: v.y });
const plainToV2 = (p: { x: number; y: number }) => new Vector2(p.x, p.y);

const polygonToPlain = (poly: Vector2[]) => poly.map(v2ToPlain);
const plainToPolygon = (poly: Array<{ x: number; y: number }>) => poly.map(plainToV2);

function basisFieldToRecipeEntry(field: BasisField): TensorFieldRecipe['basisFields'][number] {
  if (field instanceof GridBasisField) {
    return {
      type: 'grid',
      centre: v2ToPlain(field.centre),
      size: field.size,
      decay: field.decay,
      theta: field.theta,
    };
  }
  if (field instanceof RadialBasisField) {
    return {
      type: 'radial',
      centre: v2ToPlain(field.centre),
      size: field.size,
      decay: field.decay,
    };
  }
  throw new Error(`Unsupported BasisField type: ${field.fieldType}`);
}

export function tensorFieldToRecipe(field: TensorField, seedString: string): TensorFieldRecipe {
  return {
    noiseParams: { ...field.noiseParams },
    seedString,
    parks: field.parks.map(polygonToPlain),
    sea: polygonToPlain(field.sea),
    river: polygonToPlain(field.river),
    ignoreRiver: field.ignoreRiver,
    smooth: field.smooth,
    basisFields: field.getBasisFields().map(basisFieldToRecipeEntry),
  };
}

export function recipeToTensorField(recipe: TensorFieldRecipe): TensorField {
  const rng = new SeededRandom(recipe.seedString);
  const field = new TensorField({ ...recipe.noiseParams }, rng.next.bind(rng));

  for (const entry of recipe.basisFields) {
    if (entry.type === 'grid') {
      field.addField(
        new GridBasisField(plainToV2(entry.centre), entry.size, entry.decay, entry.theta),
      );
    } else {
      field.addField(new RadialBasisField(plainToV2(entry.centre), entry.size, entry.decay));
    }
  }

  field.parks = recipe.parks.map(plainToPolygon);
  field.sea = plainToPolygon(recipe.sea);
  field.river = plainToPolygon(recipe.river);
  field.ignoreRiver = recipe.ignoreRiver;
  field.smooth = recipe.smooth;

  return field;
}
