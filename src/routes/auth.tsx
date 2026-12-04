import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LexForgeLogo } from "@/components/LexForgeLogo";
import { LexForgeDisclaimerCard } from "@/components/DisclaimerBanner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>) => ({
    mode: typeof search["mode"] === "string" ? search["mode"] : undefined,
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign In — LexForge" },
      { name: "description", content: "Sign in or create an account to access your LexForge Regulatory Conflict Resolver workspace." },
      { property: "og:title", content: "Sign In — LexForge" },
      { property: "og:description", content: "Authenticate to access your LexForge regulatory corpus, analyses, and compliance architecture studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function sanitizeNextPath(raw?: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/auth")) {
    return "/dashboard";
  }
  return raw;
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(
    search.mode === "signup" ? "signup" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<"google" | "lovable" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const nextPath = sanitizeNextPath(search.redirect);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        void navigate({ to: nextPath as "/dashboard", replace: true });
      }
    });
  }, [navigate, nextPath]);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (!email.trim()) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("Password reset instructions have been sent. Check your inbox and spam folder.");
        toast.success("Password reset email sent.");
      } else if (mode === "signup") {
        if (password.length < 6) {
          toast.error("Password must be at least 6 characters.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { full_name: fullName.trim() || email.split("@")[0] },
          },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Account created. Opening workspace.");
          await navigate({ to: nextPath as "/dashboard", replace: true });
        } else {
          setNotice(
            "Account created. Please check your email inbox to confirm your address before signing in.",
          );
          toast.success("Confirmation email sent.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        toast.success("Signed in to LexForge.");
        await navigate({ to: nextPath as "/dashboard", replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "lovable") {
    setSocialLoading(provider);
    try {
      sessionStorage.setItem("lexforge_post_auth_next", nextPath);
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth/callback`,
      });
      if (result.error) {
        toast.error(result.error.message || `Failed to sign in with ${provider}.`);
        return;
      }
      if (result.redirected) return;
      await navigate({ to: nextPath as "/dashboard", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "OAuth sign-in failed.");
    } finally {
      setSocialLoading(null);
    }
  }

  return (
    <div className="lexforge-grid-bg flex min-h-screen flex-col justify-between bg-background px-4 py-8">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </Link>
          <LexForgeLogo compact />
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-xl">
          <div className="mb-5">
            <h1 className="font-display text-2xl font-bold text-foreground">
              {mode === "signin"
                ? "Sign in to LexForge"
                : mode === "signup"
                  ? "Create LexForge Account"
                  : "Reset Password"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "forgot"
                ? "Enter your workspace email to receive a recovery link."
                : "Access your regulatory corpus, conflict matrices, and compliance studio."}
            </p>
          </div>

          {notice && (
            <div className="mb-4 flex items-start gap-2.5 rounded-md border border-status-verified/40 bg-status-verified/10 p-3 text-xs text-status-verified">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {mode !== "forgot" && (
            <div className="space-y-2.5">
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full justify-center gap-2.5 border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] hover:bg-[#1e1f21] hover:text-[#E3E3E3]"
                onClick={() => void handleOAuth("google")}
                disabled={socialLoading !== null || loading}
              >
                {socialLoading === "google" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                  </svg>
                )}
                <span>Continue with Google</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-10 w-full justify-center gap-2.5 text-sm font-medium"
                onClick={() => void handleOAuth("lovable")}
                disabled={socialLoading !== null || loading}
              >
                {socialLoading === "lovable" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LovableMark className="h-[18px] w-[18px]" />
                )}
                <span>Continue with Lovable</span>
              </Button>

              <div className="relative my-4 flex items-center">
                <div className="flex-grow border-t border-border" />
                <span className="mx-3 font-mono text-[11px] text-muted-foreground uppercase">or email</span>
                <div className="flex-grow border-t border-border" />
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="full-name">Full Name</Label>
                <Input
                  id="full-name"
                  type="text"
                  placeholder="Priya Ramanathan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Work Email</Label>
              <Input
                id="email"
                type="email"
                required
                placeholder="counsel@enterprise.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => setMode("forgot")}
                      className="text-xs text-cyan hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading || socialLoading !== null}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === "signin" && "Sign In"}
              {mode === "signup" && "Create Account"}
              {mode === "forgot" && (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Send Recovery Link
                </>
              )}
            </Button>
          </form>

          <div className="mt-5 text-center text-xs text-muted-foreground">
            {mode === "signin" ? (
              <>
                New to LexForge?{" "}
                <button type="button" onClick={() => setMode("signup")} className="font-medium text-cyan hover:underline">
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => setMode("signin")} className="font-medium text-cyan hover:underline">
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>

        <LexForgeDisclaimerCard compact />
      </div>
    </div>
  );
}