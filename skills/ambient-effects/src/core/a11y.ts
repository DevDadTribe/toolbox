// Accessibility and power gates every ambient effect must respect.

export type AmbientRefusal =
  | 'forced-colors'
  | 'prefers-contrast'
  | 'no-webgl2'
  | 'software-renderer'
  | 'shader-link-failed'
  | 'shader-link-timeout'
  | 'grid-too-small'
  | 'mount-error';

/** True when the page must not draw decoration at all (high-contrast users). */
export function decorationForbidden(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return (
    window.matchMedia('(forced-colors: active)').matches ||
    window.matchMedia('(prefers-contrast: more)').matches
  );
}

/** True when the user asked for less motion: draw exactly one still frame. */
export function prefersStill(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Interactive elements never ripple: a click on them is a click, not a blow. */
const INTERACTIVE =
  'a,button,input,textarea,select,label,summary,[contenteditable],[draggable="true"],[tabindex],' +
  '[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="switch"],[role="tab"],' +
  '[role="menuitem"],[role="option"],[role="slider"],[role="textbox"],[role="combobox"]';

export function isInteractiveTarget(target: EventTarget | null, within: Element): boolean {
  if (!(target instanceof Element)) return false;
  const hit = target.closest(INTERACTIVE);
  return !!hit && within.contains(hit);
}
