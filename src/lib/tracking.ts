import posthog from "posthog-js";
import { CAREER_GUIDE_SLUG, GUIDE_CAMPAIGN, GUIDE_ATTRIBUTION_KEY, readGuideAttribution, rememberGuideVisit } from "./career-guide";

function capture(event: string, properties?: Record<string, unknown>) {
  if (typeof window !== "undefined" && posthog.__loaded) {
    if (posthog.has_opted_out_capturing()) {
      try { localStorage.removeItem(GUIDE_ATTRIBUTION_KEY); } catch { /* unavailable storage */ }
      return;
    }
    posthog.capture(event, { ...readGuideAttribution(), ...properties });
  }
}

// A/B testing — returns the variant name for a PostHog feature flag, or the fallback if not loaded
export function getFeatureFlagVariant(flagKey: string, fallback = "control"): string {
  if (typeof window === "undefined" || !posthog.__loaded) return fallback;
  const variant = posthog.getFeatureFlag(flagKey);
  if (typeof variant === "string") return variant;
  if (variant === true) return "test";
  return fallback;
}

// `experiment_key` is the canonical, explicitly-named segmentation property for
// A/B events (AIC-740): it mirrors the PostHog feature-flag key so viewed/
// conversion events can be split by experiment once more than one is live. We
// keep the older `flag` property too for continuity with events already ingested.
export function trackExperimentViewed(props: { flag: string; variant: string; page: string }) {
  capture("experiment_viewed", { ...props, experiment_key: props.flag });
}

export function trackExperimentConversion(props: { flag: string; variant: string; event: string; page: string }) {
  capture("experiment_conversion", { ...props, experiment_key: props.flag });
}

// Onboarding funnel
export function trackOnboardingStarted(props: { has_resume: boolean; has_linkedin: boolean; has_website: boolean; has_location: boolean; has_circumstances: boolean }) {
  capture("onboarding_started", props);
}

export function trackOnboardingCompleted(props: { has_resume: boolean; has_linkedin: boolean; has_website: boolean; skills_count: number }) {
  capture("onboarding_completed", props);
}

export function trackOnboardingError(props: { error: string; stage: string }) {
  capture("onboarding_error", props);
}

export function trackAiInsightsReceived(props: { insights_count: number }) {
  capture("ai_insights_received", props);
}

// Profile review
export function trackProfileReviewed() {
  capture("profile_reviewed");
}

export function trackPlanGenerationStarted(props: { current_title?: string; current_industry?: string; skills_count: number }) {
  capture("plan_generation_started", props);
}

export function trackPlanGenerationCompleted(props: { plans_count: number; has_report_id: boolean }) {
  capture("plan_generation_completed", props);
}

export function trackPlanGenerationError(props: { error: string }) {
  capture("plan_generation_error", props);
}

// Plan selection & PDF
export function trackPlanSelected(props: { plan_index: number; target_role: string; target_industry: string }) {
  capture("plan_selected", props);
}

export function trackPdfDownloadStarted(props: { source: "onboarding" | "report"; target_role?: string }) {
  capture("pdf_download_started", props);
}

export function trackPdfDownloadCompleted(props: { source: "onboarding" | "report"; target_role?: string }) {
  capture("pdf_download_completed", props);
}

export function trackPdfDownloadError(props: { source: "onboarding" | "report"; error: string }) {
  capture("pdf_download_error", props);
}

// Mid-funnel instrumentation (AIC-742) — the CTA-click → checkout_started leg
// was a black box: 6 cta_clicked but only 1 checkout_started in a week, with no
// events in between to locate the drop-off. These two events make that leg
// observable so the next PostHog review can see where CTA-clickers fall out.
//
// `source` records where the visitor arrived from (an internal path like "/" or
// "/onboarding/plan", or "external"/"direct") so drop-off can be attributed to a
// specific upstream CTA. All events fire client-side through the same anonymous
// distinct_id as cta_clicked / checkout_started, so the funnel stitches without
// any identify() call.
//
// Note: the pricing-page plan-engagement event is intentionally named
// `pricing_plan_selected`, NOT `plan_selected` — the latter already exists
// (trackPlanSelected) for pivot-plan picks on the free results page and carries
// a different shape (plan_index/target_role). Keeping them separate avoids
// mixing two unrelated series in one funnel step.
export function trackPricingViewed(props: { source: string }) {
  capture("pricing_viewed", props);
}

export function trackPricingPlanSelected(props: { plan: string; source: string }) {
  capture("pricing_plan_selected", props);
}

// Best-effort "where did this visitor come from" for mid-funnel events. Returns
// the internal pathname when the referrer is same-origin (which upstream CTA
// landed them here), "external" for off-site referrers, or "direct" when there
// is no referrer. Safe to call during render/effects — guards on window.
export function pageSource(): string {
  if (typeof document === "undefined") return "direct";
  const ref = document.referrer;
  if (!ref) return "direct";
  try {
    const url = new URL(ref);
    return url.origin === window.location.origin ? url.pathname : "external";
  } catch {
    return "direct";
  }
}

// Checkout funnel
export function trackCheckoutStarted(props: { plan: string; has_discount: boolean; cta_location?: string }) {
  capture("checkout_started", props);
}

export function trackCheckoutError(props: { plan: string; error: string; attempt?: number; retrying?: boolean }) {
  capture("checkout_error", props);
}

// The PostHog browser distinct id, so server-side events (the authoritative
// Stripe webhook payment_verified — see api/webhook/stripe) can be attributed to
// the same person who fired checkout_started, keeping the funnel stitched.
// Returns undefined before the SDK loads; the server falls back to email then
// the Stripe session id.
export function getPosthogDistinctId(): string | undefined {
  if (typeof window === "undefined" || !posthog.__loaded) return undefined;
  return posthog.get_distinct_id();
}

// Fired client-side on the success page. The authoritative copy is emitted
// server-side from the Stripe webhook (source: "stripe_webhook"); this one
// (source: "client_success_page") is best-effort and drops silently on adblock,
// redirect failure, or tab-close-after-pay. Filter by `source` to avoid
// double-counting; the webhook copy is the reliable revenue signal.
export function trackPaymentVerified(props: { session_id: string }) {
  capture("payment_verified", { ...props, source: "client_success_page" });
}

export function trackPaymentVerificationFailed(props: { session_id: string }) {
  capture("payment_verification_failed", props);
}

// CTA clicks. `blog_slug` is set only for in-content blog CTAs (AIC-821) so the
// blog→/free (and blog→/pricing) intent leg is visible in the funnel and can be
// attributed per post; it is undefined for all other cta_clicked surfaces.
export function trackCtaClicked(props: { cta_text: string; cta_location: string; destination: string; blog_slug?: string }) {
  capture("cta_clicked", props);
}

// CTA hover intent
export function trackCtaHovered(props: { cta_text: string; cta_location: string }) {
  capture("cta_hovered", props);
}

// Internal-linking / related-posts module at the end of each blog post (AIC-1164).
// This is a TRAFFIC/reader-depth lever (pages/session), NOT a funnel step — it
// measures whether the end-of-article "Keep reading" grid keeps readers on the
// site. `source_slug` is the article the reader finished, `target_slug` the
// related post they clicked, and `position` (1-indexed) its slot in the grid so
// we can see whether the first card does the heavy lifting.
export function trackRelatedPostClicked(props: {
  source_slug: string;
  target_slug: string;
  position: number;
}) {
  capture("related_post_clicked", props);
}

// Scroll depth
export function trackScrollDepth(props: { depth_percent: number; section_visible: string }) {
  capture("scroll_depth", props);
}

// Preview flow
export function trackPreviewStarted(props: { current_role: string; target_role: string }) {
  capture("preview_started", props);
}

export function trackPreviewCompleted(props: { current_role: string; target_role: string; match_score: number }) {
  capture("preview_completed", props);
}

export function trackPreviewCtaClicked(props: { cta_location: string; destination: string }) {
  capture("preview_cta_clicked", props);
}

// Referral
export function trackReferralLinkCopied() {
  capture("referral_link_copied");
}

// AI feature showcase (pre-signup demo of plan generation / insights / PDF)
export function trackFeatureShowcaseViewed(props: { location: string }) {
  capture("feature_showcase_viewed", props);
}

export function trackFeatureShowcaseTabChanged(props: { tab: "plan" | "insights" | "pdf"; location: string }) {
  capture("feature_showcase_tab_changed", props);
}

export function trackFeatureShowcaseCtaClicked(props: { tab: "plan" | "insights" | "pdf"; location: string; destination: string }) {
  capture("feature_showcase_cta_clicked", props);
}

// Free tier conversion funnel
export function trackFreeSignup(props: { source: string }) {
  capture("free_signup", props);
}

// Canonical free→paid funnel — top of chain (AIC-785). These two events were the
// missing steps: /free (upload) fired nothing, and /free-results had no "viewed"
// signal, so the funnel could only be measured from upgrade_sheet_opened onward.
// The full ordered chain (dashboard 1809774) is:
//   free_upload_started → free_results_viewed → upgrade_sheet_opened →
//   pricing_viewed → checkout_started → payment_verified
// See marketing/analytics/aic-785-free-paid-funnel-taxonomy.md for the canonical
// definition. All events fire client-side on the same anonymous distinct_id, so
// the funnel stitches without an identify() call (payment_verified is stitched
// server-side via the Stripe webhook — see trackPaymentVerified).

// Fired when the visitor submits their resume on /free (the true top of the
// free→paid funnel). `has_file` is always true at submit today but is recorded
// so a future "started without a file" variant stays comparable.
export function trackFreeUploadStarted(props: { has_file: boolean }) {
  capture("free_upload_started", props);
}

// Fired once when /free-results successfully renders a snapshot. `path_count` and
// `top_match_score` let the CMO segment drop-off by snapshot quality (a weak top
// match may explain non-conversion independent of the funnel UX).
export function trackFreeResultsViewed(props: { path_count: number; top_match_score: number }) {
  capture("free_results_viewed", props);
}

// Time-to-first-value diagnostic (AIC-796). Fired once, the moment the streamed
// snapshot yields its first usable insight (a career path or profile summary) on
// /free — replacing the old blank 10-30s spinner with a live reveal. This is NOT
// a funnel step; `ms_to_first_insight` lets the CMO measure whether faster
// perceived time-to-value lifts the free_upload_started → free_results_viewed
// conversion on dashboard 1809774.
export function trackFreeSnapshotStreaming(props: { ms_to_first_insight: number }) {
  capture("free_snapshot_streaming", props);
}

// Deferred email capture on /free-results (AIC-618 D1 / AIC-776) — the user
// opts in to have their snapshot emailed AFTER seeing results.
export function trackFreeEmailCaptured(props: { source: string }) {
  capture("free_email_captured", props);
}

// Soft email-gate experiment (AIC-884 item 7). Tracks the impression, skip,
// and capture for the email-gate card. Source encodes the placement variant
// so PostHog can compare "bottom" vs "post_ats" conversion rates.
export function trackEmailGateShown(props: { placement: string }) {
  capture("email_gate_shown", props);
}
export function trackEmailGateSkipped(props: { placement: string }) {
  capture("email_gate_skipped", props);
}
export function trackEmailGateCaptured(props: { placement: string }) {
  capture("email_gate_captured", props);
}

// Standalone free-tool lead funnel (AIC-839, pairs with AIC-838). The tool→
// lead→report funnel is: cta_clicked (tool + source) → email_captured (tool +
// source). These mirror the blog `cta_clicked` instrumentation (PR #120) but
// carry `tool` (the slug: "ats-score", "linkedin-optimizer", …) and `source`
// (the placement within the tool, e.g. "results_footer") so each standalone
// tool's SEO-traffic → lead conversion is separately measurable. `cta_clicked`
// is intentionally the SAME event as the blog CTA leg so both surfaces share
// one funnel step; the extra `tool`/`source` props segment the tool traffic.
export function trackToolCtaClicked(props: { tool: string; source: string; cta_location: string; destination?: string }) {
  capture("cta_clicked", props);
}

export function trackToolEmailCaptured(props: { tool: string; source: string }) {
  capture("email_captured", props);
}

// ── Time-to-aha, landing → first value reveal (AIC-856) ──────────────────────
// The existing per-branch diagnostics (`ats_quickcheck_completed.ms_to_result`,
// `free_snapshot_streaming.ms_to_first_insight`) only time the network/LLM
// round-trip AFTER the user commits (Analyze / upload click). They do NOT
// capture the read-decide-paste time before that, so we can't answer the
// activation question the competitive scan raised: median seconds from /free
// LANDING → first value reveal. These two helpers close that gap with a single
// branch-agnostic `free_time_to_aha` event whose `seconds_to_aha` property is
// charted as a p50 on the funnel dashboard (1809774).
//
// Mechanism: markFreeLanding() stamps a first-touch timestamp in sessionStorage
// on /free mount (survives the quick-check→upload mode switch, which never
// unmounts the tab). Whichever reveal renders first — the quick-check locked
// score or the upload snapshot's first streamed insight — fires
// trackFreeTimeToAha(), which reads the stamp, computes elapsed, and self-guards
// so only the FIRST reveal per session counts as the aha. `aha_surface`
// segments the two entry paths.
const FREE_LANDING_TS_KEY = "free_landing_ts";
const FREE_AHA_FIRED_KEY = "free_aha_fired";

// Stamp the landing time once per session (first touch wins — a mode toggle or
// re-render must not reset the clock). Safe to call on every /free mount.
export function markFreeLanding() {
  if (typeof window === "undefined") return;
  try {
    if (!sessionStorage.getItem(FREE_LANDING_TS_KEY)) {
      sessionStorage.setItem(FREE_LANDING_TS_KEY, String(Date.now()));
    }
  } catch {
    /* sessionStorage may be unavailable (private mode) — non-fatal, we just
       can't measure time-to-aha for this visitor. */
  }
}

// Fire the single time-to-aha event at the FIRST value reveal. Idempotent per
// session via the fired-guard, so a quick-check reveal followed by an upload
// reveal reports only the earliest (correct) aha. `ms_to_aha`/`seconds_to_aha`
// are null when the landing stamp is missing (blocked storage) or the elapsed
// is implausible (negative / >30min stale), keeping the p50 clean without
// dropping the event count.
export function trackFreeTimeToAha(props: {
  aha_surface: "quickcheck_locked_score" | "upload_snapshot";
}) {
  if (typeof window === "undefined") return;
  let firedAlready = false;
  let ms: number | null = null;
  try {
    firedAlready = sessionStorage.getItem(FREE_AHA_FIRED_KEY) === "1";
    const landedRaw = sessionStorage.getItem(FREE_LANDING_TS_KEY);
    if (landedRaw) {
      const elapsed = Date.now() - Number(landedRaw);
      if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= 30 * 60 * 1000) {
        ms = elapsed;
      }
    }
    sessionStorage.setItem(FREE_AHA_FIRED_KEY, "1");
  } catch {
    /* storage blocked — fall through and still fire once (firedAlready stays
       false), just without timing. */
  }
  if (firedAlready) return;
  capture("free_time_to_aha", {
    ...props,
    ms_to_aha: ms,
    seconds_to_aha: ms == null ? null : Math.round(ms / 1000),
  });
}

// ── Anonymous ATS quick-check (AIC-830 / AIC-825 Path A) ─────────────────────
// The zero-upload "taste" that sits above the existing upload funnel: a
// logged-out visitor pastes a job posting and gets role + top skills + a LOCKED
// match score. These three events measure the new activation entry path and its
// hand-off into the existing free_upload_started → free_results_viewed funnel.

// Fired at paste-submit intent, before the network round-trip, so it counts
// everyone who committed to a quick-check regardless of a slow/failed analysis.
export function trackAtsQuickcheckStarted(props: { source: "free_page" | "landing" }) {
  capture("ats_quickcheck_started", props);
}

// Fired once the quick-check result renders. `ms_to_result` is the perceived
// time-to-value; `role_extracted`/`skill_count` let the CMO segment by quality.
export function trackAtsQuickcheckCompleted(props: {
  role_extracted: string;
  skill_count: number;
  ms_to_result: number;
}) {
  capture("ats_quickcheck_completed", props);
}

// Fired when the user clicks "upload resume" from the quick-check result — the
// bridge event from the zero-upload taste into the existing upload flow.
export function trackAtsQuickcheckToUpload(props: { role: string }) {
  capture("ats_quickcheck_to_upload", props);
}

// ── Conversion surfaces (AIC-879 / design AIC-873, engines AIC-874) ───────────

// Locked paid-report preview mounted on /free-results. `unlocked` mirrors the
// server entitlement flag so we can split viewers who already paid.
export function trackLockedReportPreviewViewed(props: { unlocked: boolean; section_count: number }) {
  capture("locked_report_preview_viewed", props);
}

// Gamified ATS score surfaced on /free-results (fired once on mount).
export function trackAtsScoreViewed(props: { score: number; target_role: string }) {
  capture("ats_score_viewed", props);
}

// A fix-this checklist item toggled. `new_score` is the recomputed live score so
// the engagement loop can be analyzed (which fixes move users, how far they get).
export function trackAtsFixToggled(props: {
  fix_id: string;
  category: string;
  points: number;
  new_score: number;
  checked: boolean;
}) {
  capture("ats_fix_toggled", props);
}

// Score crossed a band threshold (60 / 80 / 100) during the check-off loop.
export function trackAtsScoreMilestone(props: { band: string; score: number }) {
  capture("ats_score_milestone", props);
}

// The live ATS score CLIMBED because a user applied a fix (AIC-884 item 1). This
// is the measurement backbone for the whole gamification loop — it lets us prove
// the live-climbing-score UX lifts free→paid against `payment_verified`. Fired
// only on an upward transition (a checked fix), unlike the bidirectional
// `ats_fix_toggled`. Contract agreed with the Chief Designer: { from, to, delta,
// trigger } — do not rename without updating the Designer's dependent surface.
export function trackAtsScoreClimbed(props: { from: number; to: number; delta: number; trigger: string }) {
  capture("ats_score_climbed", props);
}

// Honest, DB-sourced social-proof signal rendered (AIC-874 /api/proof-signal).
// `kind: "capability"` = below-floor fallback to a non-outcome capability signal.
export function trackHonestProofShown(props: { kind: "weekly" | "total" | "capability"; value?: number }) {
  capture("honest_proof_shown", props);
}

// ── 30-second career quiz (AIC-833 / AIC-825 Path B) ─────────────────────────
// The second zero-signup entry path: a logged-out visitor answers 4 questions
// (role / experience / interests / timeline) and gets an AI-adjacent role match
// with a LOCKED score, then bridges into the free-upload flow. Mirrors the
// ats_quickcheck_* trio so the CMO can compare the two activation entry paths.

// Fired when the quiz first loads (at intent), so it counts everyone who landed
// on the quiz regardless of whether they finish all 4 questions.
export function trackCareerQuizStarted(props: { source: string }) {
  capture("career_quiz_started", props);
}

// Fired when the result card renders. current_role/timeline/interests let the
// CMO segment matches by audience and see which inputs drive which roles.
export function trackCareerQuizCompleted(props: {
  current_role: string;
  timeline: string;
  interests: string[];
}) {
  capture("career_quiz_completed", props);
}

// Fired when the user clicks the "get your full roadmap" CTA from the result —
// the bridge event from the quiz taste into the existing upload/pricing flow.
export function trackCareerQuizToFree(props: { matched_role: string }) {
  capture("career_quiz_to_free", props);
}

// Upgrade comparison sheet (AIC-618 D3 / AIC-777) — the personalized free-vs-paid
// comparison drawer opened from the /free-results contextual prompts + upsell CTA.
// `source` records which surface opened it (e.g. "prompt_paths", "prompt_salary",
// "cta_full_report") so the CMO can see which unlock hook drives the most
// comparison views and — via the CTA event → checkout_started leg — conversions.
export function trackUpgradeSheetOpened(props: { source: string; target_role?: string }) {
  capture("upgrade_sheet_opened", props);
}

export function trackUpgradeSheetCtaClicked(props: { source: string; plan: string; target_role?: string }) {
  capture("upgrade_sheet_cta_clicked", props);
}

// Guided tour / coach-marks
export function trackTourStarted(props: { tour_id: string; total_steps: number }) {
  capture("tour_started", props);
}

export function trackTourStepViewed(props: { tour_id: string; step_index: number; step_title: string }) {
  capture("tour_step_viewed", props);
}

export function trackTourCompleted(props: { tour_id: string; total_steps: number }) {
  capture("tour_completed", props);
}

export function trackTourDismissed(props: { tour_id: string; step_index: number }) {
  capture("tour_dismissed", props);
}

// Share loop (AIC-688 / AIC-909) — measure viral coefficient + channel
// attribution. PostHog's SDK auto-attaches utm_* params to the manual $pageview
// events we fire (see instrumentation-client.ts), so landing attribution needs
// no extra event. These track the outbound share side of the loop.
//
// Prop shapes are the documented AIC-909 spec: content_share_clicked carries
// { content_slug, share_channel, page }; assessment_shared carries
// { share_channel, result_variant?, score? }. These events had never fired
// before AIC-909 verification, so there is no historical taxonomy to preserve —
// the shapes below are canonical.
export type ShareChannel = "linkedin" | "x" | "copy_link" | "native" | "other";

export function trackContentShareClicked(props: {
  share_channel: ShareChannel;
  content_slug: string;
  page: string;
}) {
  capture("content_share_clicked", props);
}

export function trackAssessmentShared(props: {
  share_channel: ShareChannel;
  result_variant?: string;
  score?: number;
}) {
  capture("assessment_shared", props);
}

// ── AI Career Pivot Readiness Assessment (AIC-1233 / design AIC-1200) ─────────
// Free top-of-funnel discovery tool at /readiness. Distinct from the /quiz
// role-matcher (AIC-833): this measures "am I ready to pivot?" across four
// dimensions. No email gate / login / upsell on the result — pure discovery, so
// these events measure reach + the share loop, NOT funnel conversion.
export function trackReadinessStarted(props: { source: string }) {
  capture("readiness_assessment_started", props);
}

export function trackReadinessStep(props: {
  step: number;
  question_id: string;
  answer_value: string;
}) {
  capture("readiness_assessment_step", props);
}

export function trackReadinessCompleted(props: {
  score: number;
  tier: string;
  dimensions: Record<string, number>;
}) {
  capture("readiness_assessment_completed", props);
}

export function trackReadinessShared(props: {
  channel: "linkedin" | "x" | "copy";
  score: number;
  tier: string;
}) {
  capture("readiness_result_shared", props);
}

export function trackReadinessCtaClicked(props: {
  cta_target: "free" | "quiz";
  score: number;
}) {
  capture("readiness_cta_clicked", props);
}

// ── AI Career Pivot Matcher (AIC-1240, competitive cycle c21) ────────────────
// Free discovery tool at /pivot-matcher — visitor picks their field + strengths
// and gets a ranked list of AI-adjacent target roles. Like /readiness, this is
// pure top-of-funnel discovery (no email gate / paywall on the result), so these
// events measure reach + which target roles resonate, NOT funnel conversion.
export function trackPivotMatcherStarted(props: { source: string }) {
  capture("pivot_matcher_started", props);
}

export function trackPivotMatcherCompleted(props: {
  field: string;
  skills: string[];
  top_role: string;
  top_fit: number;
}) {
  capture("pivot_matcher_completed", props);
}

export function trackPivotMatcherRoleExpanded(props: {
  role_id: string;
  rank: number;
  fit: number;
}) {
  capture("pivot_matcher_role_expanded", props);
}

export function trackPivotMatcherCtaClicked(props: {
  cta_target: "free" | "quiz" | "readiness";
  top_role: string;
}) {
  capture("pivot_matcher_cta_clicked", props);
}

// ── "State of AI Career Pivots 2026" data page (AIC-1233 / design AIC-1234) ───
// Citable, quotable GEO data page. These events measure reach + the citation /
// share loop (copy-quote and per-stat shares seed AI-citation + social links).
// Free discovery only — no funnel/conversion semantics here.
export function trackDataPageViewed(props: {
  page_url: string;
  section_count: number;
  stat_count: number;
}) {
  capture("data_page_viewed", props);
}

export function trackDataStatCopied(props: {
  stat_anchor: string;
  stat_value: string;
  stat_label: string;
  section?: string;
}) {
  capture("data_stat_copied", props);
}

export function trackDataStatShared(props: {
  stat_anchor: string;
  stat_value: string;
  channel: "linkedin" | "x" | "copy_link";
  section?: string;
}) {
  capture("data_stat_shared", props);
}

export function trackDataCitationCopied(props: { citation_text: string }) {
  capture("data_citation_copied", props);
}

// Live JD-targeted ATS match scoring (resume tailor) — AIC-735
export function trackLiveMatchScoreUpdated(props: {
  score: number;
  matched: number;
  missing: number;
}) {
  capture("live_match_score_updated", props);
}

export function trackLiveMatchSuggestionInserted(props: {
  keyword: string;
  section: "skills" | "experience" | "summary";
}) {
  capture("live_match_suggestion_inserted", props);
}

// Extension adoption campaign (AIC-758 / AIC-389) — dashboard promo banner.
// These extend the AIC-747 install → first-capture → web-signup funnel with the
// in-app promotion surface. The CTA carries utm_medium=banner so PostHog can
// split install attribution between the banner and the email drip.
export function trackExtBannerShown(props: { detection: "not-installed" | "unknown" }) {
  capture("ext_banner_shown", props);
}

export function trackExtBannerDismissed() {
  capture("ext_banner_dismissed");
}

export function trackExtBannerCtaClicked(props: { cta: "primary" | "secondary" }) {
  capture("ext_banner_cta_clicked", props);
}

// Warm-Intro / Insider Connections (AIC-769) — surface a known contact + drafted
// referral ask per tracked job, gated behind paid to drive free→paid conversion.
// Funnel (dashboard 1809774): surface_shown → teaser_viewed → reveal_clicked →
// paywall_hit → (payment_verified) → unlock. `top_tier` lets CMO segment lift by
// connection strength.
export function trackWarmIntroSurfaceShown(props: {
  connection_count: number;
  has_connections: boolean;
  paid: boolean;
}) {
  capture("warm_intro_surface_shown", props);
}

export function trackWarmIntroTeaserViewed(props: {
  connection_count: number;
  top_tier: string | null;
}) {
  capture("warm_intro_teaser_viewed", props);
}

export function trackWarmIntroRevealClicked(props: { connection_count: number }) {
  capture("warm_intro_reveal_clicked", props);
}

export function trackWarmIntroPaywallHit(props: { connection_count: number }) {
  capture("warm_intro_paywall_hit", props);
}

export function trackWarmIntroUnlock(props: {
  connection_count: number;
  drafted: boolean;
}) {
  capture("warm_intro_unlock", props);
}

// Warm-Intro reveal section taxonomy (AIC-772) — the sidebar reveal/paywall UX
// in JobDetailView. These carry `company` + `job_id` so the CMO can attribute
// the funnel per tracked job (dashboard 1809774). A `surface: "sidebar"` tag
// keeps them separable from the older Insider-Connections tab events above.
type WarmIntroCtx = { company: string; job_id: string };

export function trackWarmIntroScanned(
  props: WarmIntroCtx & { result: "found" | "not_found"; scan_duration_ms: number },
) {
  capture("warm_intro_scanned", { ...props, surface: "sidebar" });
}

export function trackWarmIntroTeaserSeen(
  props: WarmIntroCtx & { connection_degree: number; confidence_score: number },
) {
  capture("warm_intro_teaser_viewed", { ...props, surface: "sidebar" });
}

export function trackWarmIntroUpgradeClicked(
  props: WarmIntroCtx & { connection_degree: number; confidence_score: number },
) {
  capture("warm_intro_upgrade_clicked", { ...props, surface: "sidebar" });
}

export function trackWarmIntroRevealed(props: WarmIntroCtx & { contact_name: string }) {
  capture("warm_intro_revealed", { ...props, surface: "sidebar" });
}

export function trackWarmIntroCopied(props: WarmIntroCtx & { channel: "clipboard" }) {
  capture("warm_intro_copied", { ...props, surface: "sidebar" });
}

export function trackWarmIntroSent(props: WarmIntroCtx & { channel: "linkedin" | "email" }) {
  capture("warm_intro_sent", { ...props, surface: "sidebar" });
}

export function trackWarmIntroEdited(props: WarmIntroCtx) {
  capture("warm_intro_edited", { ...props, surface: "sidebar" });
}

export function trackWarmIntroShareOpened(props: WarmIntroCtx) {
  capture("warm_intro_share_opened", { ...props, surface: "sidebar" });
}

export function trackWarmIntroShared(
  props: WarmIntroCtx & { channel: "linkedin" | "x" | "copy" },
) {
  capture("warm_intro_shared", { ...props, surface: "sidebar" });
}

export function trackWarmIntroImportNudge(props: WarmIntroCtx) {
  capture("warm_intro_import_nudge_clicked", { ...props, surface: "sidebar" });
}

// Mock-interview delivery analytics (AIC-828) — fired when a completed session's
// scorecard is persisted, so we can measure repeat practice (the retention loop).
export function trackMockSessionSaved(props: {
  target_role: string;
  input_mode: "text" | "voice";
  questions_answered: number;
  overall_score: number | null;
  jd_fit_score: number | null;
  session_index: number;
}) {
  capture("mock_session_saved", props);
}

// Feedback-consent capture (AIC-893) — the honest social-proof program's
// leading indicator. `consent_prompt_shown` fires when the opt-in prompt is
// rendered; `consent_submitted` records the choice. Opt-in rate =
// count(consent_submitted where choice != 'declined') / count(consent_prompt_shown)
// (CEO target ≥30% of completers).
export function trackConsentPromptShown(props: { source: string }) {
  capture("consent_prompt_shown", props);
}

export function trackConsentSubmitted(props: {
  source: string;
  choice: "named" | "anonymous" | "declined";
}) {
  capture("consent_submitted", { ...props, opted_in: props.choice !== "declined" });
}



export function trackGuideEvent(event: "homepage_featured_card_impression" | "homepage_featured_card_click" | "article_engaged_reading", props?: Record<string, unknown>) {
  capture(event, { content_slug: CAREER_GUIDE_SLUG, campaign: GUIDE_CAMPAIGN, ...props });
}

export function trackGuideImpression(visitId: string) {
  if (typeof window === "undefined" || !posthog.__loaded || posthog.has_opted_out_capturing()) return;
  capture("article_impression", { ...rememberGuideVisit(), article_visit_id: visitId });
}

export function trackFreeUploadCompleted() {
  capture("free_upload_completed");
}
