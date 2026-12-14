import { get } from 'svelte/store';
import { tick } from 'svelte';
import { view, type View } from '../stores/site';

// Artifact previews can only change the URL hash, so that build routes on #terminal; the real site uses /terminal.
const HASH_ROUTES = import.meta.env.VITE_HASH_ROUTES === 'true';
const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

export const viewFromLocation = (): View =>
  HASH_ROUTES
    ? location.hash === '#terminal' ? 'terminal' : 'home'
    : /\/terminal\/?$/.test(location.pathname) ? 'terminal' : 'home';

const urlFor = (to: View) =>
  HASH_ROUTES
    ? to === 'terminal' ? '#terminal' : location.pathname + location.search
    : to === 'terminal' ? `${base}terminal` : base;

const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Runs a DOM change as a view transition (the browser morphs elements that share a view-transition-name).
// `kind` lets CSS pick the animation; browsers without the API, or with reduced motion, just switch.
export const transition = async (kind: string, update: () => void) => {
  const start = (document as Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> } })
    .startViewTransition?.bind(document);

  if (!start || reducedMotion()) {
    update();
    await tick();

    return;
  }

  document.documentElement.dataset.vt = kind;

  try {
    await start(async () => {
      update();
      await tick();
    }).finished;
  } finally {
    delete document.documentElement.dataset.vt;
  }
};

export const navigate = (to: View, update: () => void = () => {}) => {
  if (get(view) === to) {
    update();

    return Promise.resolve();
  }

  history.pushState(null, '', urlFor(to));

  return transition(to === 'terminal' ? 'expand' : 'collapse', () => {
    update();
    view.set(to);
  });
};

export const startRouter = () => {
  view.set(viewFromLocation());

  const sync = () => {
    const to = viewFromLocation();
    if (to !== get(view)) transition(to === 'terminal' ? 'expand' : 'collapse', () => view.set(to));
  };

  // popstate also fires for hash changes from back/forward and the address bar.
  window.addEventListener('popstate', sync);
};
