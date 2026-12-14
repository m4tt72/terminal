import { writable } from 'svelte/store';

// While true the terminal shows the trex game inside its border instead of history and prompt.
export const playingTrex = writable(false);
