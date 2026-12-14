// localStorage can be missing or throw (private windows, blocked site data, sandboxed frames); the app must still run.
export const load = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);

    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
};

export const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not persisted; the in-memory value still works for this visit.
  }
};
