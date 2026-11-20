# Mobile measurement

Lighthouse 13.5.0 ran three cold mobile navigations per homepage using its default simulated throttling. Each comparison uses the middle observation for each metric. The JSON reports contain all three observations. The origin was a local, indexable Next production build. The preview builds retain their robots restrictions. On the review baseline, that restriction gives an SEO score of 69.

The HTTP/2 comparison uses the same loopback TLS server, Brotli level 6, and static response cache for both branches. The browser starts cold on each run. Vercel’s protected preview endpoint negotiates HTTP/2. These measurements describe the local build under that transport. They do not measure Vercel’s distance from a visitor, CDN hit rate or field performance. The direct `next start` comparison records HTTP/1.1 and gzip separately.

## Reproduce

1. Check out the desired PR head, install the pinned package-lock dependencies and build with `SITE_ENV=production`. Start the build bound to `127.0.0.1` on port 3117.
2. Use an ephemeral TLS certificate for localhost and calculate its public-key SHA-256 pin. Keep the private key outside the repository. Start the [loopback HTTP/2 transport](./serve-http2-lab.mjs) with the certificate path, private key path, origin port and test port. Restart that process when changing branches so its response cache belongs to the measured build.
3. Run Lighthouse once per cold browser, passing the local certificate pin to Chromium. Use `/en`, `/zh-hant` and `/zh-hans`. Repeat each URL three times. The direct-origin comparison uses the same options and the HTTP URL on port 3117.

```sh
node docs/redesign/awwwards/performance/serve-http2-lab.mjs "$LAB_CERT" "$LAB_KEY" 3117 3123
npx --yes lighthouse@13.5.0 https://127.0.0.1:3123/zh-hant \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=json --output-path=zh-hant-1.json \
  --chrome-flags="--headless=new --disable-extensions --ignore-certificate-errors-spki-list=$LAB_SPKI"
```

The matched parent is the keyboard and desktop interaction PR. Both production builds use the same Node process settings and browser. The largest contentful element on the three homepages was the native `h1`. The static English desktop and mobile screenshots and both Chinese mobile screenshots had matching WebP bytes across branches. The Simplified hero subset contains five Latin code points from the approved Roboto variable font. Subset and parent outlines, advances and shaped text matched at eight sampled axis settings. The browser requested the two weight-specific Chinese faces and the smaller Latin face.

## Interaction and layout

The Event Timing sample uses a fresh Chromium mobile context at 390 × 844. It opens and closes the drawer and pauses and skips the hero. Browser events with an interaction ID and duration of at least 16 ms are recorded. A field p75 INP assessment requires real-user traffic. The field result remains unverified.

The accessible fallback checks exercised the headline and primary CTA in three locales with JavaScript disabled, reduced motion, and Data Saver. None of these states requested the film or poster. Scrolling and keyboard focus exposed previously offscreen product links. In Traditional Chinese, the body face loads on reaching a following section or interacting with the page. The HTML fallback supplies the face when JavaScript is disabled.

The [motion recordings](./motion/) include pause, skip, repeat visit, reduced motion and the three product workflow stages. The [particle comparison](./motion/particles.json) checks every coordinate on a settled DOM in six locale and viewport combinations. Headline boxes matched the immediate parent at the captured sizes. The three mobile snapshots and the desktop English snapshot use reduced motion.
