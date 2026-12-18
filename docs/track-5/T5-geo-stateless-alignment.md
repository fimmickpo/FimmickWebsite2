# Track 5 — align GEO with the stateless scan

The public GEO product page, its catalog description, the products-hub card and `/llms.txt` now describe the same scan that `/scan` already runs.

The page says:

- the scan reads a public homepage and public files;
- it runs up to 20 checks and can show a 0–100 score and an A+ to F grade;
- the result belongs to the current visit, with no account, saved history or share link;
- it does not change the site;
- a consultation is optional and is a meeting only after email confirmation;
- readiness is not a mention, a citation or a ranking.

Removed from the public GEO story: sign-in, claiming a scan, an authorised account, a generated implementation pack, competitor comparison, and weekly or monthly AI-agent monitoring.

`content/geo-methodology.ts` remains an unlinked, noindex draft. Its wording now matches the stateless scan. The unpublished page still lists the scoring weights, named crawlers and check-set version for approval before it can be linked.

The GEO product changes are on `main` at `c8ef96e` and are served by the production alias. Native review of the new buyer-answer copy is still outstanding. The methodology page stays unpublished.
