import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createId(prefix = 'id') {
  const random =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${random}`;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** Turns "Jul 2025" / "Present" style strings into something sortable. */
export function parseMonthYear(value: string): number {
  if (!value) return 0;
  const normalized = value.trim();
  if (/^present$/i.test(normalized)) return Number.MAX_SAFE_INTEGER;
  const parsed = Date.parse(normalized.length === 4 ? `${normalized}-01-01` : normalized);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatDateRange(start: string, end: string, current: boolean) {
  const tail = current ? 'Present' : end || 'Present';
  return start ? `${start} – ${tail}` : tail;
}

export function durationBetween(start: string, end: string, current: boolean) {
  const startMs = parseMonthYear(start);
  const endMs = current ? Date.now() : parseMonthYear(end) || Date.now();
  if (!startMs || endMs === Number.MAX_SAFE_INTEGER) return '';
  const months = Math.max(
    1,
    Math.round((endMs - startMs) / (1000 * 60 * 60 * 24 * 30.44)),
  );
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years && rest) return `${years} yr ${rest} mo`;
  if (years) return `${years} yr`;
  return `${rest} mo`;
}

export function splitLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function splitTags(value: string): string[] {
  return value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function nextOrder(items: { order: number }[]) {
  return items.reduce((max, item) => Math.max(max, item.order), 0) + 1;
}

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
