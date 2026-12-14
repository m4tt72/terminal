<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  // Which way the green button goes: into full screen, or back to the window.
  export let zoomLabel = 'Open full screen';
  // macOS greys out minimize while a window is full screen.
  export let canMinimize = true;

  const dispatch = createEventDispatcher<{ close: void; minimize: void; zoom: void }>();
</script>

<div class="lights" role="group" aria-label="Window controls">
  <button type="button" class="light close" aria-label="Close terminal" title="Close" on:click|stopPropagation={() => dispatch('close')}>
    <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.6 2.6l4.8 4.8M7.4 2.6l-4.8 4.8" /></svg>
  </button>
  <button type="button" class="light minimize" aria-label="Minimize terminal" title="Minimize" disabled={!canMinimize} on:click|stopPropagation={() => dispatch('minimize')}>
    <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.2 5h5.6" /></svg>
  </button>
  <button type="button" class="light zoom" aria-label={zoomLabel} title={zoomLabel} on:click|stopPropagation={() => dispatch('zoom')}>
    <svg viewBox="0 0 10 10" aria-hidden="true"><path class="fill" d="M2.6 2.6h4.2L2.6 6.8zM7.4 7.4H3.2l4.2-4.2z" /></svg>
  </button>
</div>

<style>
  .lights {
    display: flex;
    gap: 8px;
  }

  /* The visible dot is 12px; the button pads it out so it is still easy to hit. */
  .light {
    position: relative;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 0;
    padding: 0;
    cursor: pointer;
    display: grid;
    place-items: center;
  }

  .light::before {
    content: '';
    position: absolute;
    inset: -8px -4px;
  }

  /* macOS colours: each light has a darker rim and a glyph in its own deep shade. */
  .close { background: #ff5f57; box-shadow: inset 0 0 0 0.5px #e2463f; color: #4d0000; }
  .minimize { background: #febc2e; box-shadow: inset 0 0 0 0.5px #e1a116; color: #995700; }
  .zoom { background: #28c840; box-shadow: inset 0 0 0 0.5px #14ae2b; color: #006500; }

  svg {
    width: 8px;
    height: 8px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.2;
    stroke-linecap: round;
    opacity: 0;
  }

  .light:disabled {
    background: #c4c4c4;
    box-shadow: inset 0 0 0 0.5px rgba(0, 0, 0, 0.15);
    cursor: default;
  }

  .lights:hover .light:disabled svg {
    opacity: 0;
  }

  svg .fill {
    fill: currentColor;
    stroke: none;
  }

  .lights:hover svg,
  .light:focus-visible svg {
    opacity: 1;
  }

  .light:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
</style>
