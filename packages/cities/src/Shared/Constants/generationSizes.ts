export interface GenerationSize {
  label: string;
  width: number;
  height: number;
}

export const GENERATION_SIZES: GenerationSize[] = [
  { label: 'Small (800×600)', width: 800, height: 600 },
  { label: 'Medium (1024×768)', width: 1024, height: 768 },
  { label: 'Large (1200×800)', width: 1200, height: 800 },
  { label: 'HD (1920×1080)', width: 1920, height: 1080 },
];

export const DEFAULT_GENERATION_SIZE: GenerationSize = GENERATION_SIZES[0];
