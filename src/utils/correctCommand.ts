const distance = (a: string, b: string): number => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);

  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;

    for (let j = 1; j <= b.length; j++) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }

  return row[b.length];
};

export const correctCommand = (typed: string, commands: string[]): string | null => {
  const [name, ...args] = typed.trim().split(' ');

  if (!name || commands.includes(name)) {
    return null;
  }

  const best = commands
    .map((command) => ({ command, distance: distance(name.toLowerCase(), command) }))
    .sort((a, b) => a.distance - b.distance)[0];

  if (!best || best.distance > Math.max(2, Math.floor(name.length / 2))) {
    return null;
  }

  return [best.command, ...args].join(' ');
};
