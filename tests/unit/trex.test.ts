import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { render, screen, fireEvent } from '@testing-library/svelte';
import { DINO_FRAMES, DUCK_HITS, PHONE_VIEW_WIDTH, STAND_HITS, startTrex } from '../../src/utils/trex';
import { commands } from '../../src/utils/commands';
import { history } from '../../src/stores/history';
import { playingTrex } from '../../src/stores/trex';
import App from '../../src/App.svelte';

let frame: FrameRequestCallback = () => {};
const fillText = vi.fn();
const game = () => document.querySelector('[aria-label="trex game"]');
const key = (type: 'keydown' | 'keyup', init: KeyboardEventInit) => window.dispatchEvent(new KeyboardEvent(type, init));
const tick = (ms = 16) => frame(performance.now() + ms);

describe('trex', () => {
  beforeEach(() => {
    vi.mocked(localStorage.getItem).mockReturnValue(null);
    vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => ((frame = callback), 1)));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({ fillText }, { get: (target: Record<string, unknown>, k: string) => target[k] ?? vi.fn(), set: () => true }) as any
    );
    fillText.mockClear();
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('plays inside the terminal and comes back on Escape with history intact', async () => {
    history.set([{ command: 'echo hi', outputs: ['hi'] }]);
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    // Games run in the full terminal.
    window.history.pushState(null, '', '/terminal');
    const push = vi.spyOn(window.history, 'pushState');
    render(App);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    input.value = 'trex';
    await fireEvent.input(input);
    await fireEvent.keyDown(input, { key: 'Enter' });
    await vi.waitFor(() => expect(game()).not.toBeNull());

    expect(get(playingTrex)).toBe(true);
    expect(push).toHaveBeenCalledWith({ trex: true }, '');
    expect(input.closest('.hidden')).not.toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    key('keydown', { key: 'Escape' });
    await vi.waitFor(() => expect(game()).toBeNull());

    expect(back).toHaveBeenCalledTimes(1);
    expect(input.closest('.hidden')).toBeNull();
    expect(get(history)).toEqual([
      { command: 'echo hi', outputs: ['hi'] },
      { command: 'trex', outputs: ['Starting trex... (Esc or ✕ exit to leave)', 'Game Over! Score: 0 | HI: 0'] },
    ]);
  });

  it('exits with the exit button, and on browser back without going back twice', async () => {
    history.set([]);
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    render(App);

    playingTrex.set(true);
    await vi.waitFor(() => expect(game()).not.toBeNull());
    (screen.getByRole('button', { name: 'Exit game' }) as HTMLButtonElement).click();
    await vi.waitFor(() => expect(game()).toBeNull());
    expect(back).toHaveBeenCalledTimes(1);

    playingTrex.set(true);
    await vi.waitFor(() => expect(game()).not.toBeNull());
    window.dispatchEvent(new PopStateEvent('popstate'));
    await vi.waitFor(() => expect(game()).toBeNull());
    expect(back).toHaveBeenCalledTimes(1);
    expect(get(history)).toEqual([
      { command: 'trex', outputs: ['Game Over! Score: 0 | HI: 0', 'Game Over! Score: 0 | HI: 0'] },
    ]);
  });

  it('shows the start screen, then runs and scores', () => {
    const canvas = document.createElement('canvas');
    const game = startTrex(canvas, '#fff', '#000', vi.fn());
    tick();
    expect(fillText).toHaveBeenCalledWith(expect.stringContaining('to start'), expect.anything(), expect.anything());

    key('keydown', { code: 'Space', key: ' ' });
    key('keyup', { code: 'Space', key: ' ' });
    for (let i = 0; i < 30; i++) tick(i * 16);

    expect(game.score().score).toBeGreaterThan(0);
    game.stop();
  });

  it('keeps every dino frame the same size, with hit areas inside the sprite', () => {
    const { duckA, duckB, ...standing } = DINO_FRAMES;
    const size = (frame: string[]) => [frame[0].length, frame.length, new Set(frame.map((row) => row.length)).size];

    Object.values(standing).forEach((frame) => expect(size(frame)).toEqual([19, 18, 1]));
    [duckA, duckB].forEach((frame) => expect(size(frame)).toEqual([28, 8, 1]));
    const inside = (hits: number[][], [w, h]: number[]) =>
      hits.every(([x, y, hw, hh]) => x >= 0 && y >= 0 && x + hw <= w && y + hh <= h);
    expect(inside(STAND_HITS, [19, 18])).toBe(true);
    expect(inside(DUCK_HITS, [28, 8])).toBe(true);
  });

  it('zooms in on phones: half the world width at the same on-screen width', () => {
    const sized = (width: number) => {
      const canvas = document.createElement('canvas');
      Object.defineProperty(canvas, 'clientWidth', { value: width });
      return canvas;
    };
    const desktop = sized(322);
    const phone = sized(322);
    startTrex(desktop, '#fff', '#000', vi.fn()).stop();
    startTrex(phone, '#fff', '#000', vi.fn(), phone, PHONE_VIEW_WIDTH).stop();

    expect([desktop.width, desktop.height]).toEqual([322, 86]);
    expect([phone.width, phone.height]).toEqual([322, 172]);
  });

  it('keeps the score pace and shows tap hints in the phone view', () => {
    // A frozen clock: on a slow machine real time passes between frames and changes the score.
    vi.spyOn(performance, 'now').mockReturnValue(1000);
    const run = (viewWidth?: number) => {
      const canvas = document.createElement('canvas');
      const game = startTrex(canvas, '#fff', '#000', vi.fn(), canvas, viewWidth);
      tick();
      key('keydown', { code: 'Space', key: ' ' });
      key('keyup', { code: 'Space', key: ' ' });
      for (let i = 0; i < 30; i++) tick(i * 16);
      const { score } = game.score();
      game.stop();
      return score;
    };

    const desktopScore = run();
    fillText.mockClear();
    expect(run(PHONE_VIEW_WIDTH)).toBe(desktopScore);
    expect(fillText).toHaveBeenCalledWith('Tap to start', expect.anything(), expect.anything());
  });

  it('ends the game on a collision and saves the high score', () => {
    const canvas = document.createElement('canvas');
    const game = startTrex(canvas, '#fff', '#000', vi.fn());
    key('keydown', { key: 'ArrowUp' });
    key('keyup', { key: 'ArrowUp' });
    key('keydown', { key: 'ArrowDown' });
    for (let i = 0; i < 2000 && !fillText.mock.calls.some(([t]) => t === 'G A M E   O V E R'); i++) tick(i * 16);

    expect(fillText).toHaveBeenCalledWith('G A M E   O V E R', expect.anything(), expect.anything());
    expect(localStorage.setItem).toHaveBeenCalledWith('trex-hi', String(game.score().hi));
    game.stop();
  });
});
