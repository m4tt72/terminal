// Content lives in resume.json (JSON Resume format), shared with resume.html and the terminal.
// This file adapts it to the shapes resume.html renders.
const resume = await fetch(new URL("./resume.json", import.meta.url)).then((r) => r.json());

// resume.json uses **bold** and [text](url); the page wants HTML.
export const md = (text = "") =>
    text
        .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
        .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>');

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const formatDate = (date) => {
    if (!date) return "Present";
    const [year, month] = date.split("-");
    return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
};
const duration = ({ startDate, endDate }) => `${formatDate(startDate)} - ${formatDate(endDate)}`;
const link = (url, text) => (url ? `<a href="${url}" target="_blank">${text}</a>` : text);

const SKILL_COLORS = ["1", "6", "4", "7", "2", "3"];
const LANGUAGE_LEVELS = { Native: "100", "IELTS 7": "77" };

export const { basics } = resume;

export const bio = basics.summary.split("\n\n");

export const skills = [
    ...resume.skills.map((s) => ({ title: s.name, skillName: s.keywords.join(", "), percentage: s.level })),
    ...resume.languages.map((l) => ({
        title: l.fluency === "Native" ? "Native Language" : "Foreign Language",
        skillName: l.fluency === "Native" ? l.language : `${l.language} [${l.fluency}]`,
        percentage: LANGUAGE_LEVELS[l.fluency] || "70",
    })),
].map((s, i) => ({ ...s, color: SKILL_COLORS[i % SKILL_COLORS.length] }));

export const projects = {
    SoftwareProjects: resume.projects.map((p) => ({
        projectName: p.name,
        duration: duration(p),
        summary: md(p.description),
        preview: p.url,
        techStack: p.keywords,
    })),
};

export const experience = resume.work.map((w) => ({
    title: link(w.url, w.name),
    duration: duration(w),
    subtitle: [w.position, md(w.description)].filter(Boolean).join(" · "),
    details: w.highlights.map(md),
    tags: w.keywords,
}));

export const education = resume.education.map((e) => ({
    title: `${e.studyType} in ${e.area}`,
    duration: duration(e),
    subtitle: e.institution,
    details: e.highlights || [],
}));

export const awards = resume.awards.map(
    (a) => `<b>${link(a.url, a.title)}</b>, ${a.awarder} | ${formatDate(a.date)}`,
);
