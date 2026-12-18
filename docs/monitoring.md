# Field monitoring (R11)

Real-visitor Core Web Vitals and script errors, without a third-party SDK or new dependency.

## What is measured

`components/analytics/FieldMonitor.tsx` runs on every locale page in production builds. For each page view it measures, with the browser's own Performance APIs:

| Metric | How | Good / poor (p75) |
| --- | --- | --- |
| LCP | last `largest-contentful-paint` entry | ≤ 2.5 s / > 4 s |
| INP | per interaction its longest `event` entry (≥ 40 ms), then the worst, skipping one in 50 | ≤ 200 ms / > 500 ms |
| CLS | largest session window of `layout-shift` entries without recent input | ≤ 0.1 / > 0.25 |
| FCP | `first-contentful-paint` | ≤ 1.8 s / > 3 s |
| TTFB | navigation `responseStart` | ≤ 0.8 s / > 1.8 s |

It sends them once, when the page is hidden (`visibilitychange` or `pagehide`), with `navigator.sendBeacon` to `POST /api/rum`. It also reports up to three script errors per page, from the site's own scripts only (browser extensions and third-party scripts are ignored).

The same numbers go to the data layer as a `web_vitals` event, so Tag Manager can forward them to GA4 under the visitor's consent like any other event (needs a GA4 event tag in the container; not set up yet).

## What is sent, and what is not

A vitals report: the page path (no query string), the metrics, a viewport bucket (`s` < 600 px, `m` < 1024 px, `l`), the connection type (`4g`, …) and the navigation type. An error report: the path, the message (200 characters at most), the script path and line.

No cookie, ID, user agent, query string or form data. `/api/rum` (`lib/monitoring/rum.ts` `parseRum`) accepts only that strict shape, caps the body at 2 KB, and writes one line per report to the runtime log; nothing is stored or forwarded. Note for the privacy policy review (D8): the hosting platform's request logs record the requester's IP address for this endpoint, as for every request.

Turn it off with `NEXT_PUBLIC_RUM=off` (build-time). It is off in development.

## Reading the data

Each report is a log line `rum {json}` (`console.log` for vitals, `console.warn` for errors).

1. Vercel → the project → Logs: filter by `rum`, pick the time range, export (or `vercel logs <deployment-url> > logs.txt`).
2. `node scripts/monitoring/rum-summary.mjs logs.txt --min 5` prints the p75 of each metric by page, locale and for the whole site, with the number of observations per metric. Pages and locales with fewer than 5 views are omitted, and individual metrics with fewer than 5 observations are marked insufficient. Review script errors by count at the end.

Field p75 is what Google's page-experience assessment uses; the Lighthouse numbers in CI are lab numbers from one simulated device.
