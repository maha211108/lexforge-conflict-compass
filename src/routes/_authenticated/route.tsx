import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Bell,
  BookOpen,
  ChevronRight,
  Cpu,
  Database,
  FileBarChart2,
  FileText,
  GitCompareArrows,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  PlusCircle,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LexForgeLogo } from "@/components/LexForgeLogo";
import { supabase } from "@/integrations/supabase/client";
import { getServiceHealthFn, globalSearchFn } from "@/lib/lexforge/server-corpus.functions";
import { getDashboardDataFn } from "@/lib/lexforge/server-analysis.functions";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw redirect({
        to: "/auth",
        search: { redirect: location.pathname },
      });
    }
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

const NAV_ITEMS = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard },
  { label: "New Analysis", to: "/new-analysis", icon: PlusCircle },
  { label: "Regulatory Corpus", to: "/corpus", icon: BookOpen },
  { label: "Conflict Matrix", to: "/conflicts", icon: Scale },
  { label: "Architecture Studio", to: "/architecture", icon: Network },
  { label: "Policy Generator", to: "/policy", icon: FileText },
  { label: "Amendment Simulator", to: "/amendments", icon: GitCompareArrows },
  { label: "Analysis History", to: "/history", icon: History },
  { label: "Mandatory Rights Registry", to: "/rights", icon: ShieldCheck },
  { label: "Reports", to: "/reports", icon: FileBarChart2 },
  { label: "Settings", to: "/settings", icon: Settings },
] as const;

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<Awaited<ReturnType<typeof globalSearchFn>> | null>(null);
  const [searching, setSearching] = useState(false);

  const { data: health } = useQuery({
    queryKey: ["lexforge-health"],
    queryFn: () => getServiceHealthFn(),
    staleTime: 60_000,
  });

  const { data: dashSnapshot } = useQuery({
    queryKey: ["lexforge-dashboard"],
    queryFn: () => getDashboardDataFn(),
    staleTime: 30_000,
  });

  const criticalCount = dashSnapshot?.metrics.critical_unresolved_conflicts ?? 0;
  const pendingReqs = dashSnapshot?.metrics.pending_compliance_requirements ?? 0;
  const notificationCount = (criticalCount > 0 ? 1 : 0) + (pendingReqs > 0 ? 1 : 0);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    toast.success("Signed out of LexForge.");
    await navigate({ to: "/auth", replace: true });
  }

  async function runGlobalSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearching(true);
    try {
      const res = await globalSearchFn({ data: { query: searchTerm.trim() } });
      setSearchResults(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  const SidebarNav = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4" aria-label="Main modules">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-primary/20 text-foreground ring-1 ring-primary/50"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-foreground"
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${active ? "text-cyan" : "text-muted-foreground"}`} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const displayName = health?.profile.display_name || user.email?.split("@")[0] || "Compliance User";
  const isLiveAi = health?.operating_mode === "live_ai";

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-4">
          <Link to="/dashboard">
            <LexForgeLogo />
          </Link>
        </div>
        <SidebarNav />
        <div className="border-t border-sidebar-border p-3">
          <div className="rounded-md border border-status-verified/35 bg-status-verified/10 px-2.5 py-2 font-mono text-[10px] font-semibold text-status-verified">
            MANDATORY RIGHTS PROTECTION: ACTIVE
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-64 flex-col bg-sidebar p-0">
                <div className="flex h-16 items-center border-b border-sidebar-border px-4">
                  <LexForgeLogo />
                </div>
                <SidebarNav onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
            <div className="lg:hidden">
              <LexForgeLogo compact />
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 w-56 justify-start gap-2 text-xs text-muted-foreground sm:flex xl:w-72"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search corpus, conflicts, analyses...</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className="sm:hidden"
              aria-label="Global search"
            >
              <Search className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {/* Operating Mode & Backend/AI Status */}
            <div className="hidden items-center gap-1.5 xl:flex">
              <span className="inline-flex items-center gap-1 rounded border border-status-verified/35 bg-status-verified/10 px-2 py-1 font-mono text-[10px] text-status-verified">
                <Database className="h-3 w-3" /> Cloud DB: Online
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] ${
                  isLiveAi
                    ? "border-cyan/40 bg-cyan/10 text-cyan"
                    : "border-status-warning/40 bg-status-warning/10 text-status-warning"
                }`}
              >
                <Cpu className="h-3 w-3" />
                {isLiveAi ? "Mode: Live AI (Gemini)" : "Mode: Deterministic Fallback"}
              </span>
            </div>

            {/* Notifications */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
                  <Bell className="h-4 w-4" />
                  {notificationCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-status-critical" />
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-3">
                <p className="font-display text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Compliance Alerts
                </p>
                <div className="mt-2.5 space-y-2 text-xs">
                  {criticalCount > 0 ? (
                    <Link
                      to="/conflicts"
                      className="flex items-center justify-between rounded-md border border-status-critical/40 bg-status-critical/10 p-2.5 text-status-critical hover:bg-status-critical/15"
                    >
                      <span>{criticalCount} critical unresolved legal conflict(s)</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <p className="rounded-md bg-muted/40 p-2.5 text-muted-foreground">
                      No critical unresolved conflicts detected.
                    </p>
                  )}
                  {pendingReqs > 0 && (
                    <Link
                      to="/policy"
                      className="flex items-center justify-between rounded-md border border-status-warning/40 bg-status-warning/10 p-2.5 text-status-warning"
                    >
                      <span>{pendingReqs} unresolved policy requirement(s) need counsel review</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <User className="h-3.5 w-3.5 text-cyan" />
                  <span className="hidden max-w-[120px] truncate text-xs sm:inline">{displayName}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="truncate text-xs font-semibold text-foreground">{displayName}</p>
                  <p className="truncate font-mono text-[10px] font-normal text-muted-foreground">{user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/settings" className="cursor-pointer">
                    <Settings className="mr-2 h-3.5 w-3.5" />
                    Profile & Engine Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleSignOut()}
                  className="cursor-pointer text-status-critical focus:text-status-critical"
                >
                  <LogOut className="mr-2 h-3.5 w-3.5" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {/* Global Search Dialog */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display">Global Regulatory & Workspace Search</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void runGlobalSearch(e)} className="flex gap-2">
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search statutes (e.g., erasure, 72 hours, localization), conflicts, analyses..."
              autoFocus
            />
            <Button type="submit" disabled={searching}>
              {searching ? "Searching..." : "Search"}
            </Button>
          </form>
          {searchResults && (
            <div className="max-h-96 space-y-4 overflow-y-auto pt-2 text-xs">
              <div>
                <p className="mb-1.5 font-mono text-[10px] text-cyan uppercase">
                  Statutory Provisions ({searchResults.sections.length})
                </p>
                {searchResults.sections.length === 0 ? (
                  <p className="text-muted-foreground">No matching statutory provisions.</p>
                ) : (
                  <div className="space-y-1.5">
                    {searchResults.sections.map((s) => (
                      <button
                        key={s.section_id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          void navigate({ to: "/corpus" });
                        }}
                        className="w-full rounded-md border border-border bg-card p-2.5 text-left hover:border-primary"
                      >
                        <p className="font-mono font-semibold text-foreground">
                          {s.framework} · {s.section_identifier} ({s.jurisdiction})
                        </p>
                        <p className="mt-1 line-clamp-2 text-muted-foreground">{s.exact_text}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="mb-1.5 font-mono text-[10px] text-cyan uppercase">
                  Conflicts ({searchResults.conflicts.length})
                </p>
                {searchResults.conflicts.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      void navigate({ to: "/conflicts" });
                    }}
                    className="mb-1.5 flex w-full items-center justify-between rounded-md border border-border bg-card p-2.5 text-left hover:border-primary"
                  >
                    <span className="font-medium text-foreground">
                      {c.conflict_code} — {c.title}
                    </span>
                    <span className="font-mono text-[10px] text-status-warning">{c.severity}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}