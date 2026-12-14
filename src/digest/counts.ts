import type { Night } from './types.js';

export type NightCounts = { ok: number; retry: number; fail: number };

// Per-job outcomes (rows whose last status is ok / fail) plus total retries across the night.
export function countNight(night: Night): NightCounts {
  const counts: NightCounts = { ok: 0, retry: 0, fail: 0 };
  for (const row of night.rows) {
    counts.retry += row.retries;
    if (row.lastStatus === 'ok') counts.ok += 1;
    else if (row.lastStatus === 'fail') counts.fail += 1;
  }
  return counts;
}
