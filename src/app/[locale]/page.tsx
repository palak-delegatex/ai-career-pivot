import type { Metadata } from "next";
import { getAllPosts } from "@/lib/blog";
import HomeClient from "./HomeClient";
import { organizationSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "AICareerPivot — Your AI-Powered Career Transition Strategist",
  description:
    "AICareerPivot builds personalized career transition roadmaps by analyzing your skills, financial situation, and family constraints. Get a custom 6-month, 1-year, and 2-year career pivot plan.",
  alternates: {
    canonical: "https://ai-career-pivot.com",
  },
  openGraph: {
    url: "https://ai-career-pivot.com",
    title: "AICareerPivot — Your AI-Powered Career Transition Strategist",
    description:
      "Personalized AI-powered career pivot roadmaps for professionals who need to account for skills, finances, and family constraints.",
    images: [{ url: "https://ai-career-pivot.com/og-home.png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AICareerPivot — Your AI-Powered Career Transition Strategist",
    description:
      "Personalized AI-powered career pivot roadmaps for professionals who need to account for skills, finances, and family constraints.",
    images: ["https://ai-career-pivot.com/og-home.png"],
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "AICareerPivot",
  url: "https://ai-career-pivot.com",
  description:
    "Personalized career transition roadmaps powered by AI. Analyzes your skills, finances, and constraints to build actionable pivot plans.",
  dateModified: "2026-06-12",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://ai-career-pivot.com/blog?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

export default function Page() {
  // Editorial pin: retain until at least 24 hours after production publication.
  const posts = getAllPosts();
  const featured = posts.find((post) => post.slug === "ai-skills-confidence-gap-prove-you-can-use-ai-2026");
  const recentPosts = featured ? [featured] : posts.slice(0, 1);
  const orgSchema = organizationSchema();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([orgSchema, websiteSchema]),
        }}
      />
      <HomeClient recentPosts={recentPosts} />
    </>
  );
}
