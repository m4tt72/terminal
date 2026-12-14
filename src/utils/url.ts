// Config URLs may be relative to the site (e.g. "resume.json"); resolve them against the app's base path.
export const siteUrl = (url: string) =>
  /^([a-z]+:)?\/\//i.test(url) || url.startsWith('/') ? url : `${import.meta.env.BASE_URL}${url}`;
