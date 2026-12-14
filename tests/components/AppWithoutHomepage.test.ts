import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import App from '../../src/App.svelte';
import { commands } from '../../src/utils/commands';

vi.mock('../../config.json', async (importOriginal) => {
  const original = (await importOriginal<{ default: Record<string, unknown> }>()).default;

  return { default: { ...original, homepage: false } };
});

describe('App with "homepage": false', () => {
  it('shows the plain full-screen terminal on the home address', () => {
    window.history.replaceState(null, '', '/');
    const { container } = render(App);

    expect(container.querySelector('.full')).not.toBeNull();
    expect(container.querySelector('.hero')).toBeNull();
    expect(container.querySelector('[aria-label="Window controls"]')).toBeNull();
    expect(container.querySelectorAll('#command-input')).toHaveLength(1);
  });

  it('home explains that the homepage is off', () => {
    expect(commands.home([])).toBe('The homepage is turned off (homepage in config.json).');
  });
});
