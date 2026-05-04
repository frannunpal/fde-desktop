import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import { TensorField, DEFAULT_NOISE_PARAMS } from '../../Domain/Geometry/TensorField';
import { GridBasisField, RadialBasisField } from '../../Domain/Geometry/BasisField';
import { SeededRandom } from './SeededRandom';
import { tensorFieldToRecipe, recipeToTensorField } from './SerializeTensorField';

function buildField(seed = 'test-seed'): TensorField {
  const rng = new SeededRandom(seed);
  const field = new TensorField({ ...DEFAULT_NOISE_PARAMS }, rng.next.bind(rng));
  field.addField(new GridBasisField(new Vector2(10, 20), 100, 1.5, Math.PI / 4));
  field.addField(new RadialBasisField(new Vector2(50, 50), 200, 2));
  field.parks = [[new Vector2(0, 0), new Vector2(10, 0), new Vector2(10, 10)]];
  field.sea = [new Vector2(100, 0), new Vector2(200, 0), new Vector2(200, 100)];
  field.river = [new Vector2(50, 0), new Vector2(50, 100)];
  field.smooth = true;
  field.ignoreRiver = true;
  return field;
}

describe('SerializeTensorField', () => {
  it('round-trip preserves basis field shapes and counts', () => {
    // Arrange
    const field = buildField();

    // Act
    const recipe = tensorFieldToRecipe(field, 'test-seed');
    const restored = recipeToTensorField(recipe);

    // Assert
    expect(restored.getBasisFields()).toHaveLength(2);
    const grids = restored.getBasisFields().filter(b => b instanceof GridBasisField);
    const radials = restored.getBasisFields().filter(b => b instanceof RadialBasisField);
    expect(grids).toHaveLength(1);
    expect(radials).toHaveLength(1);
  });

  it('round-trip preserves polygons and flags', () => {
    // Arrange
    const field = buildField();

    // Act
    const restored = recipeToTensorField(tensorFieldToRecipe(field, 'test-seed'));

    // Assert
    expect(restored.parks).toHaveLength(1);
    expect(restored.parks[0][0]).toBeInstanceOf(Vector2);
    expect(restored.parks[0][2].y).toBe(10);
    expect(restored.sea).toHaveLength(3);
    expect(restored.river).toHaveLength(2);
    expect(restored.smooth).toBe(true);
    expect(restored.ignoreRiver).toBe(true);
  });

  it('round-trip preserves grid theta and radial size', () => {
    // Arrange
    const field = buildField();

    // Act
    const restored = recipeToTensorField(tensorFieldToRecipe(field, 'test-seed'));
    const grid = restored.getBasisFields().find(b => b instanceof GridBasisField) as GridBasisField;
    const radial = restored
      .getBasisFields()
      .find(b => b instanceof RadialBasisField) as RadialBasisField;

    // Assert
    expect(grid.theta).toBeCloseTo(Math.PI / 4, 10);
    expect(grid.centre.x).toBe(10);
    expect(grid.size).toBe(100);
    expect(grid.decay).toBe(1.5);
    expect(radial.centre.x).toBe(50);
    expect(radial.size).toBe(200);
  });

  it('produces deterministic noise — same seed yields same sample at a probe point', () => {
    // Arrange
    const seed = 'determinism-probe';
    const original = buildField(seed);
    original.parks = []; // park noise needs onLand path; sample outside parks for purity
    original.sea = [];
    original.river = [];
    const recipe = tensorFieldToRecipe(original, seed);

    // Act: rebuild a fresh field from the recipe
    const restored = recipeToTensorField(recipe);

    // Assert: tensor at a probe point matches between original and restored.
    // (Both use the same basis fields and same seeded noise params.)
    const probe = new Vector2(25, 25);
    const t1 = original.samplePoint(probe);
    const t2 = restored.samplePoint(probe);
    expect(t2.theta).toBeCloseTo(t1.theta, 10);
  });

  it('produces JSON-safe recipe (round-trips through JSON.stringify)', () => {
    // Arrange
    const field = buildField();

    // Act
    const recipe = tensorFieldToRecipe(field, 'test-seed');
    const cloned = JSON.parse(JSON.stringify(recipe));
    const restored = recipeToTensorField(cloned);

    // Assert
    expect(restored.getBasisFields()).toHaveLength(2);
    expect(restored.parks).toHaveLength(1);
  });
});
