import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [
      { title: "Signing In — LexForge" },
      { name: "description", content: "Completing authentication to LexForge." },
      { property: "og:title", content: "Signing In — LexForge" },
      { property: "og:description", content: "Completing authentication to LexForge." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState("Verifying session...");

  useEffect(() => {
    let cancelled = false;
    const resolveSession = async () => {
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      if (data.user) {
        const stored = sessionStorage.getItem("lexforge_post_auth_next");
        sessionStorage.removeItem("lexforge_post_auth_next");
        const target = stored && stored.startsWith("/") && !stored.startsWith("//") ? stored : "/dashboard";
        await navigate({ to: target as "/dashboard", replace: true });
        return;
      }
      setStatus("Finalizing sign-in...");
      setTimeout(async () => {
        const retry = await supabase.auth.getUser();
        if (cancelled) return;
        if (retry.data.user) {
          await navigate({ to: "/dashboard", replace: true });
        } else {
          await navigate({ to: "/auth", replace: true });
        }
      }, 1200);
    };
    void resolveSession();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-foreground">
      <Loader2 className="h-6 w-6 animate-spin text-cyan" />
      <p className="font-mono text-xs text-muted-foreground">{status}</p>
    </div>
  );
}