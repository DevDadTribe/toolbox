// The fifteen named plates. Colours are chosen by eye; every number here is safe to tune.
// Written by DevTribe Labs. AGPL-3.0-or-later.
import type { FieldMode, TilingName } from './math';

export interface Lamp {
  x: number; y: number;   // centre as a fraction of the hero (0..1, may sit outside)
  r: number;              // radius as a fraction of the hero width
  color: string;          // hex
  alpha: number;          // strength at the centre
}

export interface Floor {
  color: string;          // dot colour
  alpha: number;          // strongest dot opacity (bottom edge)
  spacing: number;        // dot pitch on the plate, in pixels at the screen centre
  height: number;         // how far up the hero the field reaches, 0..1
}

export interface Preset {
  name: string;
  use: string;            // when to pick it, in plain words
  tiling: TilingName;
  size: number;           // tile width as a fraction of the hero width
  tilt: number;           // degrees the plate leans back (0 = straight on)
  ratio: number;          // bottom tile size / top tile size
  base: string;           // colour between and behind tiles
  face: string;           // tile top colour
  seam: string;           // seam line colour
  seamWidth: number;      // CSS pixels
  wall: string;           // side wall colour when a tile stands up
  bevel: number;          // 0..1 strength of the edge highlight and shadow
  lamps: Lamp[];
  lampBlend: 'screen' | 'soft-light' | 'source-over';
  floor: Floor | null;
  lift: number;           // rise height as a fraction of a tile
  field: FieldMode;       // 'far' stands up the field away from the pointer
  reach: number;          // radius of the flat zone (or the lifted zone for 'near'), fraction of the hero diagonal
  metal: boolean;         // brushed vertical sheen on each tile
  print: boolean;         // paint the heading onto the tiles
  dark: boolean;          // dark ground (light heading) or light ground (dark heading)
  ink: string;            // suggested heading colour for this ground
  accent: [string, string]; // suggested gradient for an accent span in the heading
}

const graphite = {
  base: '#0d0d12', face: '#1d1d25', seam: '#09090d', seamWidth: 1.4, wall: '#07070a', bevel: 0.55,
};

const darkInk = { dark: true, ink: '#f5f5f7', accent: ['#a78bfa', '#38bdf8'] as [string, string] };
const lightInk = { dark: false, ink: '#17150f', accent: ['#7c3aed', '#0284c7'] as [string, string] };

type Defaulted = 'tiling' | 'size' | 'tilt' | 'ratio' | 'lampBlend' | 'lift' | 'field' | 'reach' | 'metal' | 'print';
const defaults: Pick<Preset, Defaulted> = {
  tiling: 'hex', size: 1 / 7.6, tilt: 24, ratio: 1.28, lampBlend: 'screen',
  lift: 0.24, field: 'far', reach: 0.42, metal: false, print: true,
};

const p = (o: Omit<Preset, keyof typeof defaults> & Partial<typeof defaults>): Preset => ({ ...defaults, ...o });

export const PRESETS: Preset[] = [
  p({
    name: 'graphite-violet', use: 'The flagship: a product or tool hero on a dark page, violet and cyan accents.',
    ...graphite, ...darkInk,
    lamps: [
      { x: 0.2, y: -0.05, r: 0.34, color: '#8b5cf6', alpha: 0.34 },
      { x: 0.88, y: -0.08, r: 0.42, color: '#22d3ee', alpha: 0.24 },
    ],
    floor: { color: '#a3a7bf', alpha: 0.55, spacing: 9, height: 0.3 },
  }),
  p({
    name: 'slate-amber', use: 'A warm, quiet dark hero for craft, hardware or a studio page.',
    base: '#0d0b0a', face: '#1d1a18', seam: '#080706', seamWidth: 1.4, wall: '#060504', bevel: 0.55,
    ...darkInk, accent: ['#fbbf24', '#fb923c'],
    lamps: [{ x: 0.16, y: -0.06, r: 0.5, color: '#f59e0b', alpha: 0.36 }],
    floor: { color: '#d6b98a', alpha: 0.36, spacing: 9, height: 0.28 },
  }),
  p({
    name: 'bone-ink', use: 'A light, paper-like hero with ink lines, for editorial or calm product pages.',
    base: '#d9d1c2', face: '#efe9de', seam: '#5a524a', seamWidth: 1, wall: '#5d564d', bevel: 0.35,
    ...lightInk,
    lamps: [{ x: 0.22, y: -0.08, r: 0.55, color: '#ffd8a8', alpha: 0.45 }],
    lampBlend: 'soft-light',
    floor: { color: '#4a443c', alpha: 0.4, spacing: 9, height: 0.3 },
  }),
  p({
    name: 'navy-aqua', use: 'A deep blue hero for data, finance or developer tools.',
    base: '#050b18', face: '#0f1a33', seam: '#040915', seamWidth: 1.4, wall: '#030712', bevel: 0.5,
    tilt: 30, ratio: 1.38, ...darkInk, accent: ['#2dd4bf', '#60a5fa'],
    lamps: [
      { x: 0.86, y: -0.06, r: 0.42, color: '#2dd4bf', alpha: 0.32 },
      { x: 0.14, y: -0.06, r: 0.4, color: '#3b82f6', alpha: 0.36 },
    ],
    floor: { color: '#7dd3fc', alpha: 0.32, spacing: 9, height: 0.3 },
  }),
  p({
    name: 'forest-brass', use: 'An earthy dark green hero for outdoor, food or sustainability pages.',
    base: '#06120c', face: '#132619', seam: '#051009', seamWidth: 1.4, wall: '#030a06', bevel: 0.5,
    ...darkInk, accent: ['#e9c46a', '#a7c957'],
    lamps: [
      { x: 0.18, y: -0.06, r: 0.42, color: '#c9a227', alpha: 0.36 },
      { x: 0.86, y: -0.02, r: 0.38, color: '#7a9a2e', alpha: 0.3 },
    ],
    floor: { color: '#efe6c8', alpha: 0.3, spacing: 9, height: 0.28 },
  }),
  p({
    name: 'octagon-tile-floor', use: 'A tiled-floor look for interiors, architecture or a showroom.',
    tiling: 'octagon', size: 1 / 9, ...graphite, face: '#1f2127', ...darkInk,
    lamps: [
      { x: 0.2, y: -0.06, r: 0.42, color: '#dbe7ff', alpha: 0.16 },
      { x: 0.82, y: -0.06, r: 0.42, color: '#e6f0ff', alpha: 0.14 },
    ],
    floor: null,
  }),
  p({
    name: 'cube-field', use: 'Stacked-cube depth even at rest, for building, blocks or platform pages.',
    tiling: 'cube', size: 1 / 11, ...graphite, face: '#232229', bevel: 0.35, ...darkInk,
    lamps: [
      { x: 0.2, y: -0.05, r: 0.36, color: '#8b5cf6', alpha: 0.4 },
      { x: 0.86, y: -0.06, r: 0.4, color: '#14b8a6', alpha: 0.28 },
    ],
    floor: null, lift: 0.16,
  }),
  p({
    name: 'triangle-facets', use: 'A faceted, gem-cut look for launches and creative tools; the gentlest lift.',
    tiling: 'tri', size: 1 / 9.5, ...graphite, face: '#1c1d27', bevel: 0.4,
    ...darkInk, accent: ['#fb7185', '#60a5fa'],
    lamps: [
      { x: 0.12, y: -0.08, r: 0.4, color: '#fb7185', alpha: 0.26 },
      { x: 0.88, y: -0.08, r: 0.45, color: '#3b82f6', alpha: 0.32 },
    ],
    floor: null, lift: 0.12,
  }),
  p({
    name: 'long-hex-runway', use: 'Wide hexes running away like a runway, for speed, travel or launches.',
    tiling: 'longhex', size: 1 / 6.2, tilt: 42, ratio: 1.9, ...graphite, face: '#1c1d23', ...darkInk,
    lamps: [
      { x: 0.2, y: -0.08, r: 0.36, color: '#a78bfa', alpha: 0.26 },
      { x: 0.84, y: -0.08, r: 0.4, color: '#67e8f9', alpha: 0.2 },
    ],
    floor: { color: '#c3c7d6', alpha: 0.36, spacing: 9, height: 0.32 },
  }),
  p({
    name: 'square-grid-steep', use: 'A hard-tilted grid with depth, for games, events or bold launches.',
    tiling: 'square', size: 1 / 11, tilt: 50, ratio: 2.05, ...graphite, face: '#141a1f', base: '#070a0d',
    seam: '#05080a', wall: '#030506', ...darkInk, accent: ['#2dd4bf', '#a3e635'],
    lamps: [
      { x: 0.18, y: -0.06, r: 0.42, color: '#14b8a6', alpha: 0.32 },
      { x: 0.85, y: -0.06, r: 0.38, color: '#a3e635', alpha: 0.22 },
    ],
    floor: null,
  }),
  p({
    name: 'flat-plate', use: 'The flagship hex plate seen straight on, for layouts that want no perspective.',
    tilt: 0, ratio: 1, ...graphite, ...darkInk,
    lamps: [
      { x: 0.2, y: -0.05, r: 0.36, color: '#8b5cf6', alpha: 0.4 },
      { x: 0.88, y: -0.08, r: 0.42, color: '#22d3ee', alpha: 0.24 },
    ],
    floor: { color: '#a3a7bf', alpha: 0.4, spacing: 9, height: 0.3 },
  }),
  p({
    name: 'quiet-signin', use: 'A calm sign-in or settings screen: big tiles, faint seams, half the lift, no print.',
    size: 1 / 5.4, tilt: 12, ratio: 1.1, base: '#0e1015', face: '#171a21', seam: '#12141a', seamWidth: 1,
    wall: '#0a0b0f', bevel: 0.25, ...darkInk,
    lamps: [{ x: 0.5, y: -0.15, r: 0.55, color: '#3b5bdb', alpha: 0.2 }],
    floor: null, lift: 0.17, print: false,
  }),
  p({
    name: 'plum-slant', use: 'Slanted panels in plum, rose and gold, for fashion, beauty or music.',
    tiling: 'slant', size: 1 / 8, base: '#12060f', face: '#22111e', seam: '#0c050b', seamWidth: 1.4,
    wall: '#08030a', bevel: 0.5, ...darkInk, accent: ['#f472b6', '#f5c451'],
    lamps: [
      { x: 0.14, y: -0.06, r: 0.42, color: '#f472b6', alpha: 0.3 },
      { x: 0.86, y: -0.06, r: 0.4, color: '#f5c451', alpha: 0.22 },
    ],
    floor: { color: '#f9a8d4', alpha: 0.32, spacing: 9, height: 0.3 },
  }),
  p({
    name: 'frost-square', use: 'A cool, light grid for health, science or a clean dashboard landing.',
    tiling: 'square', size: 1 / 10, tilt: 26, ratio: 1.3, base: '#c9d3de', face: '#e5ebf2', seam: '#6f7f91',
    seamWidth: 1, wall: '#5b6878', bevel: 0.3, ...lightInk, accent: ['#0284c7', '#0f766e'],
    lamps: [{ x: 0.7, y: -0.1, r: 0.6, color: '#7dd3fc', alpha: 0.5 }], lampBlend: 'soft-light',
    floor: { color: '#475569', alpha: 0.42, spacing: 9, height: 0.28 },
  }),
  p({
    name: 'cobalt-capsules', use: 'Spaced metal bars like level meters, for audio, voice or streaming; the pointer lifts them.',
    tiling: 'capsule', size: 1 / 18, tilt: 22, ratio: 1.25, base: '#030406', face: '#132250', seam: '#02030a',
    seamWidth: 1, wall: '#050a1c', bevel: 0.5, metal: true, ...darkInk, accent: ['#60a5fa', '#93c5fd'],
    lamps: [
      { x: 0.2, y: -0.06, r: 0.4, color: '#3b82f6', alpha: 0.22 },
      { x: 0.84, y: -0.06, r: 0.4, color: '#60a5fa', alpha: 0.18 },
    ],
    floor: null, field: 'near', reach: 0.18, lift: 0.3,
  }),
];

export const PRESET_NAMES = PRESETS.map((x) => x.name);

export function getPreset(name: string): Preset {
  const found = PRESETS.find((x) => x.name === name);
  if (!found) throw new Error(`plate-effects: unknown preset "${name}". Try one of: ${PRESET_NAMES.join(', ')}`);
  return found;
}
