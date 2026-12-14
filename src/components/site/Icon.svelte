<script lang="ts">
  import { iconUrl } from '../../site/content';

  // Single-colour icon from public/icons, drawn in the current text colour.
  export let name: string;
  export let url: string | null = null;
</script>

<span class="ic" style={`--ic: url('${url ?? iconUrl(name)}')`} aria-hidden="true"></span>

<style>
  .ic {
    display: inline-block;
    width: 1em;
    height: 1em;
    flex: none;
    background: currentColor;
    -webkit-mask: var(--ic) center / contain no-repeat;
    mask: var(--ic) center / contain no-repeat;
  }
</style>
