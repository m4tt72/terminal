export interface ResumeProfile {
  network: string;
  username?: string;
  url?: string;
}

export interface ResumeWork {
  name: string;
  position?: string;
  url?: string;
  // Path under public/ to the company logo (homepage).
  image?: string;
  description?: string;
  startDate: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
  keywords?: string[];
}

export interface ResumeEducation {
  institution: string;
  area?: string;
  studyType?: string;
  startDate?: string;
  endDate?: string;
  score?: string;
  highlights?: string[];
  // Teaching and mentoring roles, shown under "Show more" on the homepage.
  teaching?: string[];
}

export interface ResumeAward {
  title: string;
  awarder?: string;
  date?: string;
  summary?: string;
  url?: string;
  // Icon name from public/icons (homepage).
  icon?: string;
}

export interface ResumeProject {
  name: string;
  url?: string;
  // Path under public/ to a screenshot (homepage).
  image?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  keywords?: string[];
}

export interface ResumeLanguage {
  language: string;
  fluency?: string;
}

export interface ResumeSkill {
  name: string;
  level?: string;
  keywords?: string[];
}

export interface Resume {
  basics: {
    name: string;
    label?: string;
    email?: string;
    url?: string;
    // Path under public/ to your photo (homepage).
    image?: string;
    summary?: string;
    profiles?: ResumeProfile[];
  };
  work?: ResumeWork[];
  education?: ResumeEducation[];
  awards?: ResumeAward[];
  skills?: ResumeSkill[];
  projects?: ResumeProject[];
  languages?: ResumeLanguage[];
}
