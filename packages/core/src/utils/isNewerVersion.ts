export const isNewerVersion = (latest: string, current: string): boolean => {
  const parse = (v: string): number[] => v.replace(/^v/, '').split('.').map(Number);

  const l = parse(latest);
  const c = parse(current);
  const len = Math.max(l.length, c.length);

  for (let i = 0; i < len; i++) {
    const lp = l[i] ?? 0;
    const cp = c[i] ?? 0;
    if (lp > cp) return true;
    if (lp < cp) return false;
  }

  return false;
};
