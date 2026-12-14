<script lang="ts">
  import { onMount, setContext } from 'svelte';
  import { get } from 'svelte/store';
  import Ps1 from './Ps1.svelte';
  import Input from './Input.svelte';
  import History from './History.svelte';
  import Trex from './Trex.svelte';
  import { history } from '../stores/history';
  import { playingTrex } from '../stores/trex';
  import { pendingCommand } from '../stores/site';
  import { theme } from '../stores/theme';
  import type { TerminalContext } from '../interfaces/terminal';

  export let embedded = false;
  export let allow: string[] | null = null;
  export let expand: (command?: string) => void = () => {};
  // Lines typed by the owner when an embedded terminal starts with an empty history.
  export let intro: { command: string; output?: string }[] = [];
  export let owner = 'guest';

  let scroller: HTMLDivElement;
  let input: Input;

  setContext<TerminalContext>('terminal', {
    embedded,
    allow,
    expand: (command) => expand(command),
    scrollToEnd: () => scroller && (scroller.scrollTop = scroller.scrollHeight),
  });

  export const run = (line: string) => input?.typeAndRun(line);

  onMount(async () => {
    const pending = get(pendingCommand);

    if (pending !== null) {
      pendingCommand.set(null);
      if (pending) await input.typeAndRun(pending);
    } else if (embedded && intro.length && get(history).length === 0) {
      for (const step of intro) {
        await input.typeAndRun(step.command, { user: owner, output: step.output });
        await new Promise((done) => setTimeout(done, 350));
      }
    }
  });

  // Buttons inside command output: data-run types a command, data-expand opens the full terminal.
  const onClick = (event: MouseEvent) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-run], [data-expand]');

    if (target?.dataset.run !== undefined) run(target.dataset.run);
    else if (target?.dataset.expand !== undefined) expand(target.dataset.expand);
    else if (embedded && !window.getSelection()?.toString()) input?.focus();
  };
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
<div
  class="term h-full overflow-auto"
  class:wrap-lines={embedded}
  class:p-4={!embedded}
  class:px-4={embedded}
  class:py-3={embedded}
  bind:this={scroller}
  on:click={onClick}
  style={`background-color: ${$theme.background}; color: ${$theme.foreground};`}
>
  {#if $playingTrex}
    <Trex />
  {/if}

  <!-- Hidden, not unmounted, so history, prompt and scroll come back exactly as they were. -->
  <div class:hidden={$playingTrex}>
    <History />

    <div class="flex flex-col md:flex-row">
      <Ps1 />

      <Input bind:this={input} />
    </div>
  </div>
</div>
