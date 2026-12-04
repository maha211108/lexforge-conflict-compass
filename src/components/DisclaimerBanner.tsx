import { AlertTriangle, ShieldCheck } from "lucide-react";
import {
  LEXFORGE_DISCLAIMER,
  MANDATORY_RIGHTS_STATUS_LABEL,
  SIMULATED_AI_LABEL,
  SIMULATED_AMENDMENT_WARNING,
} from "@/lib/lexforge/types";

export function LexForgeDisclaimerCard({ compact = false }: { compact?: boolean }) {
  const paragraphs = LEXFORGE_DISCLAIMER.split("\n\n");
  const heading = paragraphs[0] ?? "LEXFORGE DISCLAIMER";
  const body = paragraphs.slice(1);

  return (
    <section
      aria-label="LexForge Legal Disclaimer"
      className="rounded-lg border border-status-warning/40 bg-status-warning/8 p-4 text-xs leading-relaxed text-foreground/90"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
        <div className="space-y-1.5">
          <p className="font-display text-xs font-semibold tracking-wider text-status-warning uppercase">
            {heading}
          </p>
          {compact ? (
            <p className="text-muted-foreground">{body[0]}</p>
          ) : (
            body.map((p, i) => (
              <p key={i} className="text-muted-foreground">
                {p}
              </p>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export function MandatoryRightsBadge() {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-md border border-status-verified/40 bg-status-verified/12 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-status-verified">
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
      <span>{MANDATORY_RIGHTS_STATUS_LABEL}</span>
    </div>
  );
}

export function SimulatedAiWarningBanner({ detail }: { detail?: string | null }) {
  return (
    <div className="flex items-start gap-2.5 rounded-md border border-status-warning/45 bg-status-warning/10 px-3.5 py-2.5 text-xs text-status-warning">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-mono font-semibold">{SIMULATED_AI_LABEL}</p>
        {detail && <p className="mt-0.5 text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}

export function SimulatedAmendmentBanner() {
  return (
    <div className="flex items-center gap-2.5 rounded-md border border-status-critical/50 bg-status-critical/12 px-3.5 py-2.5 font-mono text-xs font-semibold text-status-critical">
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>{SIMULATED_AMENDMENT_WARNING}</span>
    </div>
  );
}