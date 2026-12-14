<script lang="ts">
  import Site from './components/site/Site.svelte';
  import FullTerminal from './components/FullTerminal.svelte';
  import { view } from './stores/site';
  import { startRouter } from './utils/navigation';
  import config from '../config.json';

  // `"homepage": false` in config.json keeps the plain full-screen terminal on every address.
  const homepage = config.homepage !== false;

  if (homepage) startRouter();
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

{#if homepage}
  <!-- The homepage stays mounted under the full terminal, so its scroll position survives the round trip. -->
  <div inert={$view === 'terminal' || undefined} aria-hidden={$view === 'terminal' || undefined}>
    <Site />
  </div>

  {#if $view === 'terminal'}
    <FullTerminal />
  {/if}
{:else}
  <FullTerminal standalone />
{/if}
