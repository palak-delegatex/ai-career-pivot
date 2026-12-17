"use client";

import { useEffect } from "react";
import { trackArticleDepth } from "@/lib/tracking";

/** Measures visible article progress; the shared SDK retains its consent/opt-out controls. */
export default function ArticleDepthTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const article = document.getElementById("blog-article");
    if (!article) return;
    const reached = new Set<string>();
    const record = (milestone: "50_percent" | "day_7") => {
      if (reached.has(milestone) || document.visibilityState !== "visible") return;
      reached.add(milestone);
      trackArticleDepth({ blog_slug: slug, milestone });
    };
    const checkHalf = () => {
      const bounds = article.getBoundingClientRect();
      const midpoint = bounds.top + bounds.height / 2;
      if (midpoint >= 0 && midpoint <= window.innerHeight) record("50_percent");
    };
    const day7 = article.querySelector("#day-7");
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) record("day_7");
    });
    if (day7) observer.observe(day7);
    window.addEventListener("scroll", checkHalf, { passive: true });
    window.addEventListener("resize", checkHalf);
    document.addEventListener("visibilitychange", checkHalf);
    checkHalf();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", checkHalf);
      window.removeEventListener("resize", checkHalf);
      document.removeEventListener("visibilitychange", checkHalf);
    };
  }, [slug]);
  return null;
}
