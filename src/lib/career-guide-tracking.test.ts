// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
const sdk = vi.hoisted(() => ({ __loaded: true, capture: vi.fn(), has_opted_out_capturing: vi.fn(() => false) }));
vi.mock("posthog-js", () => ({ default: sdk }));
import { trackGuideImpression, trackFreeUploadCompleted, trackCtaClicked } from "./tracking";
import { CAREER_GUIDE_SLUG, GUIDE_ATTRIBUTION_KEY, GUIDE_WINDOW_MS } from "./career-guide";
beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); sdk.has_opted_out_capturing.mockReturnValue(false); vi.useRealTimers(); });
it("carries article source and campaign from impression through CTA and successful upload", () => {
  trackGuideImpression("visit-one");
  trackCtaClicked({ cta_text: "Map my transferable skills", cta_location: "blog_guide", destination: "/free", blog_slug: CAREER_GUIDE_SLUG });
  trackFreeUploadCompleted();
  expect(sdk.capture).toHaveBeenNthCalledWith(1, "article_impression", expect.objectContaining({ content_slug: CAREER_GUIDE_SLUG, article_visit_id: "visit-one" }));
  expect(sdk.capture).toHaveBeenNthCalledWith(2, "cta_clicked", expect.objectContaining({ content_slug: CAREER_GUIDE_SLUG, article_source: "direct" }));
  expect(sdk.capture).toHaveBeenNthCalledWith(3, "free_upload_completed", expect.objectContaining({ content_slug: CAREER_GUIDE_SLUG, campaign: "ai_pivot_without_starting_over_2026" }));
});
it("does not attribute unrelated or expired uploads", () => {
  trackFreeUploadCompleted();
  expect(sdk.capture).toHaveBeenLastCalledWith("free_upload_completed", {});
  trackGuideImpression("visit-one");
  vi.useFakeTimers(); vi.setSystemTime(Date.now() + GUIDE_WINDOW_MS);
  trackFreeUploadCompleted();
  expect(sdk.capture).toHaveBeenLastCalledWith("free_upload_completed", {});
});
it("honors SDK opt-out without writing attribution", () => {
  sdk.has_opted_out_capturing.mockReturnValue(true);
  trackGuideImpression("private-visit"); trackFreeUploadCompleted();
  expect(sdk.capture).not.toHaveBeenCalled();
  expect(localStorage.getItem(GUIDE_ATTRIBUTION_KEY)).toBeNull();
});
