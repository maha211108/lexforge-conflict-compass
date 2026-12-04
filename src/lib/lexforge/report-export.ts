import type {
  ArchitectureNodeData,
  ConflictRecord,
  EvidenceRecord,
  PolicySectionItem,
} from "./types";
import { LEXFORGE_DISCLAIMER, MANDATORY_RIGHTS_STATUS_LABEL } from "./types";

export interface ExportableReportBundle {
  analysisTitle: string;
  versionNumber: number;
  executionMode: string;
  modelUsed: string | null;
  jurisdictions: string[];
  frameworks: string[];
  readinessScore: number;
  riskLevel: string;
  createdAt: string;
  policySections: PolicySectionItem[];
  conflicts: ConflictRecord[];
  evidence: EvidenceRecord[];
  architectureNodes: ArchitectureNodeData[];
}

function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadStructuredJsonReport(bundle: ExportableReportBundle) {
  const payload = {
    generator: "LexForge — Cross-Jurisdictional Regulatory Conflict Resolver",
    disclaimer: LEXFORGE_DISCLAIMER,
    mandatory_rights_protection: MANDATORY_RIGHTS_STATUS_LABEL,
    exported_at: new Date().toISOString(),
    ...bundle,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const slug = bundle.analysisTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);
  triggerBrowserDownload(blob, `lexforge-report-${slug}-v${bundle.versionNumber}.json`);
}

export function downloadMarkdownPolicy(bundle: ExportableReportBundle) {
  const lines: string[] = [
    `# LEXFORGE COMPLIANCE ENGINEERING SPECIFICATION`,
    ``,
    `**Analysis:** ${bundle.analysisTitle} (v${bundle.versionNumber})`,
    `**Jurisdictions:** ${bundle.jurisdictions.join(", ")}`,
    `**Frameworks:** ${bundle.frameworks.join(", ") || "None"}`,
    `**Readiness Score:** ${bundle.readinessScore}% | **Risk Level:** ${bundle.riskLevel}`,
    `**Execution Mode:** ${bundle.executionMode === "live_ai" ? `Live AI (${bundle.modelUsed ?? "Gemini"})` : "SIMULATED ANALYSIS — AI PROVIDER NOT CONFIGURED"}`,
    `**Safeguard:** ${MANDATORY_RIGHTS_STATUS_LABEL}`,
    ``,
    `> ${LEXFORGE_DISCLAIMER.replace(/\n/g, "\n> ")}`,
    ``,
  ];

  for (const sec of bundle.policySections) {
    lines.push(`## ${sec.number}. ${sec.title}`);
    lines.push(``);
    lines.push(sec.summary);
    lines.push(``);
    for (const req of sec.requirements) {
      const badge = req.unresolved ? "[UNRESOLVED]" : `[${req.evidence_status.toUpperCase()}]`;
      const evText = req.evidence_ids.length > 0 ? ` (Evidence IDs: ${req.evidence_ids.join(", ")})` : "";
      lines.push(`- **${req.requirement_id}** ${badge} ${req.statement}${evText}`);
      if (req.unresolved_reason) {
        lines.push(`  - *Limitation:* ${req.unresolved_reason}`);
      }
    }
    lines.push(``);
  }

  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
  const slug = bundle.analysisTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);
  triggerBrowserDownload(blob, `lexforge-policy-${slug}-v${bundle.versionNumber}.md`);
}

export function downloadConflictsCsv(conflicts: ConflictRecord[], title: string) {
  const headers = [
    "Conflict ID",
    "Title",
    "Jurisdiction A",
    "Framework A",
    "Provision A",
    "Jurisdiction B",
    "Framework B",
    "Provision B",
    "Conflict Type",
    "Severity",
    "Evidence Status",
    "Resolution Status",
    "Conflict Explanation",
    "Proposed Technical Workaround",
    "Remaining Uncertainty",
  ];
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = conflicts.map((c) =>
    [
      c.conflict_code,
      c.title,
      c.jurisdiction_a,
      c.framework_a,
      c.provision_a,
      c.jurisdiction_b,
      c.framework_b,
      c.provision_b,
      c.conflict_type,
      c.severity,
      c.evidence_status,
      c.resolution_status,
      c.conflict_explanation,
      c.proposed_technical_workaround,
      c.remaining_uncertainty,
    ]
      .map(esc)
      .join(","),
  );
  const csv = [headers.map(esc).join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);
  triggerBrowserDownload(blob, `lexforge-conflicts-${slug}.csv`);
}

/**
 * Generates a formatted multi-page PDF compliance report using jsPDF.
 */
export async function exportCompliancePdf(bundle: ExportableReportBundle) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 44;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxW = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 54) {
      doc.addPage();
      y = 52;
    }
  };

  const addParagraph = (text: string, fontSize = 9.5, color: [number, number, number] = [30, 41, 59], bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const wrapped = doc.splitTextToSize(text, maxW) as string[];
    for (const line of wrapped) {
      ensureSpace(fontSize * 1.45);
      doc.text(line, margin, y);
      y += fontSize * 1.4;
    }
  };

  // Cover header band
  doc.setFillColor(16, 27, 51);
  doc.rect(0, 0, pageWidth, 118, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("LEXFORGE", margin, 46);
  doc.setFontSize(10);
  doc.setTextColor(125, 211, 252);
  doc.text("CROSS-JURISDICTIONAL REGULATORY CONFLICT & COMPLIANCE ENGINEERING REPORT", margin, 66);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(226, 232, 240);
  doc.setFontSize(9.5);
  doc.text(`${bundle.analysisTitle}  |  Version v${bundle.versionNumber}  |  Readiness: ${bundle.readinessScore}%  |  Risk: ${bundle.riskLevel}`, margin, 88);
  doc.text(`Jurisdictions: ${bundle.jurisdictions.join(", ")}  |  ${MANDATORY_RIGHTS_STATUS_LABEL}`, margin, 104);

  y = 140;

  // Disclaimer box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(56, 103, 232);
  const discLines = doc.splitTextToSize(LEXFORGE_DISCLAIMER, maxW - 18) as string[];
  const boxH = discLines.length * 11.5 + 18;
  doc.roundedRect(margin, y, maxW, boxH, 4, 4, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  let dy = y + 14;
  for (const l of discLines) {
    doc.text(l, margin + 9, dy);
    dy += 11.5;
  }
  y += boxH + 18;

  // Conflicts Summary
  addParagraph(`DETECTED CONFLICTS & TENSIONS (${bundle.conflicts.length})`, 12, [16, 27, 51], true);
  y += 4;
  for (const c of bundle.conflicts) {
    ensureSpace(70);
    addParagraph(`${c.conflict_code} — ${c.title} [${c.conflict_type} | ${c.severity} | ${c.evidence_status}]`, 10, [56, 103, 232], true);
    addParagraph(`Provisions: ${c.jurisdiction_a} (${c.framework_a} ${c.provision_a}) vs. ${c.jurisdiction_b} (${c.framework_b} ${c.provision_b})`, 8.8, [71, 85, 105]);
    addParagraph(`Analysis: ${c.conflict_explanation}`, 9, [30, 41, 59]);
    addParagraph(`Proposed Technical Workaround: ${c.proposed_technical_workaround}`, 9, [15, 118, 110]);
    addParagraph(`Remaining Uncertainty: ${c.remaining_uncertainty}`, 8.5, [180, 83, 9]);
    y += 8;
  }

  // 18-Section Policy
  ensureSpace(40);
  addParagraph("COMPLIANCE ENGINEERING SPECIFICATION (18 SECTIONS)", 12, [16, 27, 51], true);
  y += 6;
  for (const sec of bundle.policySections) {
    ensureSpace(46);
    addParagraph(`${sec.number}. ${sec.title}`, 10.5, [16, 27, 51], true);
    addParagraph(sec.summary, 9, [51, 65, 85]);
    for (const req of sec.requirements) {
      const statusTag = req.unresolved ? "[UNRESOLVED]" : `[${req.evidence_status}]`;
      const evIds = req.evidence_ids.length > 0 ? ` | Evidence: ${req.evidence_ids.slice(0, 3).join(", ")}` : "";
      addParagraph(`• ${req.requirement_id} ${statusTag}: ${req.statement}${evIds}`, 8.5, req.unresolved ? [185, 28, 28] : [30, 41, 59]);
    }
    y += 6;
  }

  // Page footers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `LexForge — Informational Compliance Engineering Draft (Not Legal Advice)  |  Page ${i} of ${totalPages}`,
      margin,
      pageHeight - 24,
    );
  }

  const slug = bundle.analysisTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);
  doc.save(`lexforge-report-${slug}-v${bundle.versionNumber}.pdf`);
}