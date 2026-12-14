import { get } from 'svelte/store';
import { theme } from '../stores/theme';
import type { Resume, ResumeWork } from '../interfaces/resume';
import { getResume } from './resume';

interface Commit {
  hash: string;
  date: Date;
  message: string;
  job: ResumeWork;
}

const USAGE = `usage: git <command> [<args>]

  log [--oneline] [--author=<name>] [--since=<year>]   career as commits
  show <hash>                 one commit in full
  branch                      jobs as branches
  checkout <branch>           details of one job
  status                      where I am now
  diff <year>..<year>         what changed between two years
  tag                         awards and education
  blame skills                where each skill comes from
  shortlog -sn                commits per company
  remote -v                   where else to find me`;

export const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const link = (url: string, text: string = url): string =>
  /^(https?:|mailto:)/i.test(url)
    ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="underline">${escapeHtml(text)}</a>`
    : escapeHtml(text);

export const stripMarkdown = (text: string): string =>
  text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1');

export const renderMarkdown = (text: string): string =>
  text
    .split(/(\[[^\]]+\]\([^)\s]+\))/g)
    .map((part) => {
      const match = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);

      return match ? link(match[2], stripMarkdown(match[1])) : escapeHtml(stripMarkdown(part));
    })
    .join('');

const color = (text: string, value: string): string => `<span style="color: ${value}">${text}</span>`;

const wrap = (html: string): string =>
  `<span style="white-space: pre-wrap; overflow-wrap: anywhere">${html}</span>`;

const parseDate = (value: string): Date => {
  const [year, month = 1, day = 1] = value.split('-').map(Number);

  return new Date(year, month - 1, day);
};

const formatDate = (date: Date): string => date.toDateString();

const shortDate = (value?: string): string => (value ? value.slice(0, 7) : 'present');

const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const branchName = (job: ResumeWork): string =>
  [job.name, job.position].filter(Boolean).map((part) => slug(part!)).join('/');

export const shortHash = (text: string): string => {
  let hash = 0x811c9dc5;

  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }

  return (hash >>> 0).toString(16).padStart(8, '0').slice(0, 7);
};

const jobsNewestFirst = (resume: Resume): ResumeWork[] =>
  [...(resume.work ?? [])].sort((a, b) => b.startDate.localeCompare(a.startDate));

const currentJob = (resume: Resume): ResumeWork | undefined => {
  const jobs = jobsNewestFirst(resume);

  return jobs.find((job) => !job.endDate) ?? jobs[0];
};

export const buildCommits = (resume: Resume): Commit[] =>
  jobsNewestFirst(resume)
    .flatMap((job) => {
      const messages = job.highlights?.length
        ? job.highlights
        : [job.summary || `${job.position ?? 'Joined'} at ${job.name}`];
      const start = parseDate(job.startDate).getTime();
      const end = (job.endDate ? parseDate(job.endDate) : new Date()).getTime();

      return messages.map((message, i) => ({
        hash: shortHash(`${job.name}:${job.startDate}:${message}`),
        date: new Date(start + ((end - start) * (messages.length - i)) / (messages.length + 1)),
        message,
        job
      }));
    })
    .sort((a, b) => b.date.getTime() - a.date.getTime());

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const keywordTerms = (keyword: string): string[] => {
  const base = keyword.replace(/\(.*?\)/g, '').trim();
  const inner = /\((.*?)\)/.exec(keyword)?.[1].split(',').map((term) => term.trim()) ?? [];
  const words = base.split(/\s+/);
  const last = words.length > 1 && words[words.length - 1].length > 3 ? [words[words.length - 1]] : [];

  return [base, ...inner, ...last].filter(Boolean);
};

const mentions = (text: string, keyword: string): boolean =>
  keywordTerms(keyword).some((term) =>
    new RegExp(`(?<![\\w])${escapeRegExp(term)}(?![\\w])`, 'i').test(text)
  );

const jobText = (job: ResumeWork): string =>
  stripMarkdown([job.summary, job.description, ...(job.highlights ?? [])].filter(Boolean).join('\n'));

const skillKeywords = (resume: Resume): string[] =>
  (resume.skills ?? []).flatMap((skill) => skill.keywords ?? []);

const jobKeywords = (resume: Resume, job: ResumeWork): string[] => {
  const text = jobText(job);
  const found = skillKeywords(resume).filter((keyword) => mentions(text, keyword));

  return [...new Set([...(job.keywords ?? []), ...found])];
};

const commitKeywords = (resume: Resume, commit: Commit): string[] => {
  const text = stripMarkdown(commit.message);
  const all = jobKeywords(resume, commit.job);
  const found = all.filter((keyword) => mentions(text, keyword));

  return found.length ? found : all;
};

const author = (resume: Resume): string =>
  escapeHtml(resume.basics.email ? `${resume.basics.name} <${resume.basics.email}>` : resume.basics.name);

const commitHeader = (resume: Resume, commit: Commit, head: boolean): string => {
  const { yellow, cyan } = get(theme);
  const ref = head ? ` (${color('HEAD -&gt; ', cyan)}${color(escapeHtml(branchName(commit.job)), cyan)})` : '';

  return [
    `${color(`commit ${commit.hash}`, yellow)}${ref}`,
    `Author: ${author(resume)}`,
    `Date:   ${formatDate(commit.date)}`
  ].join('\n');
};

const log = (resume: Resume, args: string[]): string => {
  const oneline = args.includes('--oneline');
  const authorFilter = args.find((arg) => arg.startsWith('--author='))?.slice(9).toLowerCase();
  const since = args.find((arg) => arg.startsWith('--since='))?.slice(8);
  const all = buildCommits(resume);
  const head = all[0];

  if (authorFilter && !resume.basics.name.toLowerCase().includes(authorFilter)) {
    return '';
  }

  const commits = since ? all.filter((commit) => commit.date >= parseDate(since)) : all;

  if (oneline) {
    const { yellow } = get(theme);

    return commits
      .map((commit) => `${color(commit.hash, yellow)} ${escapeHtml(stripMarkdown(commit.message))}`)
      .join('\n');
  }

  return commits
    .map((commit) => `${commitHeader(resume, commit, commit === head)}\n\n    ${renderMarkdown(commit.message)}\n`)
    .join('\n');
};

const show = (resume: Resume, hash?: string): string => {
  if (!hash) {
    return 'usage: git show <hash>';
  }

  const commits = buildCommits(resume);
  const commit = commits.find((c) => c.hash.startsWith(hash.toLowerCase()));

  if (!commit) {
    return `fatal: ambiguous argument '${escapeHtml(hash)}': unknown revision or path not in the working tree.`;
  }

  const { green } = get(theme);
  const file = `${escapeHtml(slug(commit.job.name))}/skills.txt`;
  const added = commitKeywords(resume, commit).map((keyword) => color(`+${escapeHtml(keyword)}`, green));

  return [
    commitHeader(resume, commit, commit === commits[0]),
    '',
    `    ${renderMarkdown(commit.message)}`,
    '',
    `diff --git a/${file} b/${file}`,
    `--- a/${file}`,
    `+++ b/${file}`,
    `@@ -0,0 +1,${added.length} @@`,
    ...added
  ].join('\n');
};

const branch = (resume: Resume): string => {
  const { green } = get(theme);
  const current = currentJob(resume);

  return jobsNewestFirst(resume)
    .map((job) => {
      const name = escapeHtml(branchName(job));

      if (job === current) {
        return color(`* ${name}`, green);
      }

      return `  ${name}${job.endDate ? '  (merged)' : ''}`;
    })
    .join('\n');
};

const findJob = (resume: Resume, name: string): ResumeWork | undefined => {
  const jobs = jobsNewestFirst(resume);
  const wanted = name.toLowerCase();

  return jobs.find((job) => branchName(job) === wanted) ?? jobs.find((job) => branchName(job).startsWith(wanted));
};

const checkout = (resume: Resume, name?: string): string => {
  if (!name) {
    return 'usage: git checkout <branch>  (see git branch)';
  }

  const job = findJob(resume, name);

  if (!job) {
    return `error: pathspec '${escapeHtml(name)}' did not match any file(s) known to git`;
  }

  const { cyan } = get(theme);
  const keywords = jobKeywords(resume, job);
  const company = job.url ? link(job.url, job.name) : escapeHtml(job.name);
  const title = job.position ? `${escapeHtml(job.position)} @ ${company}` : company;

  return [
    `Switched to branch '${escapeHtml(branchName(job))}'`,
    '',
    color(title, cyan),
    `${shortDate(job.startDate)} - ${shortDate(job.endDate)}`,
    ...[job.summary, job.description].filter(Boolean).map((text) => renderMarkdown(text!)),
    ...(keywords.length ? ['', `keywords: ${escapeHtml(keywords.join(', '))}`] : [])
  ].join('\n');
};

const status = (resume: Resume): string => {
  const job = currentJob(resume);

  return job
    ? `On branch ${escapeHtml(branchName(job))} · open to new opportunities\nnothing to commit, working tree clean`
    : 'On branch main · open to new opportunities';
};

const snapshot = (resume: Resume, year: number) => {
  const yearEnd = new Date(year, 11, 31);
  const started = (resume.work ?? []).filter((job) => parseDate(job.startDate) <= yearEnd);
  const roles = started
    .filter((job) => !job.endDate || parseDate(job.endDate) >= yearEnd)
    .map((job) => [job.position, job.name].filter(Boolean).join(' @ '));
  const skills = started.flatMap((job) => jobKeywords(resume, job));

  return { roles: new Set(roles), skills: new Set(skills) };
};

const diff = (resume: Resume, range?: string): string => {
  const match = /^(\d{4})\.\.(\d{4})$/.exec(range ?? '');

  if (!match) {
    return 'usage: git diff <year>..<year>   e.g. git diff 2020..2024';
  }

  const { green, red } = get(theme);
  const before = snapshot(resume, Number(match[1]));
  const after = snapshot(resume, Number(match[2]));
  const changes = (key: 'roles' | 'skills') => [
    ...[...before[key]].filter((item) => !after[key].has(item)).map((item) => color(`- ${escapeHtml(item)}`, red)),
    ...[...after[key]].filter((item) => !before[key].has(item)).map((item) => color(`+ ${escapeHtml(item)}`, green))
  ];
  const roles = changes('roles');
  const skills = changes('skills');

  if (roles.length + skills.length === 0) {
    return '';
  }

  return [
    `diff --git a/${match[1]} b/${match[2]}`,
    ...(roles.length ? ['@@ roles @@', ...roles] : []),
    ...(skills.length ? ['@@ skills @@', ...skills] : [])
  ].join('\n');
};

const tag = (resume: Resume): string => {
  const awards = (resume.awards ?? []).map((award) => ({
    name: `award/${slug(award.title)}`,
    date: award.date ?? '',
    text: [award.title, award.awarder].filter(Boolean).join(' - ')
  }));
  const education = (resume.education ?? []).map((school) => ({
    name: `edu/${slug([school.studyType, school.area].filter(Boolean).join(' ') || school.institution)}`,
    date: school.endDate ?? school.startDate ?? '',
    text: [[school.studyType, school.area].filter(Boolean).join(' '), school.institution].filter(Boolean).join(' - ')
  }));
  const { yellow } = get(theme);

  return [...awards, ...education]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((t) => `${color(escapeHtml(t.name), yellow)}  ${escapeHtml(t.text)}${t.date ? ` (${t.date.slice(0, 7)})` : ''}`)
    .join('\n');
};

const blame = (resume: Resume, path?: string): string => {
  if (path !== 'skills') {
    return `fatal: no such path '${escapeHtml(path ?? '')}' in HEAD  (try: git blame skills)`;
  }

  const { yellow } = get(theme);
  const jobsOldestFirst = jobsNewestFirst(resume).reverse();
  const commits = buildCommits(resume);

  return skillKeywords(resume)
    .map((keyword) => {
      const job = jobsOldestFirst.find((j) => jobKeywords(resume, j).includes(keyword));

      if (!job) {
        return `${color('0000000', yellow)} (Not Committed Yet) ${escapeHtml(keyword)}`;
      }

      const commit = [...commits].reverse().find((c) => c.job === job);

      return `${color(commit!.hash, yellow)} (${escapeHtml(job.name)} ${shortDate(job.startDate)}) ${escapeHtml(keyword)}`;
    })
    .join('\n');
};

const shortlog = (resume: Resume): string => {
  const counts = new Map<string, number>();

  buildCommits(resume).forEach((commit) => counts.set(commit.job.name, (counts.get(commit.job.name) ?? 0) + 1));

  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => `${String(count).padStart(6)}  ${escapeHtml(name)}`)
    .join('\n');
};

const remote = (resume: Resume, args: string[]): string => {
  const profiles = (resume.basics.profiles ?? []).filter((profile) => profile.url);

  if (!args.includes('-v')) {
    return profiles.map((profile) => escapeHtml(slug(profile.network))).join('\n');
  }

  return profiles
    .flatMap((profile) =>
      ['fetch', 'push'].map((mode) => `${escapeHtml(slug(profile.network))}\t${link(profile.url!)} (${mode})`)
    )
    .join('\n');
};

export const git = async (args: string[]): Promise<string> => {
  const [subcommand, ...rest] = args;

  if (!subcommand || subcommand === 'help' || subcommand === '--help') {
    return escapeHtml(USAGE);
  }

  let resume: Resume;

  try {
    resume = await getResume();
  } catch (error) {
    console.error(error);

    return 'fatal: could not read resume data';
  }

  const name = escapeHtml(resume.basics.name);
  const outputs: Record<string, () => string> = {
    log: () => log(resume, rest),
    show: () => show(resume, rest[0]),
    branch: () => branch(resume),
    checkout: () => checkout(resume, rest[0]),
    switch: () => checkout(resume, rest[0]),
    status: () => status(resume),
    diff: () => diff(resume, rest[0]),
    tag: () => tag(resume),
    blame: () => blame(resume, rest[0]),
    shortlog: () => shortlog(resume),
    remote: () => remote(resume, rest),
    clone: () =>
      `Cloning into '${escapeHtml(slug(resume.basics.name))}'...\nfatal: there is only one ${name}. Try 'email' to work together instead.`,
    push: () =>
      `remote: Permission to ${escapeHtml(slug(resume.basics.name))}.git denied to guest.\nfatal: unable to access remote: The requested URL returned error: 403\nhint: try 'email' instead.`,
    commit: () =>
      `error: insufficient permission for adding an object to repository database .git/objects\nhint: only ${name} can commit here. Try 'email' to suggest a change.`
  };
  const output = outputs[subcommand];

  return wrap(output ? output() : `git: '${escapeHtml(subcommand)}' is not a git command. See 'git help'.`);
};
