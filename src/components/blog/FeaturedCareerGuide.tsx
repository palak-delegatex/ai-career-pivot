"use client";

import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { CAREER_GUIDE_PATH } from "@/lib/career-guide";
import { trackGuideEvent } from "@/lib/tracking";

export default function FeaturedCareerGuide() {
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    let recorded = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!recorded && entry.isIntersecting && entry.intersectionRatio >= 0.5 && document.visibilityState === "visible") {
        recorded = true;
        trackGuideEvent("homepage_featured_card_impression");
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    if (card.current) observer.observe(card.current);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={card} lang="en" aria-label="Featured career guide" className="px-6 py-12 border-t border-slate-800/60">
      <div className="max-w-4xl mx-auto">
        <Link href={CAREER_GUIDE_PATH} onClick={() => trackGuideEvent("homepage_featured_card_click")}
          className="group block bg-slate-900/60 border border-slate-800 hover:border-teal-800/60 rounded-2xl p-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400">
          <p className="text-teal-400 text-xs mb-3">2026 CAREER GUIDE</p>
          <h2 className="text-white font-bold text-2xl leading-snug mb-3 group-hover:text-teal-300">How to pivot into an AI career—without starting over</h2>
          <p className="text-slate-400 text-sm leading-relaxed">Map the experience you already have to a credible AI role, then build one proof project in 30 days.</p>
          <span className="inline-block mt-4 font-semibold text-teal-400">Read the guide</span>
        </Link>
      </div>
    </section>
  );
}
