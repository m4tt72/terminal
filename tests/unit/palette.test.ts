import { describe, it, expect } from 'vitest';
import themes from '../../themes.json';
import { paletteFor } from '../../src/utils/palette';
import { contrast } from '../../src/utils/matrix';

describe('paletteFor', () => {
  it('keeps text and links readable on the page for every theme', () => {
    for (const t of themes) {
      const { vars } = paletteFor(t);
      expect(contrast(vars['--accent'], vars['--bg']), t.name).toBeGreaterThanOrEqual(Math.min(4.5, contrast(t.foreground, vars['--bg'])));
      expect(contrast(vars['--muted'], vars['--bg']), t.name).toBeGreaterThanOrEqual(Math.min(4.5, contrast(t.foreground, vars['--bg'])));
    }
  });

  it('sets the page a step off the terminal background and detects dark themes', () => {
    const dracula = themes.find((t) => t.name === 'Dracula')!;
    const p = paletteFor(dracula);
    expect(p.dark).toBe(true);
    expect(p.vars['--bg']).not.toBe(dracula.background.toLowerCase());
    expect(paletteFor(themes.find((t) => t.name === 'SignalLight')!).dark).toBe(false);
  });
});
