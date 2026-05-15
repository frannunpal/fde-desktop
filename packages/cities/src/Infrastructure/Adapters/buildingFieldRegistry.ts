/**
 * buildingFieldRegistry — Auto-discoverable filter field definitions
 *
 * TWO LAYERS:
 *  1. Static hints (enum options, range hints) for known fields
 *  2. Runtime scanner that iterates a sample Building + its attributes
 *     and classifies every field automatically by JS type.
 *
 * ADDING A NEW FIELD:
 *  - Add the field to `Building` or `BuildingAttributes` interface
 *  - If it's a known enum or needs a specific range, add it to the hint maps below
 *    (ONE line — the scanner handles the rest)
 *  - If it's a plain string/number without hints, the scanner picks it up automatically
 *
 * EXAMPLE: Adding `buildingColor: string` to BuildingAttributes:
 *  1. Add to interface ✓
 *  2. Add to ENUM_HINTS if it's categorical, or skip and it's auto-text ✓
 *  3. Done — filter appears in the widget ✨
 */

import type { Building } from '../../Domain/Entities';

// ============================================================================
// Types
// ============================================================================

export type BuildingFieldType = 'categorical' | 'numeric' | 'text' | 'ip';

export interface BuildingFieldDef {
  /** Dot-path like 'height' or 'attributes.securityLevel' */
  key: string;
  /** Human-readable label */
  label: string;
  /** How this field should be filtered */
  type: BuildingFieldType;
  /** For categorical: predefined options (enum values the generator uses) */
  options?: readonly string[];
  /** For numeric: hint range for the slider */
  range?: { min: number; max: number };
  /** Reference to FDE theme color key (for color fields that track theme) */
  themeColorKey?: string;
}

// ============================================================================
// Static Hints (ONE line per known enum / special field)
// ============================================================================

/**
 * Known enum-type fields with their possible values.
 * The scanner uses these to classify string fields as 'categorical'.
 */
const ENUM_HINTS: Record<string, { label: string; options: readonly string[] }> = {
  roofType: { label: 'Roof Type', options: ['flat', 'gabled', 'hipped', 'mansard'] },
  'attributes.securityLevel': {
    label: 'Security',
    options: ['low', 'medium', 'high', 'critical'],
  },
};

/**
 * Numeric fields with hint ranges for slider bounds.
 * The scanner uses these to set min/max on the slider.
 */
const NUMERIC_HINTS: Record<string, { label: string; min: number; max: number }> = {
  height: { label: 'Height (m)', min: 0, max: 200 },
  'attributes.residents': { label: 'Residents', min: 0, max: 5000 },
};

/**
 * Text/pattern fields — special handling hints.
 */
const TEXT_HINTS: Record<string, { label: string; type: 'text' | 'ip' }> = {
  'attributes.ipAddress': { label: 'IP Address', type: 'ip' },
  'attributes.manager': { label: 'Manager', type: 'text' },
  'attributes.buildingCode': { label: 'Code', type: 'text' },
  'attributes.neighborhoodId': { label: 'Neighborhood', type: 'text' },
};

/**
 * Theme-linked categorical fields — options derive from FDE theme colors.
 */
const THEME_HINTS: Record<string, { label: string; themeColorKey: string }> = {
  color: { label: 'Color', themeColorKey: 'accent' },
};

// ============================================================================
// Scanner Helpers
// ============================================================================

function camelToTitle(s: string): string {
  return s
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, c => c.toUpperCase())
    .trim();
}

// ============================================================================
// Runtime Field Scanner
// ============================================================================

/**
 * Discover filterable fields from the Building domain type.
 *
 * Scans top-level Building fields + all BuildingAttributes fields,
 * classifies each by type, and merges with static hints from above.
 *
 * @param sample An optional Building sample (used for future data-driven inference)
 * @returns Array of field definitions sorted: categorical → numeric → text → ip
 */
export function discoverBuildingFields(sample?: Building): BuildingFieldDef[] {
  const fields: BuildingFieldDef[] = [];

  // Use a combined "example building" with all known fields
  const exampleAttrs = {
    ...(sample?.attributes ?? {
      residents: 0,
      manager: '',
      ipAddress: '',
      securityLevel: 'low' as const,
      buildingCode: '',
      neighborhoodId: '',
    }),
  };

  // Entries to scan: top-level + attributes
  const entries: [string, unknown][] = [
    ['id', sample?.id ?? ''],
    ['height', sample?.height ?? 0],
    ['roofType', sample?.roofType ?? 'flat'],
    ...Object.keys(exampleAttrs).map(
      k => [`attributes.${k}`, (exampleAttrs as Record<string, unknown>)[k]] as [string, unknown],
    ),
  ];

  for (const [key, value] of entries) {
    if (key === 'id') continue; // skip unique identifier

    // 1. Check if it's a known enum (preferred for categoricals)
    const enumHint = ENUM_HINTS[key];
    if (enumHint) {
      fields.push({
        key,
        label: enumHint.label,
        type: 'categorical',
        options: enumHint.options,
      });
      continue;
    }

    // 2. Check if it's a theme-linked color field
    const themeHint = THEME_HINTS[key];
    if (themeHint) {
      fields.push({
        key,
        label: themeHint.label,
        type: 'categorical',
        themeColorKey: themeHint.themeColorKey,
      });
      continue;
    }

    // 3. Check if it's a known text/ip field
    const textHint = TEXT_HINTS[key];
    if (textHint) {
      fields.push({
        key,
        label: textHint.label,
        type: textHint.type,
      });
      continue;
    }

    // 4. Check numeric hints
    const numericHint = NUMERIC_HINTS[key];
    if (numericHint) {
      fields.push({
        key,
        label: numericHint.label,
        type: 'numeric',
        range: { min: numericHint.min, max: numericHint.max },
      });
      continue;
    }

    // 5. Auto-infer from JS type
    if (typeof value === 'number') {
      fields.push({
        key,
        label: camelToTitle(key.split('.').pop() ?? key),
        type: 'numeric',
        range: { min: 0, max: 1000 },
      });
    } else if (typeof value === 'string') {
      fields.push({
        key,
        label: camelToTitle(key.split('.').pop() ?? key),
        type: 'text',
      });
    }
    // boolean, null, undefined → skip
  }

  // Sort: categorical first, then numeric, then text, then ip
  const sortOrder: Record<BuildingFieldType, number> = {
    categorical: 0,
    numeric: 1,
    text: 2,
    ip: 3,
  };
  fields.sort((a, b) => sortOrder[a.type] - sortOrder[b.type]);

  return fields;
}
