// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CAREER_GUIDE_SLUG, GUIDE_ATTRIBUTION_KEY, GUIDE_WINDOW_MS, readGuideAttribution, rememberGuideVisit } from "./career-guide";

beforeEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
describe("guide attribution", () => {
  it("keeps the original visit through returns and expires after seven days", () => {
    vi.spyOn(Date, "now").mockReturnValue(1000);
    const first = rememberGuideVisit();
    expect(first.content_slug).toBe(CAREER_GUIDE_SLUG);
    vi.mocked(Date.now).mockReturnValue(2000);
    expect(rememberGuideVisit()).toEqual(first);
    expect(readGuideAttribution(1000 + GUIDE_WINDOW_MS - 1)).toEqual(first);
    expect(readGuideAttribution(1000 + GUIDE_WINDOW_MS)).toBeUndefined();
  });
  it("ignores malformed and future-dated storage", () => {
    localStorage.setItem(GUIDE_ATTRIBUTION_KEY, "broken");
    expect(readGuideAttribution()).toBeUndefined();
    localStorage.setItem(GUIDE_ATTRIBUTION_KEY, JSON.stringify({ content_slug: CAREER_GUIDE_SLUG, article_visited_at: Date.now() + 10000 }));
    expect(readGuideAttribution()).toBeUndefined();
  });
  it("continues without storage access", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(rememberGuideVisit().content_slug).toBe(CAREER_GUIDE_SLUG);
  });
});
