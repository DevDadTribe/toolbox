// Ink colour and theme reading. Any CSS colour works: it goes through a 1x1 canvas.

export type RGB = [number, number, number];

let probe: CanvasRenderingContext2D | null = null;

export function parseCssColor(css: string): RGB {
  if (!probe) {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    probe = c.getContext('2d', { willReadFrequently: true });
  }
  if (!probe) return [0.5, 0.5, 0.5];
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

export type ThemeMode = 'auto' | 'dark' | 'light';

export function isDarkTheme(mode: ThemeMode): boolean {
  if (mode !== 'auto') return mode === 'dark';
  const root = document.documentElement;
  const attr = root.getAttribute('data-mode') || root.getAttribute('data-theme');
  if (attr === 'dark') return true;
  if (attr === 'light') return false;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  return !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Watch everything that can flip a theme; returns a stop function. */
export function watchTheme(onChange: () => void): () => void {
  const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-mode', 'data-theme', 'class', 'style'],
  });
  mql?.addEventListener('change', onChange);
  return () => {
    mo.disconnect();
    mql?.removeEventListener('change', onChange);
  };
}

export function readInk(host: Element, override?: string): RGB {
  if (override) return parseCssColor(override);
  const css = getComputedStyle(host).color || 'rgb(128,128,128)';
  return parseCssColor(css);
}

export function readFontFamily(host: Element): string {
  const ff = getComputedStyle(host).fontFamily;
  return ff && ff.trim() ? ff : 'ui-monospace, Menlo, Consolas, monospace';
}
