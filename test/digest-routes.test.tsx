import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { Night } from '../src/digest/types.js';

const tmp = mkdtempSync(join(tmpdir(), 'rig-digest-'));
const config = { adapter: 'shim', installed: '2026-10-29T14:06:00+01:00', beatEverySeconds: 60, runsDir: tmp };

const jobs = ['digest/render', 'fixtures/refresh', 'lane/sync', 'notes/backup', 'rig/rotate-logs'];

beforeAll(() => {
  writeFileSync(join(tmp, '2026-10-28.jsonl'), readFileSync('runs/2026-10-28.jsonl'));
  writeFileSync(join(tmp, '2026-11-01.jsonl'), '');
  writeFileSync(
    join(tmp, '2026-11-02.jsonl'),
    [
      '{"at":"2026-11-02T01:00:00+01:00","job":"a/x","status":"ok","owner":"rook"}',
      '{"at":"2026-11-02T02:00:00+01:00","job":"a/x","status":"ok","owner":"rook"}',
      '{not json',
    ].join('\n') + '\n',
  );
});

describe('digest routes', () => {
  it('page lists the 5 jobs in order', async () => {
    const res = await createApp(config).request('/digest/2026-10-28');
    const html = await res.text();
    expect(res.status).toBe(200);
    const positions = jobs.map((j) => html.indexOf(j));
    for (const p of positions) expect(p).toBeGreaterThanOrEqual(0);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('404 for a night with no file, page and JSON', async () => {
    const app = createApp(config);
    expect((await app.request('/digest/2026-11-30')).status).toBe(404);
    expect((await app.request('/api/digest/2026-11-30')).status).toBe(404);
  });

  it('empty night renders nothing ran and empty JSON', async () => {
    const app = createApp(config);
    const page = await app.request('/digest/2026-11-01');
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('nothing ran');
    const api = await app.request('/api/digest/2026-11-01');
    expect(api.status).toBe(200);
    const body = (await api.json()) as Night;
    expect(body.rows).toEqual([]);
    expect(body.badLines).toBe(0);
  });

  it('bad line is counted, valid rows still show', async () => {
    const app = createApp(config);
    const page = await app.request('/digest/2026-11-02');
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('a/x');
    const api = await app.request('/api/digest/2026-11-02');
    const body = (await api.json()) as Night;
    expect(body.badLines).toBe(1);
    expect(body.rows).toHaveLength(1);
  });

  it('JSON rows match the page order', async () => {
    const app = createApp(config);
    const api = await app.request('/api/digest/2026-10-28');
    expect(api.status).toBe(200);
    const body = (await api.json()) as Night;
    expect(body.rows.map((r) => r.job)).toEqual(jobs);
    expect(body.badLines).toBe(1);
    const html = await (await app.request('/digest/2026-10-28')).text();
    const positions = body.rows.map((r) => html.indexOf(r.job));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const p of positions) expect(p).toBeGreaterThanOrEqual(0);
  });
});
