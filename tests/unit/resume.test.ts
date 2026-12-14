import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { clearResumeCache, getResume } from '../../src/utils/resume';

vi.mock('../../config.json', () => ({ default: { resumeUrl: '' } }));

const jsonResponse = (body: unknown, ok = true) =>
  ({ ok, status: ok ? 200 : 404, json: async () => body }) as Response;

describe('getResume', () => {
  beforeEach(() => {
    clearResumeCache();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('loads the bundled example when no resumeUrl is configured', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ basics: { name: 'Jane Doe' } }));
    vi.stubGlobal('fetch', fetchMock);

    const resume = await getResume();

    expect(resume.basics.name).toBe('Jane Doe');
    expect(fetchMock).toHaveBeenCalledWith('/resume.example.json');
  });

  it('loads VITE_RESUME_URL and caches the result', async () => {
    vi.stubEnv('VITE_RESUME_URL', 'https://example.com/resume.json');
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ basics: { name: 'Remote' } }));
    vi.stubGlobal('fetch', fetchMock);

    await getResume();
    const resume = await getResume();

    expect(resume.basics.name).toBe('Remote');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('https://example.com/resume.json');
  });

  it('falls back to the bundled example when the configured url fails', async () => {
    vi.stubEnv('VITE_RESUME_URL', 'https://example.com/missing.json');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, false))
      .mockResolvedValueOnce(jsonResponse({ basics: { name: 'Jane Doe' } }));
    vi.stubGlobal('fetch', fetchMock);

    const resume = await getResume();

    expect(resume.basics.name).toBe('Jane Doe');
    expect(fetchMock).toHaveBeenLastCalledWith('/resume.example.json');
  });

  it('retries after every source failed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(getResume()).rejects.toThrow('offline');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ basics: { name: 'Back' } })));
    expect((await getResume()).basics.name).toBe('Back');
  });
});
