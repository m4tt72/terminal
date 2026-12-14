<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import Terminal from './Terminal.svelte';
  import WindowButtons from './WindowButtons.svelte';
  import { theme } from '../stores/theme';
  import { history } from '../stores/history';
  import { termWindow, type WindowState } from '../stores/site';
  import { navigate } from '../utils/navigation';
  import { matrixOpen } from '../utils/matrix';
  import { playingTrex } from '../stores/trex';
  import config from '../../config.json';

  // Without the homepage there is nowhere to go back to: no window buttons, and Esc is left alone.
  export let standalone = false;

  let root: HTMLDivElement;

  // iOS keeps 100dvh behind the on-screen keyboard; size to the visible area so the border stays in view.
  const fitToVisibleViewport = () => {
    const vv = window.visualViewport;
    if (!vv || !root) return;
    root.style.height = `${vv.height}px`;
    window.scrollTo(0, 0);
  };

  onMount(() => {
    document.documentElement.style.overflow = 'hidden';
    window.visualViewport?.addEventListener('resize', fitToVisibleViewport);
    fitToVisibleViewport();
  });

  onDestroy(() => {
    document.documentElement.style.overflow = '';
    window.visualViewport?.removeEventListener('resize', fitToVisibleViewport);
  });

  // The window buttons work here too: each one goes home and leaves the window in that state.
  const leave = (state: WindowState) =>
    navigate('home', () => {
      if (state === 'closed') history.set([]);
      termWindow.set(state);
    });

  // Esc shrinks back to the homepage window, unless it is meant for a running game or the rain.
  const onKey = (event: KeyboardEvent) => {
    if (standalone || event.key !== 'Escape' || $playingTrex || matrixOpen) return;
    event.preventDefault();
    leave('open');
  };
</script>

<svelte:window on:keydown={onKey} />

<div
  class="full fixed inset-0 z-50 h-dvh p-4"
  style={`background-color: ${$theme.background};`}
  bind:this={root}
>
  <div
    class="window h-full flex flex-col rounded-md overflow-hidden text-xs sm:text-sm md:text-base"
    class:border-2={config.border}
    style={`border-color: ${$theme.green}; background-color: ${$theme.background};`}
  >
    {#if !standalone}
      <div class="flex items-center px-3 pt-3">
        <WindowButtons
          zoomLabel="Exit full screen"
          canMinimize={false}
          on:close={() => leave('closed')}
          on:minimize={() => leave('minimized')}
          on:zoom={() => leave('open')}
        />
      </div>
    {/if}

    <div class="flex-1 min-h-0">
      <Terminal />
    </div>
  </div>
</div>

<style>
  .window {
    view-transition-name: term-window;
  }
</style>
