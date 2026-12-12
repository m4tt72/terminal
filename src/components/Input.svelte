<script lang="ts">
  import { afterUpdate, onMount } from 'svelte';
  import { history } from '../stores/history';
  import { theme } from '../stores/theme';
  import { commands } from '../utils/commands';
  import { correctCommand } from '../utils/correctCommand';
  import { track } from '../utils/tracking';

  let command = '';
  let historyIndex = -1;

  let input: HTMLInputElement;

  onMount(() => {
    input.focus();

    if ($history.length === 0) {
      const command = commands['banner'] as () => string;

      if (command) {
        const output = command();

        $history = [...$history, { command: 'banner', outputs: [output] }];
      }
    }
  });

  afterUpdate(() => {
    input.scrollIntoView({ behavior: 'smooth', block: 'end' });
  });

  const fixPreviousCommand = (line: string) => {
    const previous = $history[$history.length - 1]?.command ?? '';
    const known = Object.keys(commands).filter((name) => name !== 'fuck');
    const fixed = correctCommand(previous, known);
    const output = fixed
      ? `${fixed} [enter]`
      : previous
        ? `No fucks given: nothing close to '${previous}'.`
        : 'No previous command to fix.';

    $history = [...$history, { command: line, outputs: [output] }];

    if (fixed) {
      setTimeout(() => runCommand(fixed), 400);
    }
  };

  const runCommand = async (line: string) => {
    const [commandName, ...args] = line.split(' ');

    if (commandName === 'fuck') {
      fixPreviousCommand(line);

      return;
    }

    if (import.meta.env.VITE_TRACKING_ENABLED === 'true') {
      track(commandName, ...args);
    }

    const commandFunction = commands[commandName];

    if (commandFunction) {
      const output = await commandFunction(args);

      if (commandName !== 'clear') {
        $history = [...$history, { command: line, outputs: [output] }];
      }
    } else {
      const output = `${commandName}: command not found`;

      $history = [...$history, { command: line, outputs: [output] }];
    }
  };

  const handleKeyDown = async (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      if (!command.split(' ')[0]) {
        return;
      }

      await runCommand(command);
      command = '';
    } else if (event.key === 'ArrowUp') {
      if (historyIndex < $history.length - 1) {
        historyIndex++;

        command = $history[$history.length - 1 - historyIndex].command;
      }

      event.preventDefault();
    } else if (event.key === 'ArrowDown') {
      if (historyIndex > -1) {
        historyIndex--;
        command =
          historyIndex >= 0
            ? $history[$history.length - 1 - historyIndex].command
            : '';
      }
      event.preventDefault();
    } else if (event.key === 'Tab') {
      event.preventDefault();

      const autoCompleteCommand = Object.keys(commands).find((cmd) =>
        cmd.startsWith(command),
      );

      if (autoCompleteCommand) {
        command = autoCompleteCommand;
      }
    } else if (event.ctrlKey && event.key === 'l') {
      event.preventDefault();

      $history = [];
    }
  };
</script>

<svelte:window
  on:click={() => {
    input.focus();
  }}
/>

<div class="flex w-full">
  <p class="visible md:hidden">❯</p>

  <input
    id="command-input"
    name="command-input"
    aria-label="Command input"
    class="w-full px-2 bg-transparent outline-none"
    type="text"
    style={`color: ${$theme.foreground}`}
    bind:value={command}
    on:keydown={handleKeyDown}
    bind:this={input}
  />
</div>
