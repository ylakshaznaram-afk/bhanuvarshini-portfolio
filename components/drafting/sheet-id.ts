/** Anchor id of the case-study sheet for a project, by its 1-based position. */
export function sheetId(n: number): string {
  return `sheet-${String(n).padStart(2, '0')}`;
}
