# Career guide measurement and release handoff

Approved source: AIC-1317 `final-article`, revision `2160933d-8b04-4cc2-9bfc-7a3939aad758`.
Canonical slug: `how-to-pivot-into-ai-career-without-starting-over-2026`.

The approved article text is preserved. Formatting changes convert the Markdown comparison table to accessible HTML (the existing MDX compiler does not enable GFM tables). FAQ frontmatter duplicates the visible answers for JSON-LD; `faqInContent` prevents a second visible FAQ. Dates are fixed at 2026-10-13. English fallback is explicitly labeled on non-English routes, with localized self-canonicals and navigation. Existing archive and sitemap loaders discover the new file automatically. Earlier articles remain untouched. The homepage has one dedicated persistent feature above the general three-post feed.

## Event definitions

All events use the existing PostHog capture wrapper and anonymous distinct ID; no new service or identity collection. Attribution storage is written only when the SDK is loaded and has not opted out. Disabled storage is nonfatal. Browser/device changes and analytics blockers cannot be stitched.

- `homepage_featured_card_impression`: once per mounted card when at least 50% intersects the visible viewport.
- `homepage_featured_card_click`: click/keyboard activation of the featured link.
- `article_impression`: one event per article visit with `article_visit_id`.
- `article_engaged_reading`: cumulative `engaged_seconds` for that visit, checkpointed every 15 seconds and on page hide, blur, or navigation. Counts only visible, focused time while activity was observed within 60 seconds. Never sum checkpoint values.
- `cta_clicked`: established event, `cta_location=blog_guide`, `blog_slug` and `content_slug` set to the guide. Destination retains the approved `/free?utm_source=blog&utm_medium=organic&utm_campaign=ai_pivot_without_starting_over_2026` parameters.
- `free_upload_completed`: emitted only after the streamed upload analysis parses successfully, contains at least one result path, and is saved for results navigation. Partial streams and failed uploads do not count. Existing `free_upload_started` and `free_results_viewed` remain intact.

First article touch is retained in localStorage for a fixed seven-day window. Fields: `content_slug`, `article_visited_at`, `article_source` (referrer hostname only), `article_utm_source`, `article_utm_medium`, `article_utm_campaign`, `article_utm_content`, and editorial `campaign`. Returning visits within seven days retain the original touch; expired attribution is removed. CTA internal UTMs do not overwrite the original article acquisition fields. Subsequent capture calls, including successful upload, carry the attribution. SDK opt-out suppresses capture and clears the stored attribution on the next capture attempt.

## Seven-day dashboard calculations

Filter `content_slug` to the guide and exclude internal/test traffic. Use a cohort whose full seven-day conversion window has elapsed.

1. Card CTR: distinct PostHog session IDs with `homepage_featured_card_click` / distinct session IDs with `homepage_featured_card_impression` in the same window. Use the session consistently on both sides.
2. Article CTA CTR: distinct IDs with `cta_clicked`, `cta_location=blog_guide` / distinct IDs with `article_impression` in the cohort. Require CTA after impression and within seven days.
3. Engaged median: left join impression visits to reading events by `article_visit_id`, take MAX(`engaged_seconds`) per visit, coalesce missing readings to zero, then calculate median. Background/idle time is excluded; checkpoints must not be summed.
4. Activation: distinct IDs with attributed `free_upload_completed` within seven days after the first article impression / unique distinct IDs with `article_impression`. Count each person once, not each upload attempt. Segment by retained acquisition fields and campaign.

Targets are experiments, not historical performance: after 500 unique article visitors, >=4% completion, >=6% article CTA CTR, >=180 seconds median engagement. Do not select a card CTR winner if downstream activation declines.

## Verification and publication

- `npx vitest run src/lib/career-guide*.test.ts` — eight content, attribution, consent and conversion tests.
- `npx vitest run scripts/blog-honesty-guard.test.mjs` — 272 tests passed (including imported guard suite).
- `node scripts/blog-honesty-guard.mjs src/content/blog/how-to-pivot-into-ai-career-without-starting-over-2026.mdx` — no findings.
- `npx tsc --noEmit`, targeted ESLint and `npm run build` pass.
- Start the production build on port 3132; `node scripts/career-guide-browser-check.mjs` checks all seven locales at 390px/1440px, rendered schemas and FAQ parity, canonical/indexability, CTA routes, sitemap/archive retention, keyboard activation, and one featured card. `GUIDE_TEST_BASE` can point at the deployed environment for the final production check.

## Release reconciliation (2026-12-16)

Reconciled the original task patch against main `94a6778ca44a8edf415fbe10de0e689b642051da` in an isolated directory. Unpublished sibling changes were excluded. Archive checks now reference an accounting guide already on main. The guide-specific Markdown link override preserves attributes on other links. JSON-LD escapes literal less-than characters, and featured impressions require at least 50% visibility.

The baseline career-quiz route exported three runtime constants unsupported by Next.js route validation. These have no external consumers; making them module-private preserves behavior and permits production build validation. Approved editorial copy and dates remain unchanged.
