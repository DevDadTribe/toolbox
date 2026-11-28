// The catalogue. Each preset is a name the owner can say: "add the water-binary background".
import { mountHaloField, type HaloPalette } from './effects/halo-field';
import { mountGlyphWind, CHARSETS } from './effects/glyph-wind';
import { mountGlyphWater } from './effects/glyph-water';
import { mountGlyphRain } from './effects/glyph-rain';
import { mountFlowField } from './effects/flow-field';
import { mountCursorFlashlight } from './effects/cursor-flashlight';
import type { AmbientRefusal } from './core/a11y';
import type { AmbientHandle, AmbientStats, AmbientStatus, CalmZone } from './types';

export type PresetEffect = 'halo-field' | 'glyph-wind' | 'glyph-water' | 'glyph-rain' | 'flow-field' | 'cursor-flashlight';

export interface Preset {
  name: string;
  effect: PresetEffect;
  title: string;
  blurb: string;
  mount: (host: HTMLElement, overrides?: Record<string, unknown>) => AmbientHandle;
}


// Halo palettes: three stops each, dark and light. 'ink' = the host's text colour.
const HALO: Record<string, HaloPalette> = {
  confetti: { dark: ['#8ea6ff', '#4f7dff', '#b38cff'], light: ['#2f5bea', '#f04e64', '#f5b301'], mid: 0.55 },
  brand: { dark: ['#9db4ff', '#5b82fa', '#2f5bea'], light: ['#5b82fa', '#315dd5', '#1d3b9a'], mid: 0.5 },
  ember: { dark: ['#ffd27a', '#ff7a45', '#ff3d6e'], light: ['#f59e0b', '#ea580c', '#e11d48'], mid: 0.5 },
  aurora: { dark: ['#5eead4', '#60a5fa', '#c084fc'], light: ['#0d9488', '#2563eb', '#9333ea'], mid: 0.5 },
  frost: { dark: ['#ffffff', '#cfe0ff', '#8fb2ff'], light: ['#64748b', '#334155', '#0f172a'], mid: 0.5 },
  mono: { dark: ['ink', 'ink', 'ink'], light: ['ink', 'ink', 'ink'], mid: 0.5 },
  love: { dark: ['#ff8fb1', '#ff4d7d', '#c2185b'], light: ['#f472b6', '#e11d48', '#9f1239'], mid: 0.5 },
  neon: { dark: ['#22d3ee', '#a855f7', '#f43f5e'], light: ['#0891b2', '#7c3aed', '#db2777'], mid: 0.5 },
  honey: { dark: ['#fde68a', '#f59e0b', '#b45309'], light: ['#f59e0b', '#d97706', '#92400e'], mid: 0.5 },
  ocean: { dark: ['#a5f3fc', '#38bdf8', '#2563eb'], light: ['#06b6d4', '#0284c7', '#1e40af'], mid: 0.5 },
  garden: { dark: ['#fde047', '#a3e635', '#22c55e'], light: ['#eab308', '#65a30d', '#15803d'], mid: 0.5 },
  radar: { dark: ['#bbf7d0', '#4ade80', '#15803d'], light: ['#16a34a', '#15803d', '#14532d'], mid: 0.5 },
  heat: { dark: ['#fef08a', '#fb923c', '#7c3aed'], light: ['#ef4444', '#f59e0b', '#3b82f6'], mid: 0.45 },
  candy: { dark: ['#f9a8d4', '#c4b5fd', '#93c5fd'], light: ['#ec4899', '#8b5cf6', '#3b82f6'], mid: 0.5 },
  ice: { dark: ['#ffffff', '#e0f2fe', '#bae6fd'], light: ['#94a3b8', '#64748b', '#475569'], mid: 0.5 },
  fire: { dark: ['#fef3c7', '#fb923c', '#dc2626'], light: ['#f59e0b', '#ea580c', '#b91c1c'], mid: 0.45 },
  // monochrome and metallic: white on black fading to blue or to black; black on white fading to metal
  frostBlue: { dark: ['#ffffff', '#bcd4ff', '#3b82f6'], light: ['#0a0a0c', '#1e3a8a', '#3b82f6'], mid: 0.5 },
  silver: { dark: ['#ffffff', '#a1a1aa', '#3f3f46'], light: ['#0a0a0a', '#52525b', '#a1a1aa'], mid: 0.5 },
  chrome: { dark: ['#ffffff', '#d4d8de', '#7b8494'], light: ['#0b0c0e', '#5b6270', '#b6bcc6'], mid: 0.45 },
  steel: { dark: ['#f8fafc', '#94a3b8', '#1e40af'], light: ['#0b0f17', '#334155', '#7f93ad'], mid: 0.5 },
  champagne: { dark: ['#ffffff', '#e8d9b5', '#a8874e'], light: ['#0c0a07', '#6b5634', '#b8975a'], mid: 0.5 },
};

// Multicolor swatches: flat colours, each mark takes one (no muddy blends).
const SW: Record<string, { dark: string[]; light: string[] }> = {
  prism: { dark: ['#5b9bff', '#ff6257', '#ffc53d', '#3ddc84'], light: ['#1a73e8', '#d93025', '#e8a200', '#188038'] },
  prism5: { dark: ['#5b9bff', '#ff6257', '#ffc53d', '#3ddc84', '#b388ff'], light: ['#1a73e8', '#d93025', '#e8a200', '#188038', '#7c3aed'] },
  sunset: { dark: ['#ff7a59', '#ffb347', '#ff5fa2', '#a78bfa'], light: ['#e8552f', '#d98200', '#db2777', '#7c3aed'] },
  tropic: { dark: ['#2dd4bf', '#a3e635', '#38bdf8', '#f472b6'], light: ['#0d9488', '#4d7c0f', '#0284c7', '#db2777'] },
  devtribe: { dark: ['#22d3ee', '#8b5cf6', '#f472b6', '#e0e7ff'], light: ['#0891b2', '#7c3aed', '#db2777', '#334155'] },
  pastel: { dark: ['#f9a8d4', '#a5b4fc', '#86efac', '#fde68a'], light: ['#ec4899', '#6366f1', '#16a34a', '#d97706'] },
  neon: { dark: ['#00f5d4', '#f15bb5', '#fee440', '#9b5de5', '#00bbf9'], light: ['#0f9d8a', '#d6338f', '#c9a800', '#7c3aed', '#0284c7'] },
  jewel: { dark: ['#34d399', '#60a5fa', '#a78bfa', '#f472b6', '#fbbf24'], light: ['#059669', '#2563eb', '#7c3aed', '#db2777', '#d97706'] },
  spectrum: { dark: ['#f87171', '#fb923c', '#facc15', '#4ade80', '#60a5fa', '#c084fc'], light: ['#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#2563eb', '#9333ea'] },
  ocean: { dark: ['#22d3ee', '#38bdf8', '#818cf8', '#5eead4'], light: ['#0891b2', '#0284c7', '#4f46e5', '#0d9488'] },
};

// Shared settings for the wave family: thin dashes that point away from the ribbon, a soft bend
// toward the mouse, a slow wander when the mouse is away, no light inside, very little at rest.
const WAVE_BASE = {
  outline: 'wave' as const, wave: { amp: 0.1, cycles: 1.2, bend: 0.6, spread: 0.24, floor: 0.3 },
  spring: 0.3, follow: 1.4, wander: 0.45, home: [0.5, 0.5] as [number, number],
  band: 115, edge: 30, inner: 0, patch: 0.12, rest: 0.025, size: 13, spacing: 17, push: 16, drift: 4, strength: 0.24,
};

export const PRESETS: Preset[] = [
  { name: 'halo-confetti', effect: 'halo-field', title: 'Halo field, confetti', blurb: 'The reference look: a scatter of tiny dashes that grow and turn outward where a soft halo passes. The halo follows the mouse and breathes; blue to coral to gold.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.confetti, ...o }) },
  { name: 'halo-azure', effect: 'halo-field', title: 'Halo field, azure', blurb: 'The confetti halo in our blues only. For a blue hero or sign-in screen.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.brand, ...o }) },
  { name: 'halo-orbit', effect: 'halo-field', title: 'Halo orbit', blurb: 'The dashes turn to run around the halo instead of away from it, with a slow spin: a vortex that follows the mouse.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.aurora, turn: 'orbit', spin: 0.15, push: 10, wobble: 0.3, ...o }) },
  { name: 'halo-dots', effect: 'halo-field', title: 'Halo dots', blurb: 'Round dots instead of dashes, a little denser. The quietest halo: a lens of colour moving over a dot field.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.confetti, shape: 'dot', size: 6, aspect: 1, spacing: 16, push: 12, ...o }) },
  { name: 'halo-sparks', effect: 'halo-field', title: 'Halo sparks', blurb: 'Long thin needles pointed by a slow flow field, warm ember colours. Reads as heat or energy.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.ember, shape: 'needle', turn: 'flow', size: 20, aspect: 0.16, spacing: 22, wobble: 0.9, ...o }) },
  { name: 'halo-shards', effect: 'halo-field', title: 'Halo shards', blurb: 'Small triangles that point away from the halo like a burst; aurora colours. For launch and announcement pages.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.aurora, shape: 'shard', size: 11, aspect: 0.7, spacing: 22, push: 26, ...o }) },
  { name: 'halo-twin', effect: 'halo-field', title: 'Halo twins', blurb: 'Two halos wander apart; the mouse leads the first. Where they cross, both light. For wide heroes and big screens.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.confetti, halos: 2, radius: 0.2, wander: 0.22, ...o }) },
  { name: 'halo-starfield', effect: 'halo-field', title: 'Halo starfield', blurb: 'White and ice-blue dots, a wide slow halo and soft patches everywhere. A night sky that brightens where you look.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.frost, shape: 'dot', size: 4.5, aspect: 1, spacing: 13, radius: 0.36, patch: 0.6, inner: 0.45, follow: 0.9, push: 8, ...o }) },
  { name: 'halo-mono', effect: 'halo-field', title: 'Halo field, ink', blurb: 'The confetti halo drawn in the host text colour only. For quiet pages where colour would compete.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.mono, strength: 0.22, ...o }) },
  // ---- halo field, wave two: thirty experiences built on the same engine (2026-11-22) ----
  { name: 'halo-heart', effect: 'halo-field', title: 'Heart halo', blurb: 'The light follows a heart-shaped outline instead of a ring, and the marks are little hearts. Love pages, thank-you screens, Valentine offers.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.love, outline: 'heart', shape: 'heart', size: 14, spacing: 20, radius: 0.44, band: 110, push: 14, rest: 0.06, ...o }) },
  { name: 'halo-comet', effect: 'halo-field', title: 'Comet trail', blurb: 'Five halos chase the mouse in a line, each smaller and fainter, so a fast move leaves a comet tail of dashes.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.fire, mode: 'trail', count: 6, radius: 0.16, band: 60, edge: 26, ...o }) },
  { name: 'halo-black-hole', effect: 'halo-field', title: 'Black hole', blurb: 'The halo pulls the marks in and spins them round it. Dark, violet, a little ominous. Good for "everything in one place" messages.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.neon, turn: 'orbit', pull: 40, swirl: 46, push: 0, inner: 0.7, radius: 0.18, glow: 0.4, ...o }) },
  { name: 'halo-supernova', effect: 'halo-field', title: 'Supernova', blurb: 'Shards blow outward hard from the halo; every click is a big shockwave. Launch day, big announcements.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.fire, shape: 'shard', size: 12, aspect: 0.7, push: 42, tapPush: 2.6, tapSpeed: 520, breathe: 0.25, ...o }) },
  { name: 'halo-rainbow', effect: 'halo-field', title: 'Rainbow wheel', blurb: 'Colour follows the angle round the halo, a full slowly turning colour wheel. Playful, creative-tool pages.',
    mount: (h, o) => mountHaloField(h, { rainbow: true, colorMode: 'angle', hueSpeed: 0.04, ...o }) },
  { name: 'halo-sonar', effect: 'halo-field', title: 'Sonar', blurb: 'A green grid of dots; the halo sends a ring out on its own every two seconds, like a radar sweep. Monitoring, uptime, "always watching".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.radar, layout: 'grid', shape: 'dot', size: 5, spacing: 18, rest: 0.12, pulse: { everyS: 2.2, at: 'halo', force: 0.9 }, tapSpeed: 300, push: 6, ...o }) },
  { name: 'halo-sunflower', effect: 'halo-field', title: 'Sunflower', blurb: 'Dots laid out in a sunflower spiral from the centre, coloured by distance from the halo. Organic, calm, growth stories.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.garden, layout: 'spiral', shape: 'dot', size: 6, spacing: 17, colorMode: 'distance', rest: 0.1, push: 10, ...o }) },
  { name: 'halo-lens', effect: 'halo-field', title: 'Magnifier', blurb: 'A plain dot grid that bulges outward under the halo like a lens, with every dot inside lit. Zoom, detail, "look closer".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.brand, layout: 'grid', shape: 'dot', size: 6, spacing: 20, rest: 0.22, inner: 0.95, push: 34, band: 60, edge: 30, ...o }) },
  { name: 'halo-hive', effect: 'halo-field', title: 'Hive', blurb: 'Hexagon marks on a honeycomb layout in honey colours. Teams, communities, "your hive".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.honey, layout: 'hex', shape: 'hex', size: 10, spacing: 22, rest: 0.1, push: 12, wobble: 0, turn: 'heading', heading: 30, ...o }) },
  { name: 'halo-plus-grid', effect: 'halo-field', title: 'Plus grid', blurb: 'A Swiss grid of plus signs that light where the halo passes. Clean, technical, product and pricing pages.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.mono, layout: 'grid', shape: 'plus', size: 11, spacing: 26, rest: 0.3, push: 8, wobble: 0, turn: 'heading', heading: 0, ...o }) },
  { name: 'halo-snow', effect: 'halo-field', title: 'Snowfall', blurb: 'White dots drift down and wrap round; under the halo they brighten and get pushed aside. Winter and holiday pages.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.ice, shape: 'dot', size: 6.5, spacing: 16, fall: [6, 34], rest: 0.34, push: 26, twinkle: 0.3, ...o }) },
  { name: 'halo-bubbles', effect: 'halo-field', title: 'Bubbles', blurb: 'Hollow rings rise and wrap; the halo inflates the ones it passes. Water, freshness, "fizz".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.ocean, shape: 'ring', size: 11, spacing: 24, fall: [0, -26], rest: 0.14, push: 18, ...o }) },
  { name: 'halo-fireflies', effect: 'halo-field', title: 'Fireflies', blurb: 'Warm glowing dots blink on and off at their own pace; the halo gathers a cloud of them. Evening, cosy, warm brands.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.honey, shape: 'dot', size: 5, spacing: 30, twinkle: 1, glow: 0.8, rest: 0.08, patch: 0.7, inner: 0.5, follow: 0.8, ...o }) },
  { name: 'halo-twinkle', effect: 'halo-field', title: 'Twinkle stars', blurb: 'Small five-point stars that twinkle; the halo makes them bloom. Night sections, rewards, "you are a star".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.candy, shape: 'star', size: 13, spacing: 22, twinkle: 0.8, rest: 0.22, push: 12, ...o }) },
  { name: 'halo-vortex', effect: 'halo-field', title: 'Vortex', blurb: 'Dashes swirl hard round the halo like water down a drain, tails pointing along the spin. Automation, "it all flows".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.ocean, turn: 'orbit', swirl: 60, pull: 12, push: 4, spin: 0.25, radius: 0.22, ...o }) },
  { name: 'halo-magnet', effect: 'halo-field', title: 'Magnet field', blurb: 'The mouse is one pole and a slow drifting point is the other; every dash lines up along the field lines between them. Science, "connecting two sides".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.neon, mode: 'anchor', turn: 'dipole', rest: 0.3, wobble: 0.05, push: 6, ...o }) },
  { name: 'halo-iron-filings', effect: 'halo-field', title: 'Iron filings', blurb: 'The magnet field drawn in thin grey needles, dense, like filings on paper. Serious, engineering, B2B.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.mono, mode: 'anchor', turn: 'dipole', shape: 'needle', size: 15, aspect: 0.16, spacing: 13, rest: 0.7, wobble: 0.03, push: 4, ...o }) },
  { name: 'halo-party', effect: 'halo-field', title: 'Party confetti', blurb: 'Mixed shapes (dashes, dots, rings, plus signs, stars, arrows) spinning in shifting rainbow colours; clicks throw them. Celebrations, sign-up success.',
    mount: (h, o) => mountHaloField(h, { shape: 'mixed', rainbow: true, colorMode: 'cycle', hueSpeed: 0.08, turn: 'spin', spin: 1.2, size: 11, tapPush: 2.2, ...o }) },
  { name: 'halo-scanner', effect: 'halo-field', title: 'Scanner', blurb: 'The light is a horizontal line that follows the mouse up and down, like a document scanner. Reading, checking, AI review.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.brand, outline: 'line', layout: 'grid', shape: 'dash', spacing: 16, size: 10, band: 90, edge: 20, turn: 'heading', heading: 90, wobble: 0.1, push: 10, ...o }) },
  { name: 'halo-crosshair', effect: 'halo-field', title: 'Crosshair', blurb: 'Two lines of light cross at the mouse over a grid of plus signs. Targeting, precision, analytics.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.radar, outline: 'cross', layout: 'grid', shape: 'plus', size: 7, spacing: 22, band: 50, edge: 14, rest: 0.08, follow: 4, push: 6, wobble: 0, turn: 'heading', heading: 0, ...o }) },
  { name: 'halo-square', effect: 'halo-field', title: 'Square halo', blurb: 'A rounded-square outline of light, like an app icon frame, with dashes pointing out. Apps, product tiles, tech.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.aurora, outline: 'square', radius: 0.24, ...o }) },
  { name: 'halo-starburst', effect: 'halo-field', title: 'Starburst', blurb: 'A five-point star outline that breathes, with shards pushed outward from it. Rewards, five-star reviews.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.honey, outline: 'star', shape: 'shard', size: 11, aspect: 0.7, radius: 0.32, push: 22, ...o }) },
  { name: 'halo-rain', effect: 'halo-field', title: 'Rain on a pond', blurb: 'Raindrops land at random and send small rings across a calm dot field; the halo is a soft lit patch. Calm, wellness, "a fresh start".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.ocean, shape: 'dot', size: 5, spacing: 15, rest: 0.08, inner: 0.25, pulse: { everyS: 0.9, at: 'random', force: 0.6 }, tapSpeed: 160, push: 8, ...o }) },
  { name: 'halo-scroll', effect: 'halo-field', title: 'Scroll light', blurb: 'The halo sits at the middle of the screen and travels down the section as you scroll; the mouse moves it sideways. Long landing pages, story pages.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.confetti, mode: 'scroll', radius: 0.24, ...o }) },
  { name: 'halo-kaleido', effect: 'halo-field', title: 'Kaleidoscope', blurb: 'Your halo is copied into all four corners, mirrored, so one mouse draws a symmetric pattern. Creative, playful, "see it from every side".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.candy, mode: 'mirror', rainbow: true, colorMode: 'angle', hueSpeed: 0.03, radius: 0.18, ...o }) },
  { name: 'halo-orbiters', effect: 'halo-field', title: 'Orbiters', blurb: 'Three small halos circle the mouse like moons. Integrations, "everything around you", ecosystems.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.aurora, mode: 'orbit', count: 3, radius: 0.2, orbitSize: 1.3, orbitSpeed: 0.1, ...o }) },
  { name: 'halo-arrows', effect: 'halo-field', title: 'Point to it', blurb: 'Chevrons all point toward the halo, so the page points at whatever the mouse is on. Put it behind a call-to-action.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.brand, shape: 'chevron', turn: 'inward', size: 13, spacing: 24, rest: 0.38, push: -10, wobble: 0.1, ...o }) },
  { name: 'halo-heatmap', effect: 'halo-field', title: 'Heat map', blurb: 'Dots coloured hot at the halo and cool far away, a live heat map following the mouse. Analytics, "see where attention goes".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.heat, shape: 'dot', layout: 'grid', size: 7, spacing: 16, colorMode: 'distance', rest: 0.35, inner: 0.8, push: 6, radius: 0.26, ...o }) },
  { name: 'halo-neon', effect: 'halo-field', title: 'Neon', blurb: 'Glowing dashes whose colours slowly cycle cyan, violet and pink. Best on dark. Nightlife, gaming, creators.',
    mount: (h, o) => mountHaloField(h, { palette: HALO.neon, glow: 0.9, colorMode: 'cycle', hueSpeed: 0.06, aspect: 0.22, ...o }) },
  { name: 'halo-azure-pulse', effect: 'halo-field', title: 'Azure pulse', blurb: 'The azure halo sends a soft ring out every three seconds, like a message going out. Sign-in, onboarding, "message sent".',
    mount: (h, o) => mountHaloField(h, { palette: HALO.brand, pulse: { everyS: 3, at: 'halo', force: 0.7 }, tapSpeed: 260, ...o }) },
  // ---- Multicolor: every mark one flat colour----
  { name: 'halo-multi', effect: 'halo-field', title: 'Multicolor halo', blurb: 'The halo in full colour: every dash is blue, red, yellow or green, and grows and turns outward where the halo passes.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.prism, colorMode: 'seed', ...o }) },
  { name: 'halo-multi-arc', effect: 'halo-field', title: 'Colour arc', blurb: 'Four colours in slices round the halo, slowly turning, so the light reads like a spinning colour ring.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.prism, colorMode: 'angle', hueSpeed: 0.05, ...o }) },
  { name: 'halo-multi-patches', effect: 'halo-field', title: 'Colour patches', blurb: 'Big soft areas of one colour drift across the field; the halo lights whichever patch it is over.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.prism5, colorMode: 'noise', colorScale: 1.6, ...o }) },
  { name: 'halo-multi-dots', effect: 'halo-field', title: 'Multicolor dots', blurb: 'Round dots in five colours, pushed out by the halo like beads on a table.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.prism5, colorMode: 'seed', shape: 'dot', size: 6, aspect: 1, spacing: 16, push: 14, ...o }) },
  { name: 'halo-multi-sunset', effect: 'halo-field', title: 'Sunset confetti', blurb: 'Coral, amber, pink and violet dashes. Warm and friendly for offers and events.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.sunset, colorMode: 'seed', ...o }) },
  { name: 'halo-multi-tropic', effect: 'halo-field', title: 'Tropic confetti', blurb: 'Teal, lime, sky and pink shards. Fresh and summery.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.tropic, colorMode: 'seed', shape: 'shard', size: 11, aspect: 0.7, spacing: 22, push: 24, ...o }) },
  { name: 'halo-multi-devtribe', effect: 'halo-field', title: 'DevTribe multicolor', blurb: 'Cyan, violet, pink and white dashes with a soft glow: the DevTribe Labs colours, one per mark.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.devtribe, colorMode: 'seed', glow: 0.45, ...o }) },
  { name: 'halo-multi-pastel', effect: 'halo-field', title: 'Pastel confetti', blurb: 'Soft pink, lilac, mint and butter. Gentle on light pages.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.pastel, colorMode: 'seed', rest: 0.08, ...o }) },
  { name: 'halo-multi-comet', effect: 'halo-field', title: 'Multicolor comet', blurb: 'A comet tail of six halos chases the mouse, each mark its own colour.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.neon, colorMode: 'seed', mode: 'trail', count: 6, radius: 0.16, band: 60, edge: 26, ...o }) },
  { name: 'halo-multi-orbit', effect: 'halo-field', title: 'Multicolor orbiters', blurb: 'Three halos circle the mouse, lighting jewel-coloured dashes as they go.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.jewel, colorMode: 'seed', mode: 'orbit', count: 3, radius: 0.2, orbitSize: 1.3, orbitSpeed: 0.1, ...o }) },
  { name: 'halo-multi-stars', effect: 'halo-field', title: 'Multicolor stars', blurb: 'Twinkling stars in six colours. Celebrations, launches, sign-up success.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.spectrum, colorMode: 'seed', shape: 'star', size: 13, spacing: 22, twinkle: 0.8, rest: 0.18, push: 12, ...o }) },
  { name: 'halo-multi-grid', effect: 'halo-field', title: 'Multicolor grid', blurb: 'A tidy grid of short dashes; the halo pushes them aside in four colours. Calm and techy.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.prism, colorMode: 'seed', layout: 'grid', spacing: 18, size: 10, push: 16, wobble: 0.15, ...o }) },
  { name: 'halo-multi-ocean', effect: 'halo-field', title: 'Ocean multicolor', blurb: 'Cyan, sky, indigo and sea green, in slow drifting patches. Cool and calm.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.ocean, colorMode: 'noise', colorScale: 1.4, ...o }) },
  { name: 'halo-multi-spectrum', effect: 'halo-field', title: 'Spectrum ring', blurb: 'Six colours in slices round the halo that turn as you move. Bold and playful.',
    mount: (h, o) => mountHaloField(h, { swatches: SW.spectrum, colorMode: 'angle', hueSpeed: 0.03, radius: 0.3, ...o }) },
  // ---- Waves: the light rides a ribbon across the whole pane and swings toward the mouse ----
  { name: 'halo-wave', effect: 'halo-field', title: 'Colour wave', blurb: 'One soft wave of light runs across the whole screen. The mouse pulls it up or down, and it swings past and settles. Four flat colours, very quiet.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, swatches: SW.prism, colorMode: 'seed', ...o }) },
  { name: 'halo-wave-silk', effect: 'halo-field', title: 'Silk ribbons', blurb: 'Three thin ribbons of needles flow side by side across the screen, each its own colour, all lying along the current.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.09, cycles: 1.1, strands: 3, gap: 0.08, bend: 0.55, spread: 0.26, floor: 0.35 }, swatches: SW.prism, colorMode: 'strand', shape: 'needle', aspect: 0.16, size: 16, spacing: 14, turn: 'along', wobble: 0.12, band: 30, edge: 10, glow: 0.18, ...o }) },
  { name: 'halo-wave-tide', effect: 'halo-field', title: 'Tide lines', blurb: 'Five far-apart waves stacked down the page like contour lines on a chart. Barely there until the mouse comes near.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.06, cycles: 1.6, speed: 0.22, strands: 5, gap: 0.17, bend: 0.4, spread: 0.3, floor: 0.22, harmonic: 0.45 }, swatches: SW.ocean, colorMode: 'across', colorScale: 1.2, shape: 'dot', size: 4.5, aspect: 1, spacing: 15, band: 22, edge: 8, push: 6, ...o }) },
  { name: 'halo-wave-aurora', effect: 'halo-field', title: 'Aurora wave', blurb: 'A wide, soft band of glowing dashes, cyan to violet left to right, that drifts like the northern lights.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.13, cycles: 0.8, speed: 0.18, bend: 0.45, spread: 0.32, floor: 0.45, harmonic: 0.5, breathe: 0.4 }, swatches: SW.devtribe, colorMode: 'across', colorScale: 0.9, hueSpeed: 0.01, band: 120, edge: 30, glow: 0.4, size: 11, ...o }) },
  { name: 'halo-wave-swing', effect: 'halo-field', title: 'Pendulum wave', blurb: 'Full width: a diagonal wave that swings hard past the mouse and rocks back. Four colours.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.11, cycles: 1.0, bend: 0.9, spread: 0.3, floor: 0.25, tilt: -0.22 }, spring: 0.55, swatches: SW.prism, colorMode: 'seed', push: 22, ...o }) },
  { name: 'halo-wave-light', effect: 'halo-field', title: 'Paper wave', blurb: 'Made for white pages: small deep-coloured dashes, lots of air, one gentle wave.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, swatches: SW.prism, colorMode: 'seed', spacing: 22, size: 10, rest: 0.05, strength: 0.26, ...o }) },
  { name: 'halo-wave-sweep', effect: 'halo-field', title: 'Spectrum sweep', blurb: 'Six colours laid left to right across the wave, sliding slowly to the right as the crests travel.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.1, cycles: 1.4, speed: 0.4, bend: 0.6, floor: 0.32 }, swatches: SW.spectrum, colorMode: 'across', colorScale: 1.5, hueSpeed: 0.02, ...o }) },
  { name: 'halo-wave-braid', effect: 'halo-field', title: 'Braid', blurb: 'Two waves on the same line, out of step, so they cross and part again across the screen. Cyan and violet.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.09, cycles: 1.3, strands: 2, gap: 0, bend: 0.6, harmonic: 0.55, floor: 0.32 }, swatches: { dark: ['#22d3ee', '#a78bfa'], light: ['#0891b2', '#7c3aed'] }, colorMode: 'strand', turn: 'along', shape: 'needle', aspect: 0.18, size: 14, wobble: 0.1, band: 40, edge: 14, glow: 0.25, ...o }) },
  { name: 'halo-wave-pulse', effect: 'halo-field', title: 'Wave and pulse', blurb: 'A wave of five-colour dots, and every few seconds a ring of light rolls out from where it bends.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, swatches: SW.prism5, colorMode: 'seed', shape: 'dot', size: 5.5, aspect: 1, spacing: 17, push: 10, pulse: { everyS: 5, at: 'halo', force: 0.55 }, tapSpeed: 240, ...o }) },
  { name: 'halo-wave-ink', effect: 'halo-field', title: 'Ink wave', blurb: 'The wave in the page text colour only. For editorial pages where colour would shout.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, palette: HALO.mono, rest: 0.04, strength: 0.22, ...o }) },
  { name: 'halo-wave-ember', effect: 'halo-field', title: 'Ember current', blurb: 'Two warm currents of coral, amber, pink and violet, the marks lying along the flow like sparks on a river.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.1, cycles: 1.2, strands: 2, gap: 0.08, bend: 0.6, floor: 0.3 }, swatches: SW.sunset, colorMode: 'seed', turn: 'along', shape: 'shard', size: 9, aspect: 0.5, wobble: 0.3, ...o }) },
  { name: 'halo-wave-grid', effect: 'halo-field', title: 'Grid wave', blurb: 'A tidy grid of short dashes; the wave rolls through it and pushes them aside. Calm and techy.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, swatches: SW.prism, colorMode: 'across', colorScale: 1.0, layout: 'grid', spacing: 18, size: 9, wobble: 0.12, push: 12, ...o }) },
  // ---- Monochrome waves: one smooth fade across the screen, no confetti ----
  { name: 'halo-wave-frost', effect: 'halo-field', title: 'Frost wave', blurb: 'White on black that fades to blue across the screen. On a white page: black fading to blue.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, palette: HALO.frostBlue, colorMode: 'fade', colorScale: 1, hueSpeed: 0.008, ...o }) },
  { name: 'halo-wave-silver', effect: 'halo-field', title: 'Silver wave', blurb: 'White on black that fades into the dark at the far side. On white: black fading to silver.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, palette: HALO.silver, colorMode: 'fade', colorScale: 1, hueSpeed: 0.008, ...o }) },
  { name: 'halo-wave-chrome-silk', effect: 'halo-field', title: 'Chrome silk', blurb: 'Three thin ribbons in chrome tones, bright white to cool metal, lying along the current.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.09, cycles: 1.1, strands: 3, gap: 0.08, bend: 0.55, spread: 0.26, floor: 0.35 }, palette: HALO.chrome, colorMode: 'fade', colorScale: 1.4, hueSpeed: 0.01, shape: 'needle', aspect: 0.16, size: 16, spacing: 14, turn: 'along', wobble: 0.12, band: 30, edge: 10, glow: 0.12, twinkle: 0.2, strength: 0.3, ...o }) },
  { name: 'halo-wave-moon-tide', effect: 'halo-field', title: 'Moon tide', blurb: 'Five faint tide lines of white dots that cool to blue. Almost nothing until the mouse comes near.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.06, cycles: 1.6, speed: 0.22, strands: 5, gap: 0.17, bend: 0.4, spread: 0.3, floor: 0.22, harmonic: 0.45 }, palette: HALO.frostBlue, colorMode: 'fade', colorScale: 1.2, shape: 'dot', size: 4.5, aspect: 1, spacing: 15, band: 22, edge: 8, push: 6, ...o }) },
  { name: 'halo-wave-mist', effect: 'halo-field', title: 'Mist band', blurb: 'A wide, soft band of glowing dashes, white to smoke grey. Like breath on glass.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.13, cycles: 0.8, speed: 0.18, bend: 0.45, spread: 0.32, floor: 0.45, harmonic: 0.5, breathe: 0.4 }, palette: HALO.silver, colorMode: 'fade', colorScale: 0.9, band: 120, edge: 30, glow: 0.35, size: 11, ...o }) },
  { name: 'halo-wave-steel-swing', effect: 'halo-field', title: 'Steel pendulum', blurb: 'The diagonal pendulum wave in steel: white to slate to deep blue, swinging past the mouse.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.11, cycles: 1.0, bend: 0.9, spread: 0.3, floor: 0.25, tilt: -0.22 }, spring: 0.55, palette: HALO.steel, colorMode: 'fade', colorScale: 1, push: 22, ...o }) },
  { name: 'halo-wave-champagne-braid', effect: 'halo-field', title: 'Champagne braid', blurb: 'Two waves that cross and part, fading from white to champagne and bronze. On white: black to gold.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, wave: { amp: 0.09, cycles: 1.3, strands: 2, gap: 0, bend: 0.6, harmonic: 0.55, floor: 0.32 }, palette: HALO.champagne, colorMode: 'fade', colorScale: 1.2, hueSpeed: 0.01, turn: 'along', shape: 'needle', aspect: 0.18, size: 14, wobble: 0.1, band: 40, edge: 14, glow: 0.2, twinkle: 0.2, strength: 0.3, ...o }) },
  { name: 'halo-wave-graphite-grid', effect: 'halo-field', title: 'Graphite grid', blurb: 'A tidy grid of short dashes in silver tones that the wave rolls through. Quiet and exact.',
    mount: (h, o) => mountHaloField(h, { ...WAVE_BASE, palette: HALO.silver, colorMode: 'fade', colorScale: 1, layout: 'grid', spacing: 18, size: 9, wobble: 0.12, push: 12, ...o }) },
  // ---- glyph backgrounds: tiny characters, dots, strokes or shapes on a fine grid (2026-11-28) ----
  { name: 'wind-mixed', effect: 'glyph-wind', title: 'Glyph wind', blurb: 'A fine grid of tiny letters and digits, nearly all dark. Soft gusts of light travel across on a slight diagonal, bending and curling, with thin streaks; the brightest spots turn faintly blue. Like wind over water.',
    mount: (h, o) => mountGlyphWind(h, { charset: CHARSETS.mixed, ...o }) },
  { name: 'wind-figured', effect: 'glyph-wind', title: 'Glyph wind, figured', blurb: 'The same wind over ones and zeros with a few letters mixed in, a little sparser. For data, AI and developer pages.',
    mount: (h, o) => mountGlyphWind(h, { charset: CHARSETS.figured, fill: 0.4, ...o }) },
  { name: 'wind-azure', effect: 'glyph-wind', title: 'Glyph wind, azure', blurb: 'The wind over letters only, with the glow in a strong blue. For blue heroes and sign-in screens.',
    mount: (h, o) => mountGlyphWind(h, { charset: CHARSETS.letters, glow: { dark: '#5b82fa', light: '#3a63f0' }, ...o }) },
  { name: 'wind-chunky', effect: 'glyph-wind', title: 'Glyph wind, chunky', blurb: 'Cells and type about twice the size, a slower flicker: a terminal seen across a room.',
    mount: (h, o) => mountGlyphWind(h, { charset: CHARSETS.mixed, cellCss: 13, fontSizeCss: 18, flick: 0.5, ...o }) },
  { name: 'water-binary', effect: 'glyph-water', title: 'Glyph water', blurb: 'No wind. Ones and zeros that light only where rings pass: one from every click, and a slow drip somewhere random every few seconds.',
    mount: (h, o) => mountGlyphWater(h, { charset: CHARSETS.binary, ...o }) },
  { name: 'water-dots', effect: 'glyph-water', title: 'Water dots', blurb: 'The same rings lighting a grid of small dots instead of characters.',
    mount: (h, o) => mountGlyphWater(h, { mark: 'dot', cellCss: 9, rest: 0.14, ...o }) },
  { name: 'rain-hex', effect: 'glyph-rain', title: 'Hex rain', blurb: 'No gusts. Thin columns of hex digits drift slowly downward, lit in vertical streaks with a brighter head.',
    mount: (h, o) => mountGlyphRain(h, { charset: CHARSETS.hex, ...o }) },
  { name: 'rain-sparse', effect: 'glyph-rain', title: 'Sparse rain', blurb: 'A few falling columns, larger type, lots of dark between. The calmest rain.',
    mount: (h, o) => mountGlyphRain(h, { charset: CHARSETS.hex, cellCss: 11, fontSizeCss: 15, density: 0.1, rainLength: 220, ...o }) },
  { name: 'flow-strokes', effect: 'flow-field', title: 'Flow strokes', blurb: 'The wind field drawn as short strokes, each pointing along the local flow; strokes facing the light catch a little more of it, so they shimmer as the flow turns. No characters.',
    mount: (h, o) => mountFlowField(h, { mark: 'stroke', cellCss: 10, ...o }) },
  { name: 'flow-dots', effect: 'flow-field', title: 'Flow dots', blurb: 'The wind field lighting a grid of dots. The quietest of the family.',
    mount: (h, o) => mountFlowField(h, { mark: 'dot', cellCss: 9, strength: 0.18, ...o }) },
  { name: 'shapes-wind', effect: 'glyph-wind', title: 'Shapes in the wind', blurb: 'Each cell shows one of five tiny shapes (circle, rounded square, triangle, diamond, ring), stepping through them on the flicker and turned to face the flow.',
    mount: (h, o) => mountGlyphWind(h, { mark: 'shape', cellCss: 10, ...o }) },
  { name: 'shapes-water', effect: 'glyph-water', title: 'Shapes on water', blurb: 'The same five shapes, lit only by rings from clicks and slow drips.',
    mount: (h, o) => mountGlyphWater(h, { mark: 'shape', cellCss: 10, ...o }) },
  { name: 'flashlight-grid', effect: 'cursor-flashlight', title: 'Flashlight grid', blurb: 'A plain 2D-canvas look, no WebGL: a still grid of dim characters, and a soft round beam follows the mouse and brightens what is under it. A click sends one ring. Draws nothing while idle. The fallback when WebGL2 is refused.',
    mount: (h, o) => mountCursorFlashlight(h, { ...o }) },
  { name: 'flashlight-binary', effect: 'cursor-flashlight', title: 'Flashlight, binary', blurb: 'The flashlight over a denser grid of ones and zeros, with a wider beam.',
    mount: (h, o) => mountCursorFlashlight(h, { charset: CHARSETS.binary, cellCss: 7, fontSizeCss: 9, beam: 220, ...o }) },
];

export function presetByName(name: string): Preset | undefined {
  return PRESETS.find((p) => p.name === name);
}

/** Refusals that mean "this browser cannot draw WebGL here"; the 2D flashlight can still draw. */
const FALLBACK_ON: ReadonlySet<AmbientStatus> = new Set<AmbientRefusal>(['no-webgl2', 'software-renderer', 'shader-link-failed', 'shader-link-timeout', 'mount-error']);
/** Options that mean the same thing to every effect, so they carry over to the fallback. */
const CARRY = ['theme', 'seed', 'strength', 'zIndex', 'idleSleepS', 'heartEvery', 'color', 'glow'];

/** Wraps a WebGL preset: if it reports a refusal, the flashlight takes its place on the same host. */
class FallbackHandle implements AmbientHandle {
  private inner: AmbientHandle;
  private swapped = false;
  constructor(private host: HTMLElement, private p: Preset, private overrides: Record<string, unknown>, private fallback: Preset) {
    const user = overrides.onStatus as ((s: AmbientStatus) => void) | undefined;
    const onStatus = (s: AmbientStatus) => { user?.(s); if (FALLBACK_ON.has(s)) queueMicrotask(() => this.swap()); };
    this.inner = p.mount(host, { ...overrides, onStatus });
    if (FALLBACK_ON.has(this.inner.status)) this.swap();
  }
  private swap() {
    if (this.swapped || this.inner.status === 'destroyed') return;
    this.swapped = true;
    const carry: Record<string, unknown> = {};
    for (const k of CARRY) if (k in this.overrides) carry[k] = this.overrides[k];
    if (this.overrides.onStatus) carry.onStatus = this.overrides.onStatus;
    this.inner = this.fallback.mount(this.host, carry);
  }
  /** The preset actually drawing: the one asked for, or the fallback. */
  get preset(): string { return this.swapped ? this.fallback.name : this.p.name; }
  get status(): AmbientStatus { return this.inner.status; }
  destroy() { this.swapped = true; this.inner.destroy(); }
  wake() { this.inner.wake(); }
  redraw() { this.inner.redraw(); }
  advance(s: number) { this.inner.advance(s); }
  seek(s: number) { this.inner.seek(s); }
  tap(x: number, y: number, f?: number) { this.inner.tap(x, y, f); }
  setCalm(z: CalmZone | null) { this.inner.setCalm(z); }
  stats(): AmbientStats { return this.inner.stats(); }
}

/**
 * Mount by preset name. When a WebGL preset is refused (no WebGL2, a software renderer, a shader
 * that will not link), the 2D `flashlight-grid` takes its place, unless `fallback` is false; then
 * the handle reports why on `status` and draws nothing. Forced colours and more contrast still
 * draw nothing at all.
 */
export function mountAmbient(name: string, host: HTMLElement, overrides: Record<string, unknown> = {}, fallback = true): AmbientHandle {
  const p = presetByName(name);
  if (!p) throw new Error(`unknown ambient preset: ${name}`);
  if (!fallback || p.effect === 'cursor-flashlight') return p.mount(host, overrides);
  return new FallbackHandle(host, p, overrides, presetByName('flashlight-grid')!);
}
