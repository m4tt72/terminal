import './app.css';
import App from './App.svelte';

const target = document.getElementById('app')!;
// The build pre-renders the page text into #app for search engines and no-JS visitors; the app replaces it.
target.replaceChildren();

const app = new App({ target });

export default app;
