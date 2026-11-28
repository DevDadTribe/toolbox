// Mixes: one background built from stacked layers that all answer the same mouse.
//
//   ground -> photo -> video -> tint -> veil -> plate -> texture -> halo -> shade -> grain
//
// photo   a real still that drifts slowly (footage/<name>-still.jpg or any URL)
// video   our own footage loops (footage/*.mp4) or any muted loop, at partial strength
// veil    a second loop laid over the first (real snow or stars on black, blended 'screen')
// plate   a plate-effects tile plate (hex, octagon, cube, triangle, capsule and more)
// texture a glyph or flow preset (moving code)
// halo    a halo-field preset (the cursor halo family)
// shade   a fade (dark top and bottom), a bottom fade or a vignette
// grain   film grain (fractal noise, overlay blend)
//
// Every layer is optional. Clicks on empty ground reach the halo and the texture as ripples
// (every third: a heart). Reduced motion: the video shows its poster; engines draw one still frame.
import { mountAmbient } from './presets';
import { isInteractiveTarget, decorationForbidden, prefersStill } from './core/a11y';
import type { AmbientHandle } from './types';
import { mount as mountPlate, getPreset as getPlatePreset } from '../../plate-effects/src/index';
import type { PlateInstance, Preset as PlatePreset } from '../../plate-effects/src/index';
import { MIX_RECIPES, TALL_FOOTAGE, type MixRecipe } from './mix-recipes';

export type { MixRecipe } from './mix-recipes';
export { MIX_RECIPES, TALL_FOOTAGE } from './mix-recipes';

export interface MixOptions {
  /** Where footage files live (a URL prefix ending in '/'). Default 'footage/'. */
  footageBase?: string;
  zIndex?: number;
  /** Tall phone cuts: 'auto' (default) uses them while the host is taller than wide, and swaps on rotate. */
  tall?: 'auto' | 'always' | 'never';
}

export interface MixHandle {
  readonly recipe: MixRecipe;
  readonly layers: string[];
  destroy(): void;
}

const GRAIN = "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

export function mixByName(name: string): MixRecipe | undefined {
  return MIX_RECIPES.find((r) => r.name === name);
}

export function mountMix(host: HTMLElement, recipeOrName: MixRecipe | string, opts: MixOptions = {}): MixHandle {
  const recipe = typeof recipeOrName === 'string' ? mixByName(recipeOrName) : recipeOrName;
  if (!recipe) throw new Error(`unknown mix: ${recipeOrName}`);
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const forbid = decorationForbidden();
  const still = prefersStill();
  const root = document.createElement('div');
  root.className = 'ambient-mix';
  root.setAttribute('aria-hidden', 'true');
  Object.assign(root.style, { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none', zIndex: String(opts.zIndex ?? 0), contain: 'strict', background: recipe.ground } as CSSStyleDeclaration);
  host.insertBefore(root, host.firstChild);
  const layers: string[] = ['ground'];
  const engines: Array<AmbientHandle | PlateInstance> = [];
  const plates: PlateInstance[] = [];
  const taps: AmbientHandle[] = [];
  const layer = (name: string, style: Partial<CSSStyleDeclaration> = {}) => {
    const el = document.createElement('div');
    el.dataset.layer = name;
    Object.assign(el.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden' }, style);
    root.appendChild(el);
    layers.push(name);
    return el;
  };

  const isUrl = (x: string) => /^(https?:|\/|data:|blob:)/.test(x);
  const base = opts.footageBase ?? 'footage/';
  const tallMode = opts.tall ?? 'auto';
  const shapeIsTall = () => tallMode === 'always' || (tallMode === 'auto' && host.clientHeight > host.clientWidth * 1.15);
  let tall = shapeIsTall();
  const cut = (name: string) => (tall && TALL_FOOTAGE.has(name) ? `${name}-tall` : name);
  const videos: Array<{ video: HTMLVideoElement; name: string; posterOverride?: string }> = [];
  let photo: { img: HTMLImageElement; name: string } | null = null;
  const stillSrc = (name: string) => `${base}${name}-still${tall && TALL_FOOTAGE.has(name) ? '-tall' : ''}.jpg`;
  const addVideo = (el: HTMLElement, srcName: string, rate?: number, filter?: string, posterOverride?: string) => {
    const src = isUrl(srcName) ? srcName : `${base}${cut(srcName)}.mp4`;
    const poster = posterOverride ?? (isUrl(srcName) ? undefined : `${base}${cut(srcName)}.jpg`);
    const video = document.createElement('video');
    Object.assign(video, { muted: true, defaultMuted: true, loop: true, playsInline: true, autoplay: !still, preload: 'auto' });
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    if (poster) video.poster = poster;
    video.src = src;
    if (rate) video.playbackRate = rate;
    Object.assign(video.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', filter: filter ?? '' } as CSSStyleDeclaration);
    el.appendChild(video);
    if (!isUrl(srcName)) videos.push({ video, name: srcName, posterOverride });
    if (!still) video.play().catch(() => { /* autoplay refused: the poster stays */ });
  };
  // the host changed shape (a phone turned): swap to the other cut, keeping the place in the loop
  const swapCuts = () => {
    for (const { video, name, posterOverride } of videos) {
      const next = `${base}${cut(name)}.mp4`;
      if (video.getAttribute('src') === next) continue;
      const at = video.currentTime;
      if (!posterOverride) video.poster = `${base}${cut(name)}.jpg`;
      video.src = next;
      video.addEventListener('loadedmetadata', () => { try { video.currentTime = at % (video.duration || 1); } catch { /* keep 0 */ } }, { once: true });
      if (!still) video.play().catch(() => { /* the poster stays */ });
    }
    if (photo) photo.img.src = stillSrc(photo.name);
  };
  let ro: ResizeObserver | null = null;
  let roTimer = 0;
  if (tallMode === 'auto' && typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => {
      clearTimeout(roTimer);
      roTimer = window.setTimeout(() => { const t = shapeIsTall(); if (t !== tall) { tall = t; swapCuts(); } }, 300);
    });
    ro.observe(host);
  }

  if (!forbid) {
    const ph = recipe.photo;
    if (ph) {
      const el = layer('photo', { opacity: String(ph.opacity ?? 0.6), mixBlendMode: ph.blend ?? 'normal' });
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.src = isUrl(ph.src) ? ph.src : stillSrc(ph.src);
      if (!isUrl(ph.src)) photo = { img, name: ph.src };
      const drift = still ? 'none' : (ph.drift ?? 'in');
      const secs = ph.seconds ?? 40;
      Object.assign(img.style, { position: 'absolute', inset: '-6%', width: '112%', height: '112%', objectFit: 'cover', filter: ph.filter ?? '', willChange: drift === 'none' ? '' : 'transform' } as CSSStyleDeclaration);
      if (drift !== 'none' && typeof img.animate === 'function') {
        const frames: Keyframe[] = drift === 'pan'
          ? [{ transform: 'translate3d(-4%,0,0) scale(1.04)' }, { transform: 'translate3d(4%,0,0) scale(1.04)' }]
          : drift === 'out'
            ? [{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }]
            : [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }];
        img.animate(frames, { duration: secs * 1000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
      }
      el.appendChild(img);
    }
    const v = recipe.video;
    if (v) {
      const el = layer('video', { opacity: String(v.opacity ?? 0.35), mixBlendMode: v.blend ?? 'normal' });
      addVideo(el, v.src, v.rate, v.filter, v.poster);
      if (v.tint) layer('tint', { background: v.tint, opacity: String(v.tintAmount ?? 0.33), mixBlendMode: 'color' });
    }
    const vl = recipe.veil;
    if (vl) {
      const el = layer('veil', { opacity: String(vl.opacity ?? 0.7), mixBlendMode: vl.blend ?? 'screen' });
      addVideo(el, vl.src, vl.rate, vl.filter);
    }
    const p = recipe.plate;
    if (p) {
      const el = layer('plate', { opacity: String(p.opacity ?? 1), mixBlendMode: p.blend ?? 'normal' });
      const baseP = getPlatePreset(p.preset);
      if (baseP) {
        const ov = (p.overrides ?? {}) as Partial<PlatePreset> & { floor?: Partial<NonNullable<PlatePreset['floor']>> | null };
        const floor = ov.floor === null ? null : ov.floor ? { ...(baseP.floor ?? { color: '#888', alpha: 0.4, spacing: 9, height: 0.3 }), ...ov.floor } : baseP.floor;
        const preset: PlatePreset = { ...baseP, ...ov, floor, print: false } as PlatePreset;
        const pl = mountPlate(el, preset, { reducedMotion: still ? true : undefined });
        engines.push(pl); plates.push(pl);
      }
    }
    const t = recipe.texture;
    if (t) {
      const el = layer('texture', { opacity: String(t.opacity ?? 1), mixBlendMode: t.blend ?? 'normal', color: t.ink ?? '', fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' });
      const h = mountAmbient(t.preset, el, { theme: recipe.theme, calm: null, ...(t.overrides ?? {}) });
      engines.push(h); taps.push(h);
    }
    const h = recipe.halo;
    if (h) {
      const el = layer('halo', { opacity: String(h.opacity ?? 1), mixBlendMode: h.blend ?? 'normal', color: h.ink ?? '' });
      const hh = mountAmbient(h.preset, el, { theme: recipe.theme, calm: null, ...(h.overrides ?? {}) });
      engines.push(hh); taps.push(hh);
    }
  }
  if (recipe.shade && recipe.shade !== 'none') {
    const c = recipe.shadeColor ?? '5,8,15';
    const bg = recipe.shade === 'fade'
      ? `linear-gradient(to bottom, rgba(${c},0.6) 0%, rgba(${c},0) 30%, rgba(${c},0) 70%, rgba(${c},0.8) 100%)`
      : recipe.shade === 'bottom'
        ? `linear-gradient(to bottom, rgba(${c},0) 45%, rgba(${c},0.85) 100%)`
        : `radial-gradient(ellipse at 50% 45%, rgba(${c},0) 45%, rgba(${c},0.75) 100%)`;
    layer('shade', { background: bg });
  }
  if (recipe.grain) layer('grain', { backgroundImage: GRAIN, opacity: String(recipe.grain), mixBlendMode: 'overlay' });

  // clicks on empty ground become ripples in every layer that takes them; every third is a heart
  let clicks = 0;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || isInteractiveTarget(e.target, host)) return;
    const r = root.getBoundingClientRect();
    clicks++;
    const force = clicks % 3 === 0 ? -1.15 : 1;
    for (const h of taps) h.tap(e.clientX - r.left, e.clientY - r.top, force);
  };
  host.addEventListener('pointerdown', onDown);
  // the plate's own layer takes no pointer events, so hand it the host's pointer
  const onMove = (e: PointerEvent) => {
    if (!plates.length) return;
    const r = root.getBoundingClientRect();
    for (const pl of plates) pl.pointer(e.clientX - r.left, e.clientY - r.top);
  };
  const onLeave = () => { for (const pl of plates) pl.leave(); };
  host.addEventListener('pointermove', onMove, { passive: true });
  host.addEventListener('pointerleave', onLeave, { passive: true });

  return {
    recipe,
    layers,
    destroy() {
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      ro?.disconnect();
      clearTimeout(roTimer);
      for (const e of engines) e.destroy();
      root.remove();
    },
  };
}
