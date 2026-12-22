// Measure complete 24-hour intervals from the real training end. Local dates,
// clock changes and a coach streak cannot establish a delayed observation.
export function reviewDates(
  trainingEnd: string,
  now: string,
): [string, string] | null {
  const time = Date.parse(trainingEnd),
    current = Date.parse(now);
  if (
    !Number.isFinite(time) ||
    !Number.isFinite(current) ||
    time > current ||
    new Date(time).toISOString() !== trainingEnd ||
    new Date(current).toISOString() !== now ||
    !/^\d{4}-/u.test(trainingEnd)
  )
    return null;
  const after = (days: number) =>
    new Date(time + days * 86400000).toISOString();
  return [after(7), after(30)];
}
