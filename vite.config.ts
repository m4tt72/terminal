import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const escape = (text = '') =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const plain = (text = '') => escape(text.replace(/\*\*/g, '').replace(/\[(.+?)\]\(.+?\)/g, '$1'));

// Static text of the homepage, from resume.json, so search engines and no-JS visitors get real content.
const prerender = (): string => {
  const r = JSON.parse(readFileSync('resume.json', 'utf8'));
  const b = r.basics;
  const list = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

  return `<main>
<h1>${escape(b.name)}</h1><p>${escape(b.label)}</p>
${b.summary.split('\n\n').map((p: string) => `<p>${escape(p)}</p>`).join('')}
<p><a href="mailto:${escape(b.email)}">${escape(b.email)}</a></p>
${list(b.profiles.map((p: { network: string; url: string }) => `<a href="${escape(p.url)}">${escape(p.network)}</a>`))}
<h2>Experience</h2>
${r.work.map((w: { position: string; name: string; startDate: string; endDate?: string; highlights: string[] }) =>
  `<h3>${escape(w.position)}, ${escape(w.name)} (${w.startDate} to ${w.endDate ?? 'present'})</h3>${list(w.highlights.map(plain))}`).join('')}
<h2>Skills</h2>
${list(r.skills.map((s: { name: string; keywords: string[] }) => `${escape(s.name)}: ${s.keywords.map(escape).join(', ')}`))}
<h2>Projects</h2>
${list(r.projects.map((p: { name: string; description: string }) => `${escape(p.name)}: ${plain(p.description)}`))}
<h2>Education and awards</h2>
${list([
  ...r.education.map((e: { studyType: string; area: string; institution: string }) => `${escape(e.studyType)} ${escape(e.area)}, ${escape(e.institution)}`),
  ...r.awards.map((a: { title: string; awarder: string }) => `${escape(a.title)}, ${escape(a.awarder)}`),
])}
</main>`;
};

const site = (): Plugin => ({
  name: 'site',
  enforce: 'post',
  transformIndexHtml: (html) => {
    const { name, label } = JSON.parse(readFileSync('resume.json', 'utf8')).basics;

    return html.replace('<!--prerender-->', prerender()).replaceAll('%NAME%', escape(name)).replaceAll('%LABEL%', escape(label));
  },
  generateBundle(_, bundle) {
    // resume.json is the single source of the resume; publish it for the terminal and anyone reading it.
    this.emitFile({ type: 'asset', fileName: 'resume.json', source: readFileSync('resume.json', 'utf8') });

    // GitHub Pages has no rewrites: /terminal needs its own copy of the page, and 404.html catches the rest.
    const page = bundle['index.html'];
    if (page?.type === 'asset') {
      this.emitFile({ type: 'asset', fileName: 'terminal/index.html', source: page.source });
      this.emitFile({ type: 'asset', fileName: '404.html', source: page.source });
    }
  },
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [svelte(), site()],
  server: {
    port: 3000,
  },
});
