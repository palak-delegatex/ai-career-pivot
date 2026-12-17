"use client";

import { useEffect } from "react";
import { trackGuideEvent, trackGuideImpression } from "@/lib/tracking";

/** Cumulative foreground, non-idle seconds per visit; never sum the checkpoints. */
export default function GuideReadingTracker() {
  useEffect(() => {
    const visitId = crypto.randomUUID();
    let lastTick = performance.now();
    let lastActive = lastTick;
    let engagedMs = 0;
    let lastReported = -1;
    trackGuideImpression(visitId);
    const tick = () => {
      const now = performance.now();
      if (document.visibilityState === "visible" && document.hasFocus() && lastTick - lastActive < 60_000) {
        engagedMs += Math.min(now - lastTick, 5_000, Math.max(0, lastActive + 60_000 - lastTick));
      }
      lastTick = now;
    };
    const report = () => {
      tick();
      const seconds = Math.floor(engagedMs / 1000);
      if (seconds === lastReported) return;
      lastReported = seconds;
      trackGuideEvent("article_engaged_reading", { article_visit_id: visitId, engaged_seconds: seconds });
    };
    const activity = () => { tick(); lastActive = performance.now(); };
    const visibility = () => { report(); lastTick = performance.now(); if (document.visibilityState === "visible") lastActive = lastTick; };
    const timer = window.setInterval(tick, 1000);
    const checkpoint = window.setInterval(report, 15_000);
    const events = ["scroll", "pointerdown", "keydown", "touchstart"];
    events.forEach((event) => window.addEventListener(event, activity, { passive: true }));
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", report);
    window.addEventListener("blur", report);
    return () => {
      report(); clearInterval(timer); clearInterval(checkpoint);
      events.forEach((event) => window.removeEventListener(event, activity));
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", report);
      window.removeEventListener("blur", report);
    };
  }, []);
  return null;
}
