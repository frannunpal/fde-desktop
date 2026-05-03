import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { IndexedDBCityCache } from './IndexedDBCityCache';
import type { CityCacheEntry } from '../../Application/Ports/ICityCache';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';
import { createBuilding } from '../../Domain/Entities/Building';

function buildMapData(): GeneratedMapData {
  return {
    roads: {
      main: [[new Vector2(0, 0), new Vector2(10, 10)]],
      major: [],
      minor: [],
    },
    coastline: [new Vector2(0, 0), new Vector2(50, 0)],
    seaPolygon: [],
    riverPolygon: [],
    coastlineRoads: [],
    secondaryRiver: [],
    parks: [[new Vector2(5, 5), new Vector2(10, 5), new Vector2(10, 10)]],
  };
}

function buildEntry(seed: string, timestamp = Date.now()): CityCacheEntry {
  return {
    seed,
    timestamp,
    mapData: buildMapData(),
    buildings: [
      createBuilding('b-1', [new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1)], 12, 'flat'),
    ],
    tensorFieldRecipe: null,
  };
}

describe('IndexedDBCityCache', () => {
  let cache: IndexedDBCityCache;

  beforeEach(async () => {
    cache = new IndexedDBCityCache();
    await cache.clear();
  });

  it('returns null for unknown seed', async () => {
    // Act
    const result = await cache.get('unknown');

    // Assert
    expect(result).toBeNull();
  });

  it('round-trips an entry through put/get with rehydrated Vector2', async () => {
    // Arrange
    const entry = buildEntry('madrid');

    // Act
    await cache.put(entry);
    const restored = await cache.get('madrid');

    // Assert
    expect(restored).not.toBeNull();
    expect(restored!.seed).toBe('madrid');
    expect(restored!.buildings).toHaveLength(1);
    expect(restored!.buildings[0].id).toBe('b-1');
    expect(restored!.buildings[0].footprint[0]).toBeInstanceOf(Vector2);
    expect(restored!.mapData.roads.main[0][1].x).toBe(10);
    expect(restored!.mapData.coastline[1]).toBeInstanceOf(Vector2);
    expect(restored!.mapData.parks[0]).toHaveLength(3);
  });

  it('overwrites the entry on put with the same seed', async () => {
    // Arrange
    await cache.put(buildEntry('seed-x', 1000));

    // Act
    await cache.put(buildEntry('seed-x', 2000));
    const restored = await cache.get('seed-x');

    // Assert
    expect(restored!.timestamp).toBe(2000);
  });

  it('delete removes a stored entry', async () => {
    // Arrange
    await cache.put(buildEntry('barcelona'));

    // Act
    await cache.delete('barcelona');

    // Assert
    expect(await cache.get('barcelona')).toBeNull();
  });

  it('clear removes all entries', async () => {
    // Arrange
    await cache.put(buildEntry('a'));
    await cache.put(buildEntry('b'));

    // Act
    await cache.clear();

    // Assert
    expect(await cache.get('a')).toBeNull();
    expect(await cache.get('b')).toBeNull();
  });

  it('prune keeps the N most recent entries by timestamp', async () => {
    // Arrange — insert 5 entries with increasing timestamps
    await cache.put(buildEntry('oldest', 100));
    await cache.put(buildEntry('older', 200));
    await cache.put(buildEntry('mid', 300));
    await cache.put(buildEntry('newer', 400));
    await cache.put(buildEntry('newest', 500));

    // Act
    await cache.prune(2);

    // Assert
    expect(await cache.get('newest')).not.toBeNull();
    expect(await cache.get('newer')).not.toBeNull();
    expect(await cache.get('mid')).toBeNull();
    expect(await cache.get('older')).toBeNull();
    expect(await cache.get('oldest')).toBeNull();
  });

  it('prune is a no-op when entries fit under maxEntries', async () => {
    // Arrange
    await cache.put(buildEntry('only-one', 1));

    // Act
    await cache.prune(20);

    // Assert
    expect(await cache.get('only-one')).not.toBeNull();
  });
});
