// Homepage content, all derived from resume.json so the site, the terminal and the resume page never drift.
import resumeData from '../../resume.json';
import type { Resume } from '../interfaces/resume';
import { escapeHtml } from '../utils/git';

// Typed by the interface, not inferred from this file, so a resume.json with fewer fields still type-checks.
const resume = resumeData as Resume;

export { resume };

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
export const iconUrl = (name: string) => asset(`icons/${name}.svg`);
export const photo = resume.basics.image ? asset(resume.basics.image) : null;

// **bold** and [text](url) from resume.json, rendered safely.
export const md = (text = '') =>
  escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

export const plain = (text = '') => text.replace(/\*\*/g, '').replace(/\[(.+?)\]\(.+?\)/g, '$1');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const month = (date?: string) => {
  if (!date) return 'Present';
  const [year, m] = date.split('-');

  return m ? `${MONTHS[Number(m) - 1]} ${year}` : year;
};
export const range = ({ startDate, endDate }: { startDate?: string; endDate?: string }) =>
  `${month(startDate)} – ${month(endDate)}`;

export const profile = (network: string) => resume.basics.profiles?.find((p) => p.network === network);

// Coloured logos keep their colours; `tint` icons are single-colour and follow the text colour.
type Tech = { file: string; tint?: boolean; invertInDark?: boolean };
const TECH: Record<string, Tech> = {
  Kotlin: { file: 'tech-kotlin' },
  Java: { file: 'tech-java' },
  'Java (Spring Boot)': { file: 'tech-java' },
  'Spring Boot': { file: 'tech-spring' },
  'Python (Django, DRF)': { file: 'tech-python' },
  Python: { file: 'tech-python' },
  Kafka: { file: 'tech-apachekafka', invertInDark: true },
  'Apache Kafka': { file: 'tech-apachekafka', invertInDark: true },
  Redis: { file: 'tech-redis' },
  MongoDB: { file: 'tech-mongodb' },
  PostgreSQL: { file: 'tech-postgresql' },
  Cassandra: { file: 'tech-cassandra' },
  Elasticsearch: { file: 'tech-elasticsearch' },
  Kubernetes: { file: 'tech-kubernetes' },
  Docker: { file: 'tech-docker' },
  'Argo CD': { file: 'tech-argocd' },
  Prometheus: { file: 'tech-prometheus' },
  Grafana: { file: 'tech-grafana' },
  Kibana: { file: 'tech-kibana' },
  'Claude Code': { file: 'brand-claude', tint: true },
  MCP: { file: 'plug', tint: true },
};
export const tech = (name: string) => {
  const t = TECH[name];

  return t ? { ...t, url: iconUrl(t.file) } : null;
};

// Paths in resume.json `image` fields are relative to public/.
export const image = (path?: string) => (path ? asset(path) : null);
export const awardIcon = (icon?: string) => iconUrl(icon ?? 'award');
