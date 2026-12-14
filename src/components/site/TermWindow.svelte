<script lang="ts">
  import Terminal from '../Terminal.svelte';
  import WindowButtons from '../WindowButtons.svelte';
  import { theme } from '../../stores/theme';
  import { history } from '../../stores/history';
  import { pendingCommand, termWindow, view } from '../../stores/site';
  import { navigate, transition } from '../../utils/navigation';
  import config from '../../../config.json';

  let terminal: Terminal;

  const host = import.meta.env.VITE_PROMPT_HOST || window.location.hostname;

  // Full screen: the window grows into the full terminal; a command that needed more room runs there.
  const expand = (command = '') => navigate('terminal', () => pendingCommand.set(command));
  const minimize = () => transition('minimize', () => termWindow.set('minimized'));
  // Closing ends the session, like closing a terminal app; the dock opens a fresh one.
  const close = () =>
    transition('close', () => {
      termWindow.set('closed');
      history.set([]);
    });
</script>

{#if $termWindow === 'open'}
  <div
    class="window"
    class:named={$view === 'home'}
    style={`--term-bg: ${$theme.background}; --term-fg: ${$theme.foreground}; --term-accent: ${$theme.yellow};`}
  >
    <div class="bar">
      <WindowButtons on:close={close} on:minimize={minimize} on:zoom={() => expand()} />
      <span class="title">guest@{host}</span>
    </div>

    <div class="body text-sm">
      {#if $view === 'home'}
        <Terminal
          bind:this={terminal}
          embedded
          allow={config.site.miniCommands}
          intro={config.site.intro}
          owner={config.site.owner}
          {expand}
        />
      {/if}
    </div>

    <div class="chips">
      {#each config.site.chips as chip}
        <button type="button" class="chip" title={chip.command} on:click={() => terminal?.run(chip.command)}>{chip.label}</button>
      {/each}
    </div>
  </div>
{/if}

<style>
  .window {
    background: var(--term-bg);
    color: var(--term-fg);
    border: 1px solid var(--term-edge);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: var(--term-shadow);
    display: flex;
    flex-direction: column;
  }

  /* Only one element may carry the name; while the full terminal is open it has it. */
  .named {
    view-transition-name: term-window;
  }

  .bar {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 14px 4px;
  }

  .title {
    font: 12px/1 'Cascadia Code', ui-monospace, monospace;
    opacity: 0.55;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  .body {
    height: 260px;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 6px 14px 14px;
  }

  .chip {
    font: 600 13px/1 var(--font-body);
    color: var(--term-fg);
    background: color-mix(in srgb, var(--term-fg) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--term-fg) 16%, transparent);
    border-radius: 999px;
    padding: 8px 14px;
    cursor: pointer;
  }

  .chip:hover {
    border-color: var(--term-accent);
    background: color-mix(in srgb, var(--term-accent) 16%, transparent);
  }

  .chip:focus-visible {
    outline: 2px solid var(--term-accent);
    outline-offset: 2px;
  }

  @media (max-width: 640px) {
    .body {
      height: 240px;
    }
  }
</style>
