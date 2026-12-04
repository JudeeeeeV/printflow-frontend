export type DatePreset = 'TODAY' | 'WEEK' | 'MONTH' | 'YEAR' | 'ALL' | 'CUSTOM';

export interface DateRange {
  dateFrom: string;
  dateTo: string;
}

const manilaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Manila',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const displayDay = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const asDate = (value: string) => new Date(value + 'T00:00:00Z');
const isCalendarDay = (value: string) =>
  datePattern.test(value) && !value.startsWith('0000') &&
  Number.isFinite(asDate(value).getTime()) && asDate(value).toISOString().slice(0, 10) === value;

export function customRangeError(start: string, end: string): string {
  if (!isCalendarDay(start) || !isCalendarDay(end)) return 'Enter a valid start and end date.';
  if (start > end) return 'End date must be on or after the start date.';
  return '';
}

export function presetRange(preset: Exclude<DatePreset, 'CUSTOM'>, now = new Date()): DateRange | null {
  if (preset === 'ALL') return null;
  const parts = manilaDate.formatToParts(now);
  const dateTo = ['year', 'month', 'day'].map(key => parts.find(part => part.type === key)?.value).join('-');
  const start = asDate(dateTo);
  if (preset === 'WEEK') start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
  if (preset === 'MONTH') start.setUTCDate(1);
  if (preset === 'YEAR') start.setUTCMonth(0, 1);
  return { dateFrom: start.toISOString().slice(0, 10), dateTo };
}

export function rangeQuery(range: DateRange | null): string {
  return range ? '?' + new URLSearchParams({ dateFrom: range.dateFrom, dateTo: range.dateTo }) : '';
}

export function formatReportDay(value: string): string {
  // During rollout an older analytics server may still return formatted labels.
  return isCalendarDay(value) ? displayDay.format(asDate(value)) : value;
}
