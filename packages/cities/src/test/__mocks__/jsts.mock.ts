/**
 * Mock for jsts (Java Topology Suite) in test environment
 *
 * jsts uses a UMD bundle that doesn't work properly in jsdom.
 * This mock provides minimal implementations for the used functions.
 */

// Mock Coordinate class
class MockCoordinate {
  x: number;
  y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

// Create iterator-like interface for collections
function createIterator<T>(items: T[]) {
  let index = 0;
  return {
    hasNext() {
      return index < items.length;
    },
    next(): T {
      return items[index++];
    },
  };
}

// Mock LinearRing
class MockLinearRing {
  private coordinates: MockCoordinate[];

  constructor(coordinates: MockCoordinate[]) {
    this.coordinates = coordinates;
  }

  getCoordinates() {
    return this.coordinates;
  }

  getNumPoints() {
    return this.coordinates.length;
  }

  union(other: MockLineString) {
    return other;
  }
}

// Mock LineString
class MockLineString {
  private coordinates: MockCoordinate[];

  constructor(coordinates: MockCoordinate[]) {
    this.coordinates = coordinates;
  }

  getCoordinates() {
    return this.coordinates;
  }

  getNumPoints() {
    return this.coordinates.length;
  }

  buffer(_distance: number) {
    return new MockLineString(this.coordinates);
  }

  getGeometryType() {
    return 'LineString';
  }

  union(other: MockLinearRing | MockLineString) {
    return other;
  }
}

// Mock Point
class MockPoint {
  private coordinate: MockCoordinate;

  constructor(coordinate: MockCoordinate) {
    this.coordinate = coordinate;
  }

  getCoordinate() {
    return this.coordinate;
  }

  getGeometryType() {
    return 'Point';
  }
}

// Mock Polygon
class MockPolygon {
  private shell: MockLinearRing;
  private holes: unknown[];
  private coords: MockCoordinate[];

  constructor(shell: MockLinearRing, holes: unknown[] = []) {
    this.shell = shell;
    this.holes = holes;
    this.coords = shell.getCoordinates();
  }

  getCoordinates() {
    return this.coords;
  }

  getExteriorRing() {
    return this.shell;
  }

  getNumInteriorRing() {
    return this.holes.length;
  }

  getArea() {
    // Shoelace formula for polygon area
    let area = 0;
    for (let i = 0; i < this.coords.length - 1; i++) {
      area += this.coords[i].x * this.coords[i + 1].y - this.coords[i + 1].x * this.coords[i].y;
    }
    return Math.abs(area / 2);
  }

  getGeometryType() {
    return 'Polygon';
  }

  buffer(_distance: number) {
    return this;
  }

  contains(point: MockCoordinate) {
    const coords = this.coords;
    let inside = false;
    for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
      const xi = coords[i].x,
        yi = coords[i].y;
      const xj = coords[j].x,
        yj = coords[j].y;
      if (
        yi > point.y !== yj > point.y &&
        point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi
      ) {
        inside = !inside;
      }
    }
    return inside;
  }
}

// Collection with iterator support
class MockGeometryCollection {
  private items: MockPolygon[];

  constructor(items: MockPolygon[]) {
    this.items = items;
  }

  iterator() {
    return createIterator(this.items);
  }

  [Symbol.iterator]() {
    return this.items[Symbol.iterator]();
  }
}

// Mock GeometryFactory
class MockGeometryFactory {
  createLinearRing(coordinates: MockCoordinate[]) {
    return new MockLinearRing(coordinates);
  }

  createLineString(coordinates: MockCoordinate[]) {
    return new MockLineString(coordinates);
  }

  createPoint(coordinate: MockCoordinate) {
    return new MockPoint(coordinate);
  }

  createPolygon(shell: MockLinearRing, holes: unknown[] = []) {
    return new MockPolygon(shell, holes);
  }
}

// Mock Polygonizer
class MockPolygonizer {
  private geometries: MockLineString[] = [];

  add(geometry: MockLineString) {
    this.geometries.push(geometry);
  }

  getPolygons(): MockGeometryCollection {
    // Return a collection with an empty polygon that covers most of the world
    // This allows the algorithm to find "smallest" polygon
    const coords = [
      new MockCoordinate(-10000, -10000),
      new MockCoordinate(10000, -10000),
      new MockCoordinate(10000, 10000),
      new MockCoordinate(-10000, 10000),
      new MockCoordinate(-10000, -10000),
    ];
    const shell = new MockLinearRing(coords);
    return new MockGeometryCollection([new MockPolygon(shell)]);
  }
}

// Export the mock jsts module
const mockJsts = {
  geom: {
    GeometryFactory: MockGeometryFactory,
    Coordinate: MockCoordinate,
    CoordinateArraySequence: class CoordinateArraySequence {
      coordinates: MockCoordinate[];
      constructor(coords: MockCoordinate[]) {
        this.coordinates = coords;
      }
    },
  },
  operation: {
    polygonize: {
      Polygonizer: MockPolygonizer,
    },
  },
};

export default mockJsts;

// For ES module imports
export const geom = mockJsts.geom;
export const operation = mockJsts.operation;
