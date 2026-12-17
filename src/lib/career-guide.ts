export const CAREER_GUIDE_SLUG = "how-to-pivot-into-ai-career-without-starting-over-2026";
export const CAREER_GUIDE_PATH = `/blog/${CAREER_GUIDE_SLUG}`;
export const GUIDE_CAMPAIGN = "ai_pivot_without_starting_over_2026";
export const GUIDE_ATTRIBUTION_KEY = "aic_career_guide_attribution";
export const GUIDE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export interface GuideAttribution {
  content_slug: string;
  article_visited_at: number;
  article_source: string;
  article_utm_source: string;
  article_utm_medium: string;
  article_utm_campaign: string;
  article_utm_content: string;
  campaign: string;
}

export function readGuideAttribution(now = Date.now()): GuideAttribution | undefined {
  if (typeof window === "undefined") return;
  try {
    const value = JSON.parse(localStorage.getItem(GUIDE_ATTRIBUTION_KEY) ?? "null");
    if (!value || value.content_slug !== CAREER_GUIDE_SLUG || !Number.isFinite(value.article_visited_at) ||
      now < value.article_visited_at || now - value.article_visited_at >= GUIDE_WINDOW_MS) {
      localStorage.removeItem(GUIDE_ATTRIBUTION_KEY);
      return;
    }
    return value;
  } catch { return; }
}

/** Called only through the consent-aware tracking wrapper. Fixed first-touch seven-day window. */
export function rememberGuideVisit(): GuideAttribution {
  const existing = readGuideAttribution();
  if (existing) return existing;
  const params = new URLSearchParams(window.location.search);
  let source = "direct";
  try { source = document.referrer ? new URL(document.referrer).hostname : "direct"; } catch { /* no referrer */ }
  const value: GuideAttribution = {
    content_slug: CAREER_GUIDE_SLUG,
    article_visited_at: Date.now(),
    article_source: source,
    article_utm_source: params.get("utm_source") ?? source,
    article_utm_medium: params.get("utm_medium") ?? "",
    article_utm_campaign: params.get("utm_campaign") ?? "",
    article_utm_content: params.get("utm_content") ?? "",
    campaign: GUIDE_CAMPAIGN,
  };
  try { localStorage.setItem(GUIDE_ATTRIBUTION_KEY, JSON.stringify(value)); } catch { /* Storage can be unavailable. */ }
  return value;
}
