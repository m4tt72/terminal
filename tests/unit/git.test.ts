import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Resume } from '../../src/interfaces/resume';
import { buildCommits, git, renderMarkdown, shortHash, stripMarkdown } from '../../src/utils/git';
import { getResume } from '../../src/utils/resume';

vi.mock('../../src/utils/resume', () => ({ getResume: vi.fn() }));

const resume: Resume = {
  basics: {
    name: 'Jane Doe',
    email: 'jane@example.com',
    profiles: [{ network: 'GitHub', username: 'janedoe', url: 'https://github.com/janedoe' }]
  },
  work: [
    {
      name: 'Globex',
      position: 'Engineer',
      startDate: '2019-01',
      endDate: '2021-01',
      highlights: ['Built the **notifications** service in Go.', 'Moved services to Docker.']
    },
    {
      name: 'Acme',
      position: 'Senior Engineer',
      url: 'https://acme.example',
      startDate: '2021-02',
      summary: 'Payments team.',
      highlights: ['Shipped checkout on [Kafka](https://kafka.apache.org) <fast>.'],
      keywords: ['TypeScript']
    }
  ],
  awards: [{ title: 'Hackathon Winner', awarder: 'Example Hack', date: '2020-11' }],
  education: [{ institution: 'Example University', studyType: 'B.S.', area: 'CS', endDate: '2018-06' }],
  skills: [{ name: 'Tools', keywords: ['Go', 'Apache Kafka', 'Docker', 'Rust'] }]
};

const text = (html: string) => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent ?? '';
};

const run = async (line: string) => text(await git(line.split(' ').filter(Boolean)));

describe('git', () => {
  beforeEach(() => {
    vi.mocked(getResume).mockResolvedValue(resume);
  });

  it('renders markdown safely', () => {
    expect(stripMarkdown('**bold** and [link](https://x.dev)')).toBe('bold and link');
    expect(renderMarkdown('**a** [b](https://x.dev) <c>')).toBe(
      'a <a href="https://x.dev" target="_blank" rel="noopener noreferrer" class="underline">b</a> &lt;c&gt;'
    );
    expect(renderMarkdown('[x](javascript:alert(1))')).not.toContain('<a');
  });

  it('builds deterministic commits newest first within each job', () => {
    const commits = buildCommits(resume);

    expect(commits.map((c) => c.job.name)).toEqual(['Acme', 'Globex', 'Globex']);
    expect(commits[1].message).toContain('notifications');
    expect(commits[1].date > commits[2].date).toBe(true);
    expect(commits[2].date >= new Date(2019, 0, 1)).toBe(true);
    expect(commits[0].hash).toBe(shortHash('Acme:2021-02:' + resume.work![1].highlights![0]));
    expect(commits[0].hash).toMatch(/^[0-9a-f]{7}$/);
  });

  it('prints usage', async () => {
    expect(await run('')).toContain('usage: git');
    expect(await run('help')).toContain('blame skills');
    expect(await run('frobnicate')).toContain("git: 'frobnicate' is not a git command");
  });

  it('logs commits with author and head', async () => {
    const output = await run('log');

    expect(output).toContain('(HEAD -> acme/senior-engineer)');
    expect(output).toContain('Author: Jane Doe <jane@example.com>');
    expect(output).toContain('Shipped checkout on Kafka <fast>.');
    expect(await git(['log'])).toContain('href="https://kafka.apache.org"');
  });

  it('logs one line per commit and filters', async () => {
    expect((await run('log --oneline')).split('\n')).toHaveLength(3);
    expect((await run('log --oneline --since=2021')).split('\n')).toHaveLength(1);
    expect(await run('log --author=nobody')).toBe('');
    expect((await run('log --oneline --author=jane')).split('\n')).toHaveLength(3);
  });

  it('shows a commit with a keyword diff', async () => {
    const [, globex] = buildCommits(resume);
    const output = await run(`show ${globex.hash.slice(0, 5)}`);

    expect(output).toContain('Built the notifications service in Go.');
    expect(output).toContain('+Go');
    expect(output).not.toContain('+Docker');
    expect(await run('show zzzz')).toContain('unknown revision');
    expect(await run('show')).toContain('usage: git show');
  });

  it('lists branches and checks one out', async () => {
    expect(await run('branch')).toBe('* acme/senior-engineer\n  globex/engineer  (merged)');
    const output = await run('checkout globex');

    expect(output).toContain("Switched to branch 'globex/engineer'");
    expect(output).toContain('Engineer @ Globex');
    expect(output).toContain('2019-01 - 2021-01');
    expect(output).toContain('keywords: Go, Docker');
    expect(await run('checkout acme')).toContain('2021-02 - present');
    expect(await run('checkout nope')).toContain("pathspec 'nope' did not match");
    expect(await run('checkout')).toContain('usage');
  });

  it('reports status', async () => {
    expect(await run('status')).toContain('On branch acme/senior-engineer · open to new opportunities');
  });

  it('diffs roles and skills between years', async () => {
    const output = await run('diff 2020..2022');

    expect(output).toContain('- Engineer @ Globex');
    expect(output).toContain('+ Senior Engineer @ Acme');
    expect(output).toContain('+ TypeScript');
    expect(output).toContain('+ Apache Kafka');
    expect(await run('diff 2022..2022')).toBe('');
    expect(await run('diff 2020')).toContain('usage');
  });

  it('lists awards and education as tags', async () => {
    expect(await run('tag')).toBe(
      'award/hackathon-winner  Hackathon Winner - Example Hack (2020-11)\nedu/b-s-cs  B.S. CS - Example University (2018-06)'
    );
  });

  it('blames skills on the first job that used them', async () => {
    const output = await run('blame skills');

    expect(output).toMatch(/[0-9a-f]{7} \(Globex 2019-01\) Go/);
    expect(output).toMatch(/\(Acme 2021-02\) Apache Kafka/);
    expect(output).toContain('0000000 (Not Committed Yet) Rust');
    expect(await run('blame README')).toContain('fatal');
  });

  it('counts commits per company', async () => {
    expect(await run('shortlog -sn')).toBe('     2  Globex\n     1  Acme');
  });

  it('lists profiles as remotes', async () => {
    expect(await run('remote -v')).toBe(
      'github\thttps://github.com/janedoe (fetch)\ngithub\thttps://github.com/janedoe (push)'
    );
    expect(await run('remote')).toBe('github');
  });

  it('has easter eggs that point to email', async () => {
    for (const sub of ['clone', 'push', 'commit']) {
      expect(await run(sub)).toContain("'email'");
    }
  });

  it('fails gracefully without resume data', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(getResume).mockRejectedValue(new Error('offline'));

    expect(await run('log')).toBe('fatal: could not read resume data');
  });
});
