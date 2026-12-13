<script lang="ts">
  import { tick } from 'svelte';
  import { history } from '../stores/history';
  import { theme } from '../stores/theme';
  import { playingTrex } from '../stores/trex';
  import { DESKTOP_VIEW_WIDTH, PHONE_VIEW_WIDTH, VIEW_HEIGHT, startTrex } from '../utils/trex';

  // Touch layout for phones in either orientation (a landscape phone can be wider than 640px).
  const touch = !!window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 640;
  const viewWidth = touch ? PHONE_VIEW_WIDTH : DESKTOP_VIEW_WIDTH;
  // Phones: full width, but never taller than the space left under the exit button.
  const width = touch ? `min(100%, calc((100cqh - 48px) * ${viewWidth} / ${VIEW_HEIGHT}))` : 'min(100%, 1068px)';

  let finished = false;

  const addScore = (score: number, hi: number) =>
    history.update((entries) => {
      const last = entries[entries.length - 1];
      const output = `Game Over! Score: ${score} | HI: ${hi}`;

      return last?.command === 'trex'
        ? [...entries.slice(0, -1), { ...last, outputs: [...last.outputs, output] }]
        : [...entries, { command: 'trex', outputs: [output] }];
    });

  const finish = async (score: number, hi: number, fromBack = false) => {
    if (finished) return;

    finished = true;
    game.stop();
    window.removeEventListener('popstate', onBack);
    // Drop the entry pushed at start, unless the browser's back already did.
    if (!fromBack) window.history.back();
    addScore(score, hi);
    playingTrex.set(false);
    await tick();
    // On phones refocusing would pop the keyboard back up.
    if (window.innerWidth >= 640) document.getElementById('command-input')?.focus();
  };

  // stopPropagation: the terminal focuses its input on any window click, which would open the phone keyboard.
  const exit = () => {
    const { score, hi } = game.score();
    finish(score, hi);
  };

  const onBack = () => {
    const { score, hi } = game.score();
    finish(score, hi, true);
  };

  let game: ReturnType<typeof startTrex>;

  // An action rather than onMount, which the unit-test setup does not run.
  const play = (canvas: HTMLCanvasElement) => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.history.pushState({ trex: true }, '');
    window.addEventListener('popstate', onBack);
    game = startTrex(canvas, $theme.yellow, $theme.background, finish, canvas.parentElement!, viewWidth);

    return {
      destroy: () => {
        game.stop();
        window.removeEventListener('popstate', onBack);
      },
    };
  };
</script>

<div
  class={`relative h-full w-full flex flex-col items-center ${touch ? 'pt-[20vh] landscape:pt-0 landscape:justify-center' : 'justify-center'}`}
  style="container-type: size"
  role="application"
  aria-label="trex game"
>
  <button
    type="button"
    class="absolute top-0 right-0 min-w-[44px] min-h-[44px] px-3"
    style={`color: ${$theme.yellow}`}
    aria-label="Exit game"
    on:click|stopPropagation={exit}
  >✕ exit</button>

  <canvas
    use:play
    class="block"
    style={`width: ${width}; aspect-ratio: ${viewWidth} / ${VIEW_HEIGHT}; touch-action: none;`}
  ></canvas>
</div>
