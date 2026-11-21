const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const DAY_SHORT = DAYS.map((d) => d.slice(0, 3));
export const DAY_LONG = DAYS;

export const weekday = (d: Date) => DAYS[d.getDay()]!;
export const monthDay = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}`;
export const longDate = (d: Date) => `${weekday(d)}, ${monthDay(d)}`;

/** Local calendar date as yyyy-mm-dd (matches task_completions.period / for_date). */
export function localDate(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function startOfWeek(d: Date) {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  s.setDate(s.getDate() - s.getDay());
  return s;
}

/** "Good morning" / "Good afternoon" / "Good evening". */
export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** "Today", a weekday name within the last six days, otherwise "Last week". */
export function relativeDay(d: Date, now: Date) {
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86_400_000);
  if (diff <= 0) return 'Today';
  if (diff < 7) return weekday(d);
  return 'Last week';
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Decimal hours → "1:30pm". */
export function hourLabel(h: number) {
  const hr = Math.floor(h);
  const m = Math.round((h - hr) * 60);
  const h12 = hr % 12 || 12;
  return `${h12}${m ? `:${String(m).padStart(2, '0')}` : ''}${hr >= 12 ? 'pm' : 'am'}`;
}

export function addDays(d: Date, n: number) {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
}

export function endOfWeek(d: Date) {
  return addDays(startOfWeek(d), 7);
}
