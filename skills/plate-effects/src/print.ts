// Prints a real heading onto the plate. The DOM heading stays where it is (search engines and
// screen readers keep it); we read where each word sits, paint the words into a canvas the
// renderer maps onto the tiles, then make the DOM text transparent. Everything is undone on
// release(). Written by DevTribe Labs. AGPL-3.0-or-later.
import { gradientLine, parseLinearGradient } from './math';

interface Look {
  font: string;
  letterSpacing: string;
  transform: string;
  color: string;           // used when there is no clipped gradient
  gradient: { angle: number; stops: { color: string; at: number }[]; owner: Element } | null;
}

interface Saved { el: HTMLElement; color: string; fill: string; shadow: string; bg: string | null }

export interface Printer {
  /** Paints the words into ctx (already scaled to CSS pixels), relative to the host's box. Returns the ink box. */
  paint(ctx: CanvasRenderingContext2D, hostRect: DOMRect): [number, number, number, number] | null;
  hide(): void;
  release(): void;
}

function lookOf(el: Element): Look {
  const cs = getComputedStyle(el);
  const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  let gradient: Look['gradient'] = null;
  // a background-clip:text gradient can sit on this element or be inherited visually from an
  // ancestor inside the heading; walk up to the nearest one that clips text
  let n: Element | null = el;
  while (n) {
    const ns = getComputedStyle(n);
    const clip = ns.backgroundClip || (ns as unknown as { webkitBackgroundClip?: string }).webkitBackgroundClip || '';
    if (clip.includes('text') && ns.backgroundImage.includes('linear-gradient')) {
      const spec = parseLinearGradient(ns.backgroundImage);
      if (spec) gradient = { ...spec, owner: n };
      break;
    }
    if (n.hasAttribute('data-plate-print-root')) break;
    n = n.parentElement;
  }
  const fill = (cs as unknown as { webkitTextFillColor?: string }).webkitTextFillColor || '';
  const color = fill && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(fill) ? fill : cs.color;
  return { font, letterSpacing: cs.letterSpacing, transform: cs.textTransform, color, gradient };
}

function transformText(s: string, t: string): string {
  if (t === 'uppercase') return s.toUpperCase();
  if (t === 'lowercase') return s.toLowerCase();
  if (t === 'capitalize') return s.replace(/(^|\s)(\S)/g, (_m, a, b) => a + b.toUpperCase());
  return s;
}

export function createPrinter(root: HTMLElement): Printer {
  root.setAttribute('data-plate-print-root', '');
  // read every look BEFORE anything turns transparent, so a re-measure after a resize still knows the colours
  const looks = new Map<Element, Look>();
  const els: HTMLElement[] = [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))];
  for (const el of els) looks.set(el, lookOf(el));
  const saved: Saved[] = [];
  let hidden = false;

  function paint(ctx: CanvasRenderingContext2D, hostRect: DOMRect): [number, number, number, number] | null {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const gradCache = new Map<Element, CanvasGradient>();
    const fragCache = new Map<CanvasGradient, DOMRect[]>();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent) continue;
      const look = looks.get(parent) ?? lookOf(parent);
      const text = node.textContent ?? '';
      ctx.font = look.font;
      const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string; fontKerning?: string };
      if ('letterSpacing' in c) c.letterSpacing = look.letterSpacing === 'normal' ? '0px' : look.letterSpacing;
      if ('fontKerning' in c) c.fontKerning = 'normal';
      let fill: string | CanvasGradient = look.color;
      if (look.gradient) {
        const owner = look.gradient.owner;
        let g = gradCache.get(owner);
        if (!g) {
          // an inline box that wraps lays its background out as if its line pieces sat side by side
          const frags = Array.from(owner.getClientRects());
          const total = frags.reduce((s, r) => s + r.width, 0);
          const h = Math.max(1, ...frags.map((r) => r.height));
          const [gx0, gy0, gx1, gy1] = gradientLine(look.gradient.angle, 0, 0, total, h);
          // build in "slice space" and keep one gradient per owner; each word maps itself in below
          g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
          for (const st of look.gradient.stops) {
            try { g.addColorStop(Math.min(1, Math.max(0, st.at)), st.color); } catch { /* unreadable colour */ }
          }
          gradCache.set(owner, g);
          fragCache.set(g, frags);
        }
        fill = g;
      }
      const re = /\S+/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const rects = range.getClientRects();
        if (!rects.length) continue;
        const r = rects[0];
        const word = transformText(m[0], look.transform);
        const metrics = ctx.measureText(word);
        const asc = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
        const desc = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
        const x = r.left - hostRect.left;
        const top = r.top - hostRect.top;
        const y = top + (r.height - (asc + desc)) / 2 + asc;
        if (typeof fill !== 'string') {
          // map the slice-space gradient onto this word's line piece
          const frags = fragCache.get(fill) ?? [];
          let k = frags.findIndex((f) => r.top >= f.top - 1 && r.bottom <= f.bottom + 1 && r.left >= f.left - 1 && r.right <= f.right + 1);
          if (k < 0) k = 0;
          let offset = 0;
          for (let i = 0; i < k; i++) offset += frags[i].width;
          const frag = frags[k];
          const ox = frag ? frag.left - hostRect.left - offset : x;
          const oy = frag ? frag.top - hostRect.top : top;
          ctx.save();
          ctx.translate(ox, oy);
          ctx.fillStyle = fill;
          ctx.fillText(word, x - ox, y - oy);
          ctx.restore();
        } else {
          ctx.fillStyle = fill;
          ctx.fillText(word, x, y);
        }
        x0 = Math.min(x0, x); y0 = Math.min(y0, top);
        x1 = Math.max(x1, x + Math.max(r.width, metrics.width)); y1 = Math.max(y1, top + r.height);
      }
    }
    range.detach?.();
    return isFinite(x0) ? [x0, y0, x1, y1] : null;
  }

  function hide() {
    if (hidden) return;
    hidden = true;
    for (const el of els) {
      // a background-clip:text gradient keeps painting through transparent text: hide it too
      const cs = getComputedStyle(el);
      const clip = cs.backgroundClip || (cs as unknown as { webkitBackgroundClip?: string }).webkitBackgroundClip || '';
      const clipsText = clip.includes('text') && cs.backgroundImage !== 'none';
      saved.push({ el, color: el.style.color, fill: el.style.getPropertyValue('-webkit-text-fill-color'), shadow: el.style.textShadow, bg: clipsText ? el.style.backgroundImage : null });
      if (clipsText) el.style.backgroundImage = 'none';
      el.style.color = 'transparent';
      el.style.setProperty('-webkit-text-fill-color', 'transparent');
      el.style.textShadow = 'none';
    }
  }

  function release() {
    for (const s of saved) {
      s.el.style.color = s.color;
      if (s.fill) s.el.style.setProperty('-webkit-text-fill-color', s.fill);
      else s.el.style.removeProperty('-webkit-text-fill-color');
      s.el.style.textShadow = s.shadow;
      if (s.bg !== null) s.el.style.backgroundImage = s.bg;
    }
    saved.length = 0;
    hidden = false;
    root.removeAttribute('data-plate-print-root');
  }

  return { paint, hide, release };
}
