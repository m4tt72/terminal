import { describe, it, expect } from 'vitest';
import { correctCommand } from '../../src/utils/correctCommand';

const known = ['help', 'theme', 'weather', 'echo', 'clear'];

describe('correctCommand', () => {
  it('fixes a typo and keeps the arguments', () => {
    expect(correctCommand('wether Brussels', known)).toBe('weather Brussels');
    expect(correctCommand('hlep', known)).toBe('help');
    expect(correctCommand('THEME ls', known)).toBe('theme ls');
  });

  it('returns null for known, empty or distant commands', () => {
    expect(correctCommand('help', known)).toBeNull();
    expect(correctCommand('', known)).toBeNull();
    expect(correctCommand('xyzzyplugh', known)).toBeNull();
  });
});
