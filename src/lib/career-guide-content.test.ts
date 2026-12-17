import { describe, expect, it } from "vitest";
import { getPost, getAllSlugs } from "./blog";
import { CAREER_GUIDE_SLUG } from "./career-guide";

describe("approved career guide", () => {
  it("retains publication dates, approved metadata, visible FAQs and crawlable links", () => {
    const post = getPost(CAREER_GUIDE_SLUG)!;
    expect(post.title).toBe("How to Pivot Into an AI Career in 2026 Without Starting Over");
    expect(post.description).toBe("Turn your existing experience into an AI career. Use this practical role map, proof-project framework, and 30-day plan to choose your next move.");
    expect(post.date).toBe("2026-10-13");
    expect(post.lastModified).toBe(post.date);
    expect(post.reviewed).toBe("2026-10-13");
    expect(post.faqInContent).toBe(true);
    expect(post.faq).toHaveLength(5);
    for (const faq of post.faq!) {
      expect(post.content).toContain(`### ${faq.question}`);
      expect(post.content).toContain(faq.answer);
    }
    expect(post.content).toContain("/free?utm_source=blog&utm_medium=organic&utm_campaign=ai_pivot_without_starting_over_2026");
    expect(post.content).toContain("## Sources and methodology");
    expect(post.content).toContain("https://www.pwc.com/");
    expect(post.content).not.toContain("Publishing and distribution brief");
  });
  it("retains earlier guides in the archive", () => {
    const slugs = getAllSlugs();
    expect(slugs).toContain(CAREER_GUIDE_SLUG);
    expect(slugs).toContain("how-to-pivot-from-accounting-to-ai-2026");
  });
});
