import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { readNight } from '../src/digest/read.js';

const tmp = mkdtempSync(join(tmpdir(), 'rig-digest-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function countJobLines(file: string, job: string): number {
  let n = 0;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    try {
      const v: unknown = JSON.parse(line);
      if (typeof v === 'object' && v !== null && (v as Record<string, unknown>).job === job) n++;
    } catch {
      // bad or blank line: not this job's
    }
  }
  return n;
}

describe('readNight', () => {
  const night = readNight('runs', '2026-10-28');

  it('reads 2026-10-28 into 5 jobs, sorted, with 1 bad line', () => {
    expect(night).not.toBeNull();
    expect(night?.night).toBe('2026-10-28');
    expect(night?.rows.map((r) => r.job)).toEqual([
      'digest/render',
      'fixtures/refresh',
      'lane/sync',
      'notes/backup',
      'rig/rotate-logs',
    ]);
    expect(night?.badLines).toBe(1);
  });

  it('counts runs, retries and the last error of fixtures/refresh', () => {
    const row = night?.rows.find((r) => r.job === 'fixtures/refresh');
    expect(row).toMatchObject({ runs: 4, retries: 3, lastStatus: 'ok', lastError: 'upstream 503' });
  });

  it('keeps a failed last status and a null owner', () => {
    expect(night?.rows.find((r) => r.job === 'notes/backup')?.lastStatus).toBe('fail');
    expect(night?.rows.find((r) => r.job === 'digest/render')?.owner).toBeNull();
  });

  it('keeps lane/sync times as written, offsets included', () => {
    const row = night?.rows.find((r) => r.job === 'lane/sync');
    expect(row?.runs).toBe(countJobLines(join('runs', '2026-10-28.jsonl'), 'lane/sync'));
    expect(row?.first).toBe('2026-10-28T23:00:06+01:00');
    expect(row?.last).toBe('2026-10-29T05:00:04+01:00');
  });

  it('returns null for a night with no file', () => {
    expect(readNight(tmp, '2026-01-01')).toBeNull();
  });

  it('returns no rows and no bad lines for an empty file', () => {
    writeFileSync(join(tmp, '2026-01-02.jsonl'), '');
    expect(readNight(tmp, '2026-01-02')).toEqual({ night: '2026-01-02', rows: [], badLines: 0 });
  });

  it('rejects a night name that is not YYYY-MM-DD', () => {
    expect(readNight('runs', '../runs/2026-10-28')).toBeNull();
  });
});
