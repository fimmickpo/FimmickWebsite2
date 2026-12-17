# Track 2 · T2D — Parallel Lighthouse CI quick win

**Baseline:** GitHub Actions [run 50058104334](https://github.com/fimmickpo/FimmickWebsite2/actions/runs/50058104334)
on `main` at `82c26e4`.

| Job | Observed duration | Longest steps |
|---|---:|---|
| `checks` | 17m 9s | Lighthouse 7m 7s; Chromium e2e 5m 52s; production + review builds 1m 42s |
| `browsers` | 11m 18s | Firefox/WebKit/iPhone/iPad e2e 8m 4s |

The Lighthouse gate ran after Chromium e2e inside `checks`, so it added seven minutes to the slowest path.

## Change

- Rename the existing job to `checks_core` and keep all its checks, builds, gates and artifact uploads.
- Move the Lighthouse gate into a parallel `lighthouse` job with its own review build and Chromium install.
- Fetch full history in the `lighthouse` job so the existing slow-runner fallback can resolve and build the
  exact base commit even from a shallow default checkout.
- Keep `checks` as a small aggregate job with `needs: [checks_core, lighthouse]`; it fails unless both succeed.
  This preserves the existing required-status contract while running the gates concurrently.
- No test, Lighthouse threshold or comparison rule changes.

Expected wall time is the slowest of `checks_core`, `lighthouse` and `browsers` (about 11 minutes rather than
17) at the cost of one extra review build and Chromium install on a separate runner. Confirm the actual
duration on the first PR CI run.
