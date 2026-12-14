<script lang="ts">
  import { theme } from '../stores/theme';
  import { promptUser } from '../stores/history';

  // History lines pass who typed them; the live prompt follows whoever is typing now.
  export let user: string | undefined = undefined;

  // Previews served from another host can set the name the prompt shows.
  let hostname = import.meta.env.VITE_PROMPT_HOST || window.location.hostname;
</script>

<h1 class="font-bold flex shrink-0 whitespace-nowrap">
  <span style={`color: ${$theme.yellow};`}>{user ?? $promptUser}</span>
  <span style={`color: ${$theme.white}`}>@</span>
  <span style={`color: ${$theme.green}`}>{hostname}</span>
  <span style={`color: ${$theme.red}`}>:~$</span>
</h1>
