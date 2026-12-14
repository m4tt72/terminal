import type { Theme } from '../interfaces/theme';
import { contrast, luminance, rgb } from './matrix';

export interface Palette {
  name: string;
  dark: boolean;
  vars: Record<string, string>;
}

// Moves `from` toward `to` by `amount` (0..1).
const mix = (from: string, to: string, amount: number) =>
  '#' + rgb(from).map((c, i) => Math.round(c + (rgb(to)[i] - c) * amount).toString(16).padStart(2, '0')).join('');

const saturation = (hex: string) => {
  const c = rgb(hex);

  return Math.max(...c) - Math.min(...c);
};

// Nudges a colour toward `ink` until it reads on `bg`, so it keeps its hue instead of falling back to grey.
const readable = (color: string, bg: string, ink: string, min: number) => {
  for (let k = 0; k <= 1; k += 0.05) {
    const c = mix(color, ink, k);
    if (contrast(c, bg) >= min) return c;
  }

  return ink;
};

// Page colours from a terminal theme. The page sits a step off the theme background, so the terminal,
// on the pure background with an accent edge, still reads as its own window.
export const paletteFor = (t: Theme): Palette => {
  const dark = luminance(t.background) < luminance(t.foreground);
  const bg = mix(t.background, t.foreground, 0.06);
  // Many themes use a soft grey foreground; headings take the strongest text colour the theme has.
  const ink = [t.foreground, ...(dark ? [t.brightWhite, t.white] : [t.black, t.brightBlack])]
    .sort((a, b) => contrast(b, bg) - contrast(a, bg))[0];
  const hue = [t.cyan, t.blue, t.purple, t.green].sort((a, b) => saturation(b) - saturation(a))[0];
  const accent = readable(hue, bg, ink, 4.5);
  const muted = readable(t.foreground, bg, ink, 4.5);

  return {
    name: t.name,
    dark,
    vars: {
      '--bg': bg,
      '--surface': mix(t.background, t.foreground, 0.11),
      '--ink': ink,
      '--muted': muted,
      '--line': mix(t.background, t.foreground, 0.18),
      '--accent': accent,
      '--gold': readable(t.yellow, bg, ink, 3),
      '--term-edge': accent,
      '--term-shadow': `0 30px 60px -20px rgba(0, 0, 0, ${dark ? 0.7 : 0.35})`,
      'color-scheme': dark ? 'dark' : 'light'
    }
  };
};

export const applyPalette = (palette: Palette | null) => {
  const root = document.documentElement;

  const names = Array.from({ length: root.style.length }, (_, i) => root.style.item(i));
  for (const name of names) if (name.startsWith('--') || name === 'color-scheme') root.style.removeProperty(name);
  if (!palette) return;

  for (const [name, value] of Object.entries(palette.vars)) root.style.setProperty(name, value);
  root.dataset.theme = palette.dark ? 'dark' : 'light';
};
