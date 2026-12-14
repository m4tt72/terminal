import { get, writable } from 'svelte/store';
import config from '../../config.json';
import themes from '../../themes.json';
import type { Theme } from '../interfaces/theme';
import { load, save } from '../utils/storage';
import { theme } from './theme';
import { applyPalette, paletteFor, type Palette } from '../utils/palette';

export type View = 'home' | 'terminal';
export type WindowState = 'open' | 'minimized' | 'closed';

export const view = writable<View>('home');
// The homepage's terminal window, macOS style: open, minimized to the dock, or closed (session ended).
export const termWindow = writable<WindowState>('open');
// A command typed in the mini terminal that needs the full one; it runs once the full terminal opens.
export const pendingCommand = writable<string | null>(null);
// The homepage window a command is running in, or null in the full terminal; commands shrink their output to fit.
export const commandWindow = writable<HTMLElement | null>(null);

// Site light/dark: an explicit choice (ours, or the host page's data-theme) wins, otherwise the system setting.
const systemDark = () => !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
const initialDark = () => {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'dark' || attr === 'light') return attr === 'dark';
  const saved = load<string | null>('site-theme', null);

  return saved ? saved === 'dark' : systemDark();
};

export const dark = writable(initialDark());

// A terminal theme picked with `theme set` repaints the whole page; null is the formal light/dark design.
const savedTheme = themes.find((t) => t.name === load<Palette | null>('site-palette', null)?.name) ?? null;
export const pageTheme = writable<Theme | null>(savedTheme);

const terminalTheme = (isDark: boolean): Theme | undefined => {
  const name = isDark ? config.site.themes.dark : config.site.themes.light;

  return themes.find((t) => t.name === name);
};

// Puts the terminal on the theme that matches the site's light or dark mode.
// Without the homepage there is no site design to match, so the terminal keeps its own saved theme.
export const matchTerminalTheme = (isDark: boolean) => {
  if (config.homepage === false) return;
  const match = terminalTheme(isDark);
  if (match) theme.set(match);
};

dark.subscribe((isDark) => {
  if (get(pageTheme)) return;
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  matchTerminalTheme(isDark);
});

pageTheme.subscribe((t) => {
  const palette = t ? paletteFor(t) : null;
  // Saved with its colours so index.html can paint them before the app loads.
  save('site-palette', palette);
  applyPalette(palette);

  if (t && palette) {
    theme.set(t);
    dark.set(palette.dark);
  } else {
    document.documentElement.dataset.theme = get(dark) ? 'dark' : 'light';
    matchTerminalTheme(get(dark));
  }
});

// The sun/moon button always lands on the formal design.
export const chooseDark = (isDark: boolean) => {
  save('site-theme', isDark ? 'dark' : 'light');
  pageTheme.set(null);
  dark.set(isDark);
};
