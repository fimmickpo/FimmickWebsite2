# Item 3 — pattern groups and apply notes

All finds are exact catalog fragments from head `23cb144`. Proposed structure is modeled on the EN / 繁 sibling of the same route.

## P1. Hero lede + CTA list

Pages: `products/crm-ops` (2), `products/ai-website` (3), `products/social-listening` (2 of 3), `products/geo` (hero 2), `products/aip` (hero 1), `scan` (hero 5).

Current shape: `<p><br>- {lede}<br>- 预约 20 分钟咨询[ / 免费 AI 搜索就绪度体检]</p>`

Proposed: `<p>{lede}</p>` + `.hero-ctas` or `.scan-widget` as on the sibling. CTA wording unchanged.

## P2. Bullet lists

Pages: `partners` (two lists, 8), `solutions/property` (3), `products/geo` SEO section, `about` contact (mixed with P3/P5).

Current: `<p> <br>- item<br>- item</p>`

Proposed: `<ul class="bul"><li>…</li></ul>`. No new bold labels were added where hans did not already have `<strong>`.

## P3. Duplicate heading as first list item

Pages: `about` contact「联系我们」(twice), `products/aip`「AI Content Studio」, `products/geo` several section titles, `scan`「与我们一同解读结果。」, `products/social-listening`「适用对象」, `products/geo` / `scan` measure-scope labels.

Proposed: drop the repeated label when the `h2` already says it; keep the body.

## P4. Numbered `<br>1.` steps (related markup, same problem)

Pages: `about` 工作方式 (4 steps), `products/aip` 三个步骤, `products/ai-website` 发展空间 and 项目时间线, `products/social-listening` 运作步骤, `scan` top-3 file fixes.

Proposed: `<ul class="bul">` matching EN / 繁 (those siblings use `ul.bul`, not `ol`).

## P5. CTA list item → button

Label stays「预约 20 分钟咨询」. `href` stays `mailto:business@fimmick.com`. Scan CTA stays「免费 AI 搜索就绪度体检」and points at `/zh-hans/scan`, except on `/scan` itself, where it is the disabled static widget button used on EN / 繁.

Fiona QC 2026-11-14 exceptions: `products/geo` mid-page list lines stay prose, not buttons (foot button only). `products/social-listening` section 6 does not get a new button (hero + foot only; exact consult CTA count 2).

## P6. Scan widget and static form

`scan` hero list items「您的网址」「https://www.yourcompany.com」「免费 AI 搜索就绪度体检」and the hint sentence become the sibling `scan-widget`. The「留下联系资料」section becomes the sibling static `wl-form` (disabled submit, `data-static="true"`, same fields as 繁, Simplified labels). Empty trailing list items removed. The existing hans note「免费 GEO 体检由 GEO / AI SEO 执行；」is kept as a `p.note` (not replaced with a 繁-only remark).

「开设免费 GEO 账户，查看完整报告」becomes the same `aria-disabled` / `data-unwired="GEO account destination"` control as EN / 繁, so it is not turned into a live destination.
