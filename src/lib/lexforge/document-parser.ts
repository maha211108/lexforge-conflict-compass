import { normalizeWhitespace } from "./citation-verifier";

export interface ParsedSection {
  section_identifier: string;
  heading: string;
  exact_text: string;
  normalized_text: string;
  page_number: number | null;
  char_start: number;
  char_end: number;
}

const SECTION_HEADER_REGEX =
  /^(?:(Article\s+\d+[A-Za-z]?(?:\(\d+\))?)|(Section\s+\d+[A-Za-z]?(?:\(\d+\))?)|(Rule\s+\d+[A-Za-z]?(?:\(\d+\))?)|(Clause\s+\d+[A-Za-z]?(?:\(\d+\))?)|(Paragraph\s+\d+[A-Za-z]?(?:\([a-z0-9]+\))?)|(Para\s+\d+(?:\([a-z0-9]+\))?)|(§\s*[\d.]+[A-Za-z]?)|(31\s+CFR\s+§\s*[\d.]+)|(Cal\.\s+Civ\.\s+Code\s+§\s*[\d.]+))(?:\s*[-—:.]?\s*(.*))?$/i;

/**
 * Deterministically segments raw statutory text into indexed sections while preserving
 * exact original wording and character offsets.
 */
export function parseDocumentSections(
  rawText: string,
  manualSectionIdentifiers?: string[],
): ParsedSection[] {
  const cleanRaw = rawText.replace(/\r\n/g, "\n");
  if (!cleanRaw.trim()) return [];

  const lines = cleanRaw.split("\n");
  const sections: ParsedSection[] = [];

  let currentId = "";
  let currentHeading = "";
  let currentLines: string[] = [];
  let currentStart = 0;
  let currentPage = 1;
  let sectionPage = 1;
  let cursor = 0;

  const flush = (endOffset: number) => {
    const exactText = currentLines.join("\n").trim();
    if (!exactText) return;
    const fallbackIndex = sections.length + 1;
    const manualId = manualSectionIdentifiers?.[sections.length]?.trim();
    const sectionId = currentId || manualId || `Provision ${fallbackIndex}`;
    sections.push({
      section_identifier: sectionId,
      heading: currentHeading || sectionId,
      exact_text: exactText,
      normalized_text: normalizeWhitespace(exactText),
      page_number: sectionPage,
      char_start: currentStart,
      char_end: Math.max(currentStart, endOffset),
    });
  };

  for (const line of lines) {
    const pageMarker = line.match(/^---\s*PAGE\s+(\d+)\s*---$/i);
    if (pageMarker && pageMarker[1]) {
      currentPage = Number.parseInt(pageMarker[1], 10) || currentPage;
      cursor += line.length + 1;
      continue;
    }

    const trimmed = line.trim();
    const match = trimmed.match(SECTION_HEADER_REGEX);
    if (match) {
      if (currentLines.length > 0) {
        flush(cursor);
      }
      const matchedIdentifier =
        match[1] ??
        match[2] ??
        match[3] ??
        match[4] ??
        match[5] ??
        match[6] ??
        match[7] ??
        match[8] ??
        match[9] ??
        trimmed;
      currentId = matchedIdentifier.trim();
      currentHeading = (match[10] ?? "").trim();
      currentLines = [line];
      currentStart = cursor;
      sectionPage = currentPage;
    } else {
      if (currentLines.length === 0 && trimmed.length > 0) {
        currentStart = cursor;
        sectionPage = currentPage;
      }
      currentLines.push(line);
    }
    cursor += line.length + 1;
  }

  if (currentLines.length > 0) {
    flush(cleanRaw.length);
  }

  // If the entire document collapsed into 1 huge chunk (> 1800 chars) with no headers,
  // split cleanly on double-newlines into indexed clauses while keeping verbatim wording.
  if (sections.length === 1 && (sections[0]?.exact_text.length ?? 0) > 1800) {
    const paragraphs = cleanRaw.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    if (paragraphs.length > 1) {
      const chunked: ParsedSection[] = [];
      let pos = 0;
      for (let i = 0; i < paragraphs.length; i += 1) {
        const p = paragraphs[i] ?? "";
        const start = cleanRaw.indexOf(p, pos);
        const safeStart = start >= 0 ? start : pos;
        const end = safeStart + p.length;
        pos = end;
        const manualId = manualSectionIdentifiers?.[i]?.trim();
        chunked.push({
          section_identifier: manualId || `Clause ${i + 1}`,
          heading: p.trim().slice(0, 72),
          exact_text: p.trim(),
          normalized_text: normalizeWhitespace(p),
          page_number: Math.floor(i / 4) + 1,
          char_start: safeStart,
          char_end: end,
        });
      }
      return chunked;
    }
  }

  return sections;
}

/**
 * Extracts text from CSV preserving statutory columns (Section, Heading, Provision Text).
 */
export function extractCsvText(csvContent: string): string {
  const lines = csvContent.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return "";

  const parseCsvRow = (row: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < row.length; i += 1) {
      const ch = row[i];
      if (ch === '"') {
        if (inQuotes && row[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const header = parseCsvRow(lines[0] ?? "").map((h) => h.toLowerCase());
  const secIdx = header.findIndex((h) => h.includes("section") || h.includes("article") || h.includes("id"));
  const textIdx = header.findIndex((h) => h.includes("text") || h.includes("provision") || h.includes("body") || h.includes("clause"));

  const blocks: string[] = [];
  const startRow = secIdx >= 0 || textIdx >= 0 ? 1 : 0;
  for (let i = startRow; i < lines.length; i += 1) {
    const cols = parseCsvRow(lines[i] ?? "");
    const idPart = secIdx >= 0 ? cols[secIdx] : cols[0];
    const bodyPart = textIdx >= 0 ? cols[textIdx] : cols.slice(1).join(" — ");
    if (idPart || bodyPart) {
      const prefix = /^(Article|Section|Rule|Clause|Para|§)/i.test(idPart ?? "")
        ? idPart
        : `Section ${idPart || i}`;
      blocks.push(`${prefix}\n${bodyPart || idPart}`);
    }
  }
  return blocks.join("\n\n");
}

/**
 * Browser-side extraction for TXT, CSV, DOCX (via JSZip), and PDF (via dynamic pdfjs-dist).
 */
export async function extractTextFromBrowserFile(
  file: File,
): Promise<{ text: string; format: "PDF" | "DOCX" | "TXT" | "CSV" }> {
  const name = file.name.toLowerCase();

  if (name.endsWith(".csv") || file.type === "text/csv") {
    const raw = await file.text();
    return { text: extractCsvText(raw), format: "CSV" };
  }

  if (name.endsWith(".docx") || file.type.includes("wordprocessingml")) {
    const JSZip = (await import("jszip")).default;
    const buf = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buf);
    const docXmlFile = zip.file("word/document.xml");
    if (!docXmlFile) {
      throw new Error("DOCX file is missing word/document.xml content.");
    }
    const xml = await docXmlFile.async("string");
    const paragraphs = xml
      .split(/<\/w:p>/i)
      .map((chunk) =>
        chunk
          .replace(/<w:tab[^>]*\/>/gi, "\t")
          .replace(/<w:br[^>]*\/>/gi, "\n")
          .replace(/<[^>]+>/g, "")
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .trim(),
      )
      .filter(Boolean);
    return { text: paragraphs.join("\n\n"), format: "DOCX" };
  }

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const buf = await file.arrayBuffer();
    try {
      const pdfjs = await import("pdfjs-dist");
      // Use workerless mode when possible or CDN-free fake worker fallback
      const loadingTask = pdfjs.getDocument({
        data: new Uint8Array(buf),
        useWorkerFetch: false,
        isEvalSupported: false,
      });
      const pdf = await loadingTask.promise;
      const pages: string[] = [];
      for (let p = 1; p <= pdf.numPages; p += 1) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        const pageText = content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (pageText) {
          pages.push(`--- PAGE ${p} ---\n${pageText}`);
        }
      }
      const combined = pages.join("\n\n").trim();
      if (combined.length > 0) {
        return { text: combined, format: "PDF" };
      }
    } catch {
      // Fall through to lightweight PDF literal-string text extraction
    }
    const fallbackText = extractPdfPrintableFallback(new Uint8Array(buf));
    if (!fallbackText.trim()) {
      throw new Error(
        "Unable to extract readable text from this PDF (it may be scanned imagery). Paste the statutory text via Manual Entry or upload a text-selectable PDF/DOCX/TXT.",
      );
    }
    return { text: fallbackText, format: "PDF" };
  }

  const raw = await file.text();
  return { text: raw, format: "TXT" };
}

function extractPdfPrintableFallback(bytes: Uint8Array): string {
  const decoded = new TextDecoder("latin1").decode(bytes);
  const matches = decoded.match(/\(([^()\\]{4,})\)/g) ?? [];
  const cleaned = matches
    .map((m) => m.slice(1, -1).replace(/[^\x20-\x7E\n]/g, " ").trim())
    .filter((s) => s.length >= 4 && /[A-Za-z]{3,}/.test(s));
  return cleaned.join("\n");
}