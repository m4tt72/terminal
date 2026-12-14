<script lang="ts">
  import Icon from './Icon.svelte';
  import TermWindow from './TermWindow.svelte';
  import { chooseDark, dark, pendingCommand, termWindow, view } from '../../stores/site';
  import { navigate, transition } from '../../utils/navigation';
  import config from '../../../config.json';
  import { awardIcon, image, md, photo, plain, profile, range, resume, tech } from '../../site/content';

  // Every section is optional in JSON Resume; a missing one simply renders empty.
  const { basics, work = [], skills = [], projects = [], awards = [], education = [] } = resume;
  const socials = config.site.socials.map(profile).filter((p) => !!p);
  const year = new Date().getFullYear();
  const resumePage = `${import.meta.env.BASE_URL}${config.resumePageUrl}`;

  const toggleTheme = (event: MouseEvent) => {
    const button = event.currentTarget as HTMLElement;
    const { left, top, width, height } = button.getBoundingClientRect();
    document.documentElement.style.setProperty('--vt-x', `${left + width / 2}px`);
    document.documentElement.style.setProperty('--vt-y', `${top + height / 2}px`);
    transition('theme', () => chooseDark(!$dark));
  };

  const SECTIONS = [
    ['work', 'Experience'],
    ['skills', 'Skills'],
    ['projects', 'Projects'],
    ['recognition', 'Education'],
    ['contact', 'Contact']
  ];

  // Glide to the section; replaceState keeps the link shareable without adding a history entry for the router.
  const glideTo = (event: MouseEvent) => {
    const link = event.currentTarget as HTMLAnchorElement;
    const target = document.querySelector(link.hash);
    if (!target) return;
    event.preventDefault();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    history.replaceState(history.state, '', link.hash);
  };

  const openFull = () => navigate('terminal', () => pendingCommand.set(''));
  // From the dock: a minimized window comes back as it was; a closed one starts a new session.
  // Then glide to the window, unless it is already fully on screen.
  const reopen = async () => {
    await transition($termWindow === 'minimized' ? 'restore' : 'reopen', () => termWindow.set('open'));
    const win = document.querySelector('.term-slot .window');
    const box = win?.getBoundingClientRect();
    if (!win || !box || (box.top >= 0 && box.bottom <= innerHeight)) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    win.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  };
</script>

<div class="page">
  <header class="bar">
    <a class="mark" href={import.meta.env.BASE_URL}>{config.site.owner}</a>
    <nav aria-label="Sections">
      {#each SECTIONS as [id, label]}
        <a href={`#${id}`} on:click={glideTo}>{label}</a>
      {/each}
    </nav>
    <button type="button" class="toggle" on:click={toggleTheme} aria-label={$dark ? 'Switch to light mode' : 'Switch to dark mode'}>
      <Icon name={$dark ? 'sun' : 'moon'} />
    </button>
  </header>

  <main>
    <section class="hero">
      <div class="intro">
        <h1>{basics.name}</h1>
        <p class="lead">{config.site.lead}</p>
        <div class="cta">
          <a class="btn primary" href={`mailto:${basics.email}`}><Icon name="mail" />Email me</a>
          <a class="btn" href={resumePage} target="_blank" rel="noopener"><Icon name="file-down" />Resume</a>
          <div class="socials">
            {#each socials as p}
              <a href={p.url} target="_blank" rel="noopener" aria-label={p.network} title={p.network}>
                <Icon name={`brand-${p.network.toLowerCase()}`} />
              </a>
            {/each}
          </div>
        </div>
      </div>

      <div class="stage">
        {#if photo}<img class="photo" src={photo} alt={`Portrait of ${basics.name}`} width="640" height="640" />{/if}
        <div class="term-slot">
          <TermWindow />
        </div>
      </div>
    </section>

    <ul class="highlights" aria-label="Highlights">
      {#each config.site.highlights as h}
        <li>
          <span class="hl-icon"><Icon name={h.icon} /></span>
          <span><b>{h.title}</b><span>{h.text}</span></span>
        </li>
      {/each}
    </ul>

    <section id="work">
      <h2>Where I've worked</h2>
      <ol class="jobs">
        {#each work as w}
          {@const logoUrl = image(w.image)}
          <li class="job">
            {#if logoUrl}
              <img class="logo" src={logoUrl} alt={`${w.name} logo`} width="64" height="64" />
            {:else}
              <span class="logo" aria-hidden="true"></span>
            {/if}
            <div class="job-body">
              <h3>{w.position} <span class="at">at <a href={w.url} target="_blank" rel="noopener">{w.name}</a></span></h3>
              <p class="when">{range(w)}</p>
              {#if w.description}<p class="org">{@html md(w.description)}</p>{/if}
              {#if w.summary}<p class="tldr">{w.summary}</p>{/if}
              <ul class="tags" aria-label="Technologies">
                {#each w.keywords ?? [] as k}
                  {@const t = tech(k)}
                  <li title={k}>
                    {#if t?.tint}
                      <span class="tag-icon tint"><Icon name="" url={t.url} /></span><span class="sr-only">{k}</span>
                    {:else if t}
                      <img src={t.url} alt={k} class:invert-dark={t.invertInDark} width="26" height="26" />
                    {:else}
                      <span class="tag-text">{k}</span>
                    {/if}
                  </li>
                {/each}
              </ul>
              <details>
                <summary>What I did <Icon name="chevron-down" /></summary>
                <ul class="did">
                  {#each w.highlights ?? [] as h}
                    <li>{@html md(h)}</li>
                  {/each}
                </ul>
              </details>
            </div>
          </li>
        {/each}
      </ol>
    </section>

    <section id="skills">
      <h2>What I work with</h2>
      <div class="skill-groups">
        {#each skills as group}
          <div class="skill-group">
            <h3>{group.name}</h3>
            <ul>
              {#each group.keywords ?? [] as k}
                {@const t = tech(k)}
                <li>
                  {#if t?.tint}
                    <span class="tool-icon tint"><Icon name="" url={t.url} /></span>
                  {:else if t}
                    <img src={t.url} alt="" class:invert-dark={t.invertInDark} width="40" height="40" />
                  {:else}
                    <span class="tool-icon blank" aria-hidden="true"></span>
                  {/if}
                  <span>{k}</span>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
    </section>

    <section id="projects">
      <h2>Side projects</h2>
      <div class="projects">
        {#each projects as p}
          {@const img = image(p.image)}
          <a class="project" href={p.url} target="_blank" rel="noopener">
            {#if img}<img src={img} alt="" />{/if}
            <h3>{p.name} <span class="when">{range(p)}</span></h3>
            <p>{plain(p.description)}</p>
          </a>
        {/each}
      </div>
    </section>

    <section id="recognition">
      <h2>Education and awards</h2>
      {#each education.slice(0, 1) as e}
        <div class="edu">
          <span class="aw-icon edu-icon"><Icon name="graduation-cap" /></span>
          <div>
            <b>{e.studyType} in {e.area}</b>
            <span>{e.institution}, {range(e)}</span>
            <details>
              <summary>Show more <Icon name="chevron-down" /></summary>
              <ul class="did">
                {#each e.highlights ?? [] as h}<li>{h}</li>{/each}
              </ul>
              {#if e.teaching?.length}
                <h4>Teaching and mentoring</h4>
                <ul class="did">
                  {#each e.teaching as t}<li>{t}</li>{/each}
                </ul>
              {/if}
            </details>
          </div>
        </div>
      {/each}
      <div class="awards">
        {#each awards as a}
          <div class="award">
            <span class="aw-icon"><Icon name="" url={awardIcon(a.icon)} /></span>
            <b>{#if a.url}<a href={a.url} target="_blank" rel="noopener">{a.title}</a>{:else}{a.title}{/if}</b>
            <span>{[a.awarder, a.date?.slice(0, 4)].filter(Boolean).join(", ")}</span>
          </div>
        {/each}
      </div>
    </section>

    <section class="contact" id="contact">
      <div>
        <h2>{config.site.contact.title}</h2>
        <p>Email me at <a href={`mailto:${basics.email}`}>{basics.email}</a>. {config.site.contact.text}</p>
      </div>
      <div class="cta">
        <a class="btn primary" href={`mailto:${basics.email}`}><Icon name="mail" />Email me</a>
        <button type="button" class="btn" on:click={openFull}><Icon name="terminal" />Open the full terminal</button>
      </div>
    </section>
  </main>

  <footer>© {year} {basics.name}</footer>
</div>

{#if $termWindow !== 'open' && $view === 'home'}
  <button
    type="button"
    class="dock"
    class:minimized={$termWindow === 'minimized'}
    on:click={reopen}
    aria-label={$termWindow === 'minimized' ? 'Restore the terminal' : 'Open a new terminal'}
  >
    <Icon name="terminal" />
    <span>{$termWindow === 'minimized' ? 'Terminal' : 'New terminal'}</span>
  </button>
{/if}

<style>
  .page {
    max-width: 1120px;
    margin: 0 auto;
    padding-left: max(24px, env(safe-area-inset-left, 0px));
    padding-right: max(24px, env(safe-area-inset-right, 0px));
  }

  h1,
  h2,
  h3 {
    font-family: var(--font-display);
    text-wrap: balance;
  }

  h2 {
    font-size: clamp(28px, 4vw, 40px);
    font-weight: 800;
    letter-spacing: -0.01em;
    margin-bottom: 28px;
  }

  section {
    padding-top: 88px;
    scroll-margin-top: 16px;
  }

  a {
    color: var(--accent);
  }

  :focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
    border-radius: 4px;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  /* Top bar */
  .bar {
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 20px 0;
  }

  .mark {
    font: 800 22px var(--font-display);
    color: var(--ink);
    text-decoration: none;
    margin-right: auto;
  }

  .bar nav {
    display: flex;
    gap: 22px;
  }

  .bar nav a {
    color: var(--muted);
    text-decoration: none;
  }

  .bar nav a:hover {
    color: var(--ink);
  }

  .toggle {
    width: 42px;
    height: 42px;
    border-radius: 50%;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    display: grid;
    place-items: center;
    font-size: 18px;
    cursor: pointer;
  }

  /* Hero: who on the left, the live terminal over the photo on the right */
  .hero {
    display: grid;
    grid-template-columns: 1.05fr 1fr;
    gap: 48px;
    align-items: center;
    padding-top: 32px;
  }

  .hero > * {
    min-width: 0;
  }

  h1 {
    font-size: clamp(48px, 7.4vw, 96px);
    font-weight: 800;
    line-height: 0.95;
    letter-spacing: -0.03em;
  }

  .lead {
    font-size: 21px;
    color: var(--muted);
    max-width: 30ch;
    margin: 22px 0 28px;
  }

  .cta {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 12px 20px;
    border-radius: 999px;
    font: 700 17px var(--font-body);
    text-decoration: none;
    border: 2px solid var(--ink);
    color: var(--ink);
    background: transparent;
    cursor: pointer;
  }

  .btn.primary {
    background: var(--ink);
    color: var(--bg);
  }

  .socials {
    display: flex;
    gap: 4px;
    margin-left: 6px;
  }

  .socials a {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    color: var(--muted);
    font-size: 21px;
    border-radius: 50%;
  }

  .socials a:hover {
    color: var(--ink);
    background: var(--surface);
  }

  .stage {
    position: relative;
    padding-bottom: 290px;
  }

  .photo {
    width: 74%;
    max-width: 100%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 28px;
    margin-left: auto;
    display: block;
  }

  .term-slot {
    position: absolute;
    left: -8%;
    bottom: 0;
    width: 92%;
    animation: rise 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both 0.15s;
  }

  @keyframes rise {
    from {
      transform: translateY(24px);
      opacity: 0;
    }
  }

  /* Highlights: the ten-second scan */
  .highlights {
    list-style: none;
    padding: 0;
    margin: 72px 0 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }

  .highlights li {
    display: flex;
    gap: 16px;
    align-items: flex-start;
    padding: 26px 20px;
  }

  .highlights li + li {
    border-left: 1px solid var(--line);
  }

  .hl-icon {
    font-size: 34px;
    color: var(--accent);
    display: flex;
  }

  .highlights b {
    display: block;
    font: 800 22px/1.1 var(--font-display);
  }

  .highlights span span {
    display: block;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.35;
    margin-top: 4px;
  }

  /* Work: a real sequence, newest first, so a timeline */
  .jobs {
    list-style: none;
    padding: 0;
    margin: 0;
    position: relative;
  }

  .jobs::before {
    content: '';
    position: absolute;
    left: 31px;
    top: 20px;
    bottom: 20px;
    width: 2px;
    background: var(--line);
  }

  .job {
    display: grid;
    grid-template-columns: 64px 1fr;
    gap: 24px;
    padding-bottom: 40px;
    position: relative;
  }

  .job-body {
    min-width: 0;
  }

  .logo {
    width: 64px;
    height: 64px;
    border-radius: 18px;
    background: #fff;
    border: 1px solid var(--line);
    padding: 10px;
    display: block;
  }

  .job h3 {
    font-size: 24px;
    font-weight: 800;
  }

  .at {
    color: var(--muted);
    font-weight: 500;
  }

  .when {
    color: var(--muted);
    font-size: 15px;
    margin: 2px 0 10px;
  }

  .org {
    color: var(--muted);
    font-size: 15px;
    margin: -8px 0 10px;
  }

  .org :global(a) {
    color: var(--accent);
  }

  .tldr {
    max-width: 62ch;
    margin: 0 0 14px;
  }

  .tags {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }

  .tags img {
    width: 26px;
    height: 26px;
    display: block;
  }

  .tag-icon {
    font-size: 26px;
    display: flex;
    color: var(--ink);
  }

  .tag-text {
    font-size: 14px;
    color: var(--muted);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 2px 8px;
  }

  details {
    margin-top: 14px;
  }

  summary {
    cursor: pointer;
    color: var(--accent);
    font-weight: 700;
    width: max-content;
    list-style: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary :global(.ic) {
    transition: transform 0.2s;
  }

  details[open] summary :global(.ic) {
    transform: rotate(180deg);
  }

  .did {
    max-width: 66ch;
    padding-left: 20px;
    margin: 12px 0 0;
    list-style: disc;
  }

  .did li {
    margin-bottom: 8px;
  }

  .did :global(b) {
    font-weight: 700;
  }

  details[open] .did {
    animation: unfold 0.25s ease-out;
  }

  @keyframes unfold {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  /* Skills, grouped the same way as on the resume */
  /* One row per group: the label column lines up, and a short group just ends early. */
  .skill-groups {
    border-top: 1px solid var(--line);
  }

  .skill-group {
    display: grid;
    grid-template-columns: 240px 1fr;
    gap: 16px 32px;
    align-items: center;
    padding: 24px 0;
    border-bottom: 1px solid var(--line);
  }

  .skill-group h3 {
    font-size: 18px;
    font-weight: 700;
    color: var(--muted);
  }

  .skill-group ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, 104px);
    gap: 20px 12px;
  }

  .skill-group li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
    font-size: 15px;
  }

  .skill-group img {
    width: 40px;
    height: 40px;
  }

  .tool-icon {
    font-size: 40px;
    display: flex;
    color: var(--ink);
  }

  .tool-icon.blank {
    width: 40px;
    height: 40px;
  }

  .invert-dark {
    transition: filter 0.2s;
  }

  :global(:root[data-theme='dark']) .invert-dark {
    filter: invert(1);
  }

  /* Projects */
  .projects {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 28px;
  }

  .project {
    color: inherit;
    text-decoration: none;
  }

  .project img {
    width: 100%;
    max-width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    border-radius: 20px;
    display: block;
    background: var(--surface);
  }

  .project h3 {
    font-size: 24px;
    margin: 14px 0 4px;
  }

  .project h3 .when {
    font: 400 15px var(--font-body);
    margin-left: 8px;
  }

  .project p {
    color: var(--muted);
    margin: 0;
    max-width: 56ch;
  }

  .project:hover h3 {
    color: var(--accent);
  }

  /* Education and awards */
  .edu {
    display: flex;
    gap: 18px;
    align-items: flex-start;
    padding-bottom: 32px;
    margin-bottom: 32px;
    border-bottom: 1px solid var(--line);
  }

  .edu b {
    display: block;
    font: 800 22px/1.2 var(--font-display);
  }

  .edu > div > span {
    color: var(--muted);
    font-size: 15px;
  }

  .edu h4 {
    font: 700 16px var(--font-body);
    margin: 18px 0 0;
  }

  .edu-icon {
    color: var(--accent);
    font-size: 40px;
    margin: 0;
  }

  .awards {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 32px 24px;
  }

  .award {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .aw-icon {
    font-size: 36px;
    color: var(--gold);
    display: flex;
    margin-bottom: 8px;
  }

  .award b {
    font: 800 20px/1.2 var(--font-display);
  }

  .award b a {
    color: inherit;
  }

  .award > span:last-child {
    color: var(--muted);
    font-size: 15px;
  }

  /* Contact */
  .contact {
    margin: 104px 0 48px;
    padding: 48px;
    border-radius: 28px;
    background: var(--surface);
    border: 1px solid var(--line);
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
    align-items: center;
    justify-content: space-between;
  }

  .contact h2 {
    margin: 0;
  }

  .contact p {
    color: var(--muted);
    margin: 6px 0 0;
  }

  footer {
    color: var(--muted);
    font-size: 14px;
    padding: 0 0 48px;
  }

  /* Dock: where a minimized or closed terminal waits */
  .dock {
    position: fixed;
    right: calc(20px + env(safe-area-inset-right, 0px));
    bottom: calc(20px + env(safe-area-inset-bottom, 0px));
    z-index: 40;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 12px 18px;
    border-radius: 16px;
    border: 1px solid var(--term-edge);
    background: var(--surface);
    color: var(--ink);
    font: 700 15px var(--font-body);
    box-shadow: var(--term-shadow);
    cursor: pointer;
    view-transition-name: term-dock;
  }

  .dock.minimized {
    view-transition-name: term-window;
  }

  .dock :global(.ic) {
    font-size: 20px;
    color: var(--accent);
  }

  @media (max-width: 860px) {
    :global(body) {
      font-size: 17px;
    }

    .bar nav {
      display: none;
    }

    .hero {
      grid-template-columns: 1fr;
      gap: 28px;
      padding-top: 8px;
    }

    .stage {
      padding-bottom: 0;
    }

    .photo {
      width: 100%;
      max-width: 400px;
      margin: 0 auto;
    }

    .term-slot {
      position: relative;
      left: 0;
      width: 100%;
      margin-top: -40px;
    }

    .highlights {
      grid-template-columns: 1fr 1fr;
    }

    .highlights li:nth-child(3) {
      border-left: 0;
    }

    .highlights li:nth-child(n + 3) {
      border-top: 1px solid var(--line);
    }

    .highlights li {
      padding: 20px 12px;
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;
    }

    .skill-group {
      grid-template-columns: 1fr;
    }

    .skill-group ul {
      grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
    }

    .awards {
      grid-template-columns: 1fr 1fr;
    }

    .contact {
      padding: 28px;
    }
  }

  @media (max-width: 560px) {
    .page {
      padding-left: max(16px, env(safe-area-inset-left, 0px));
      padding-right: max(16px, env(safe-area-inset-right, 0px));
    }

    .projects {
      grid-template-columns: 1fr;
    }

    .job {
      grid-template-columns: 44px 1fr;
      gap: 16px;
    }

    .logo {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      padding: 7px;
    }

    .jobs::before {
      left: 21px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .term-slot,
    details[open] .did {
      animation: none;
    }
  }
</style>
