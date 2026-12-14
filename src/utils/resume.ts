import config from '../../config.json';
import type { Resume } from '../interfaces/resume';
import { siteUrl } from './url';

let cache: Promise<Resume> | null = null;

const fetchResume = async (url: string): Promise<Resume> => {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Could not load resume from ${url} (HTTP ${response.status})`);
  }

  return response.json();
};

const loadResume = async (): Promise<Resume> => {
  const url = import.meta.env.VITE_RESUME_URL || config.resumeUrl;

  if (url) {
    try {
      return await fetchResume(siteUrl(url));
    } catch (error) {
      console.error(error);
    }
  }

  return fetchResume(`${import.meta.env.BASE_URL}resume.example.json`);
};

export const getResume = (): Promise<Resume> => {
  cache ??= loadResume().catch((error) => {
    cache = null;
    throw error;
  });

  return cache;
};

export const clearResumeCache = () => {
  cache = null;
};
