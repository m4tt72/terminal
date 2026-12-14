<script lang="ts">
  import Ps1 from './components/Ps1.svelte';
  import Input from './components/Input.svelte';
  import History from './components/History.svelte';
  import Trex from './components/Trex.svelte';
  import { playingTrex } from './stores/trex';
  import { theme } from './stores/theme';
</script>

<svelte:head>
  {#if import.meta.env.VITE_TRACKING_ENABLED === 'true'}
    <script
      async
      defer
      data-website-id={import.meta.env.VITE_TRACKING_SITE_ID}
      src={import.meta.env.VITE_TRACKING_URL}
    ></script>
  {/if}
</svelte:head>

<main
  class="h-full border-2 rounded-md p-4 overflow-auto text-xs sm:text-sm md:text-base"
  style={`background-color: ${$theme.background}; color: ${$theme.foreground}; border-color: ${$theme.green};`}
>
  {#if $playingTrex}
    <Trex />
  {/if}

  <!-- Hidden, not unmounted, so history, prompt and scroll come back exactly as they were. -->
  <div class:hidden={$playingTrex}>
    <History />

    <div class="flex flex-col md:flex-row">
      <Ps1 />

      <Input />
    </div>
  </div>
</main>
