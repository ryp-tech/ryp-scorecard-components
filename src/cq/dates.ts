// Date helpers for the Conversation Quality views. Dates are 'YYYY-MM-DD' strings throughout.

/** The rows whose `date` falls within from..to inclusive; all rows when either end is missing. */
export function filterByRange<T extends { date: string }>(rows: T[] | null | undefined, from?: string | null, to?: string | null): T[] {
  if (!rows || !from || !to) return rows || [];
  return rows.filter((r) => r.date >= from && r.date <= to);
}

/** Today's date in a time zone (default Australia/Sydney), 'YYYY-MM-DD'. */
export const todayIn = (timeZone = 'Australia/Sydney') => new Date().toLocaleDateString('en-CA', { timeZone });

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * The last `n` final days ending `offset` windows back, where a day D is final from D + 8 (7-day maturity):
 * the latest final day is today - 8.
 */
export function matureWindow(n: number, today = todayIn(), offset = 0) {
  const to = addDays(today, -8 - n * offset);
  return { from: addDays(to, -(n - 1)), to };
}
