import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Activity,
  AlertOctagon,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  GitCompareArrows,
  Loader2,
  PlusCircle,
  Scale,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LexForgeDisclaimerCard, MandatoryRightsBadge } from "@/components/DisclaimerBanner";
import { getDashboardDataFn, loadDemoWorkspaceFn } from "@/lib/lexforge/server-analysis.functions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Overview Command Center — LexForge" },
      { name: "description", content: "Database-driven regulatory intelligence command center for LexForge." },
      { property: "og:title", content: "Overview Command Center — LexForge" },
      { property: "og:description", content: "Monitor analyses, verified statutory provisions, conflicts, and simulated amendments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

const SEVERITY_COLORS: Record<string, string> = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#22d3ee",
  "No Established Conflict": "#64748b",
};

function DashboardPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [loadingDemo, setLoadingDemo] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["lexforge-dashboard"],
    queryFn: () => getDashboardDataFn(),
  });

  async function handleLoadDemo() {
    setLoadingDemo(true);
    try {
      const res = await loadDemoWorkspaceFn();
      await queryClient.invalidateQueries();
      toast.success(
        res.already_loaded
          ? "Interactive Demo workspace is already loaded."
          : `Loaded ${res.documents_created} demo statutory documents and executed full 8-agent analysis.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load interactive demo.");
    } finally {
      setLoadingDemo(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-cyan" />
        <span>Loading regulatory intelligence command center...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-status-critical/50 bg-status-critical/10 p-5 text-sm text-status-critical">
        Failed to load dashboard metrics: {error instanceof Error ? error.message : "Unknown error"}
      </div>
    );
  }

  const m = data.metrics;
  const isEmpty = m.total_analyses === 0 && m.uploaded_documents === 0;

  const kpiCards = [
    { label: "Total Analyses", value: m.total_analyses, icon: Activity, accent: "text-cyan" },
    { label: "Uploaded Regulatory Docs", value: m.uploaded_documents, icon: BookOpen, accent: "text-primary" },
    { label: "Active Frameworks", value: m.active_frameworks, icon: FileCheck2, accent: "text-violet" },
    { label: "Detected Conflicts", value: m.detected_conflicts, icon: Scale, accent: "text-status-warning" },
    { label: "Critical Unresolved", value: m.critical_unresolved_conflicts, icon: AlertOctagon, accent: "text-status-critical" },
    { label: "Verified Provisions", value: m.verified_provisions, icon: CheckCircle2, accent: "text-status-verified" },
    { label: "Pending Requirements", value: m.pending_compliance_requirements, icon: FileCheck2, accent: "text-status-warning" },
    { label: "Simulated Amendments", value: m.simulated_amendments, icon: GitCompareArrows, accent: "text-cyan" },
    {
      label: "Compliance Readiness",
      value: m.total_analyses > 0 ? `${m.overall_compliance_readiness}%` : "—",
      icon: Sparkles,
      accent: "text-status-verified",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-5 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-foreground">
              Regulatory Intelligence Command Center
            </h1>
            {m.has_demo_data && (
              <Badge variant="outline" className="border-cyan/45 font-mono text-[10px] text-cyan">
                INCLUDES DEMO CORPUS DATA
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            All statistics reflect actual database records stored in your LexForge workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm">
            <Link to="/new-analysis">
              <PlusCircle className="mr-1.5 h-4 w-4" />
              Start New Analysis
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/corpus">
              <Upload className="mr-1.5 h-4 w-4" />
              Upload Legal Document
            </Link>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleLoadDemo()} disabled={loadingDemo}>
            {loadingDemo ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 h-4 w-4 text-cyan" />
            )}
            Load Interactive Demo
          </Button>
        </div>
      </div>

      {/* Prominent Legal Disclaimer + Mandatory Rights Status */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <MandatoryRightsBadge />
          <span className="font-mono text-xs text-muted-foreground">
            Data Provenance: {m.has_authentic_documents ? "Authentic Documents Present" : "No Authentic Uploads Yet"}
            {m.has_demo_data ? " · Demo Dataset Loaded" : ""}
          </span>
        </div>
        <LexForgeDisclaimerCard />
      </div>

      {/* 9 Database-Driven KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.accent}`} />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-foreground">{card.value}</p>
            </div>
          );
        })}
      </div>

      {isEmpty ? (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-10 text-center">
          <Scale className="mx-auto h-10 w-10 text-cyan" />
          <h2 className="mt-4 font-display text-lg font-semibold text-foreground">
            Your Regulatory Workspace Is Empty
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
            LexForge never invents synthetic metrics or fake analysis results. Upload authoritative legal documents to
            your Regulatory Corpus or click <strong>Load Interactive Demo</strong> to test the full 8-agent conflict
            resolution pipeline on clearly labelled demonstration statutes (EU GDPR, India DPDP &amp; RBI, US CCPA/BSA,
            Singapore PDPA).
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={() => void handleLoadDemo()} disabled={loadingDemo}>
              {loadingDemo && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Load Interactive Demo
            </Button>
            <Button asChild variant="outline">
              <Link to="/corpus">Upload Statutory Document</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Charts Grid */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-5">
              <h2 className="font-display text-base font-semibold text-foreground">
                Conflict Severity Distribution
              </h2>
              <p className="text-xs text-muted-foreground">Count of stored conflicts grouped by formal severity</p>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.severity_distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#24355B" />
                    <XAxis dataKey="name" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#15223D", borderColor: "#2B3E6B", fontSize: 12 }}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {data.severity_distribution.map((entry) => (
                        <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] ?? "#3867E8"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
              <h2 className="font-display text-base font-semibold text-foreground">
                Jurisdiction Comparison
              </h2>
              <p className="text-xs text-muted-foreground">Indexed documents, verified provisions, and conflicts per jurisdiction</p>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.jurisdiction_comparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#24355B" />
                    <XAxis dataKey="jurisdiction" tick={{ fill: "#94A3B8", fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "#94A3B8", fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#15223D", borderColor: "#2B3E6B", fontSize: 12 }}
                    />
                    <Bar dataKey="verified" name="Verified Provisions" fill="#22D3EE" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="conflicts" name="Conflicts" fill="#3867E8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Activity Grid */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Recent Analyses */}
            <div className="rounded-lg border border-border bg-card p-5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-foreground">Recent Analysis Activity</h2>
                <Link to="/history" className="text-xs text-cyan hover:underline">
                  View all history
                </Link>
              </div>
              <div className="mt-3 space-y-2.5">
                {data.recent_analyses.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No analyses recorded yet.</p>
                ) : (
                  data.recent_analyses.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => void navigate({ to: "/history" })}
                      className="flex w-full flex-col justify-between gap-2 rounded-md border border-border/80 bg-background/50 p-3 text-left transition-colors hover:border-primary sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-medium text-foreground">{a.title}</span>
                          <Badge variant="outline" className="font-mono text-[10px]">
                            v{a.version_number}
                          </Badge>
                          {a.is_demo && (
                            <Badge variant="secondary" className="font-mono text-[10px] text-cyan">
                              DEMO
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                          {a.jurisdictions.join(" · ")} ·{" "}
                          {a.execution_mode === "live_ai" ? "Live Gemini AI" : "Deterministic Fallback"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-semibold text-status-verified">
                          {a.readiness_score}% Ready
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            a.risk_level === "Critical"
                              ? "border-status-critical/60 text-status-critical"
                              : a.risk_level === "High"
                                ? "border-status-warning/60 text-status-warning"
                                : "border-cyan/50 text-cyan"
                          }
                        >
                          {a.risk_level}
                        </Badge>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Agent Execution Activity + Recent Simulated Amendments */}
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-base font-semibold text-foreground">Latest Agent Activity</h2>
                <div className="mt-3 space-y-2">
                  {data.recent_agents.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No agent runs recorded yet.</p>
                  ) : (
                    data.recent_agents.map((ag) => (
                      <div
                        key={ag.id}
                        className="flex items-center justify-between rounded border border-border/60 bg-background/40 px-2.5 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-foreground">
                          #{ag.agent_number} {ag.agent_name}
                        </span>
                        <span
                          className={`font-mono text-[10px] ${
                            ag.status === "Completed"
                              ? "text-status-verified"
                              : ag.status === "Failed"
                                ? "text-status-critical"
                                : "text-muted-foreground"
                          }`}
                        >
                          {ag.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-foreground">Recent Simulated Changes</h2>
                  <Link to="/amendments" className="text-xs text-cyan hover:underline">
                    Simulate
                  </Link>
                </div>
                <div className="mt-3 space-y-2 text-xs">
                  {data.recent_amendments.length === 0 ? (
                    <p className="text-muted-foreground">No simulated regulatory amendments run yet.</p>
                  ) : (
                    data.recent_amendments.map((am) => (
                      <div key={am.id} className="rounded border border-border/60 bg-background/40 p-2.5">
                        <p className="font-mono font-semibold text-status-warning">{am.section_identifier}</p>
                        <p className="mt-0.5 line-clamp-2 text-muted-foreground">{am.amendment_description}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}