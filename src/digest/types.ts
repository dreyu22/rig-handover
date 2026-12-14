// Morning digest: shared types (plan.md § 1).
// The page, the JSON route, the board link and the route tests build against this file only.
// The reader lives in src/digest/read.ts as `export const readNight: ReadNight`;
// import it with `import { readNight } from './digest/read.js'` (ESM `.js` suffix).

// Status of one run, as written in the log.
export type RunStatus = 'ok' | 'retry' | 'fail';

// One line of runs/<night>.jsonl, after parsing. A line that doesn't fit this shape is a bad line.
export type RunLine = {
  at: string; // ISO time with offset, e.g. "2026-10-29T01:30:00+01:00". Kept as-is, never converted.
  job: string;
  status: RunStatus;
  owner: string | null; // null is valid: keep the row, render as "—".
  error?: string;
};

// One row per job in the night.
export type DigestRow = {
  job: string;
  owner: string | null; // owner on the job's last line; null renders as "—".
  runs: number; // number of lines for this job (ok + retry + fail).
  retries: number; // number of `retry` lines. The page marks 3 or more.
  lastStatus: RunStatus; // status of the job's last line. The page marks `fail`.
  lastError: string | null; // most recent `error` seen for this job, null if none had one.
  first: string; // raw `at` of the job's first line (offset kept).
  last: string; // raw `at` of the job's last line (offset kept).
};

// One night's digest.
export type Night = {
  night: string; // YYYY-MM-DD, the file name without .jsonl.
  rows: DigestRow[]; // sorted by job (ascending). Empty file => [] ("nothing ran").
  badLines: number; // lines that didn't parse or didn't fit RunLine. Counted, never thrown.
};

// Reads <runsDir>/<night>.jsonl.
// Returns null when the file doesn't exist (route: 404).
// Returns a Night with rows: [] when the file exists but has no valid lines (page: "nothing ran").
// Blank lines are skipped and not counted as bad.
export type ReadNight = (runsDir: string, night: string) => Night | null;
