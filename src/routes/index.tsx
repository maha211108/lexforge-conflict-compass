import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  FileCheck2,
  GitCompareArrows,
  Network,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LexForgeLogo } from "@/components/LexForgeLogo";
import { LexForgeDisclaimerCard, MandatoryRightsBadge } from "@/components/DisclaimerBanner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LexForge — Cross-Jurisdictional Regulatory Conflict Resolver" },
      {
        name: "description",
        content:
          "Resolve Regulatory Conflicts. Engineer Global Compliance. Ground every legal claim in verifiable statutory text from your configured legal corpus.",
      },
      { property: "og:title", content: "LexForge — Cross-Jurisdictional Regulatory Conflict Resolver" },
      {
        property: "og:description",
        content:
          "Enterprise legal-tech platform for multi-agent conflict detection, deterministic citation verification, React Flow compliance architectures, and amendment simulation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

const CAPABILITIES = [
  {
    icon: BookOpen,
    title: "Evidence-Grounded Corpus",
    description:
      "Ingest PDF, DOCX, TXT, and CSV statutes with automatic section detection, verbatim text preservation, and PostgreSQL full-text retrieval.",
  },
  {
    icon: FileCheck2,
    title: "Programmatic Citation Verification",
    description:
      "Every statutory quotation is verified deterministically against stored corpus text. Unverified claims and altered quotes are rejected automatically.",
  },
  {
    icon: Scale,
    title: "Formal 22-Field Conflict Matrix",
    description:
      "Separates genuine direct legal conflicts from conditional tensions and compatible obligations, displaying exact statutory text side by side.",
  },
  {
    icon: Network,
    title: "Interactive Architecture Studio",
    description:
      "Generates versioned React Flow compliance topologies mapping regional storage, cross-border gateways, and erasure controls to verified evidence IDs.",
  },
  {
    icon: Cpu,
    title: "8-Agent Modular Engine",
    description:
      "Eight transparent server-side agents execute product profiling, corpus research, conflict detection, architecture, policy, verification, and change monitoring.",
  },
  {
    icon: GitCompareArrows,
    title: "Regulatory Amendment Simulator",
    description:
      "Test hypothetical statutory amendments without altering original laws, recalculating conflicts, risk indicators, architecture controls, and policies.",
  },
];

function LandingPage() {
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setSignedInEmail(data.user?.email ?? null);
    });
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <LexForgeLogo />
          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <MandatoryRightsBadge />
            </div>
            {signedInEmail ? (
              <Button asChild size="sm">
                <Link to="/dashboard">
                  Open Workspace
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link to="/auth">
                  Sign In / Launch
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="lexforge-grid-bg relative overflow-hidden border-b border-border/60">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
            <div className="max-w-4xl">
              <p className="font-mono text-xs font-medium tracking-widest text-cyan uppercase">
                CROSS-JURISDICTIONAL REGULATORY CONFLICT RESOLVER
              </p>
              <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
                Resolve Regulatory Conflicts.{" "}
                <span className="lexforge-gradient-text">Engineer Global Compliance.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Investigate overlapping obligations across the EU, India, United States, United Kingdom,
                and Singapore. Every claim is deterministically verified against your statutory corpus —
                fabricated legal citations are strictly prohibited.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="font-medium">
                  <Link to={signedInEmail ? "/dashboard" : "/auth"}>
                    {signedInEmail ? "Enter Command Center" : "Launch LexForge Platform"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                {!signedInEmail && (
                  <Button asChild variant="outline" size="lg">
                    <Link to="/auth" search={{ mode: "signup" }}>
                      Create Workspace Account
                    </Link>
                  </Button>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 text-status-verified">
                  <ShieldCheck className="h-4 w-4" /> Zero Fabricated Citations
                </span>
                <span>8-Agent Server Pipeline</span>
                <span>18-Section Policy Specifications</span>
                <span>Non-Waivable Rights Protection</span>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-semibold text-foreground">
                Integrated Compliance Engineering Architecture
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Every module connects to persistent storage, deterministic citation verification, and versioned audit history.
              </p>
            </div>
            <MandatoryRightsBadge />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/60"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/15 text-cyan">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-foreground">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {cap.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <LexForgeDisclaimerCard />
        </section>
      </main>
    </div>
  );
}
