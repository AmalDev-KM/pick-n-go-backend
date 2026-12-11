/**
 * Builds API_DOCUMENTATION.pdf from docs/API_DOCUMENTATION.md.
 * Usage: npm run docs:pdf
 *
 * Converts the Markdown to styled HTML, then prints it to PDF with a
 * locally installed Microsoft Edge or Google Chrome (headless).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { marked } from "marked";

const docsDir = dirname(fileURLToPath(import.meta.url));
const source = join(docsDir, "API_DOCUMENTATION.md");
const output = resolve(docsDir, "..", "API_DOCUMENTATION.pdf");

const browserCandidates = [
  process.env.PDF_BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

const browser = browserCandidates.find((path) => existsSync(path));
if (!browser) {
  console.error("No Edge/Chrome found. Set PDF_BROWSER to a Chromium-based browser path.");
  process.exit(1);
}

const css = `
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Arial, sans-serif; font-size: 10.5pt; line-height: 1.5; color: #1f2937; }
  h1 { font-size: 22pt; color: #0f766e; border-bottom: 3px solid #0f766e; padding-bottom: 6px; margin-top: 0; }
  h2 { font-size: 15pt; color: #0f766e; margin-top: 26px; border-bottom: 1px solid #d1d5db; padding-bottom: 4px; break-after: avoid; }
  h3 { font-size: 12.5pt; color: #111827; margin-top: 20px; break-after: avoid; }
  table { border-collapse: collapse; width: 100%; margin: 8px 0 14px; font-size: 9.5pt; break-inside: avoid; }
  th, td { border: 1px solid #d1d5db; padding: 5px 8px; text-align: left; vertical-align: top; }
  th { background: #f0fdfa; color: #0f766e; }
  tr:nth-child(even) td { background: #fafafa; }
  code { font-family: Consolas, "Courier New", monospace; font-size: 9pt; background: #f3f4f6; padding: 1px 4px; border-radius: 3px; }
  pre { background: #111827; color: #e5e7eb; padding: 10px 12px; border-radius: 6px; font-size: 8.8pt; line-height: 1.4; white-space: pre-wrap; break-inside: avoid; }
  pre code { background: none; color: inherit; padding: 0; }
  blockquote { margin: 10px 0; padding: 8px 12px; background: #fffbeb; border-left: 4px solid #f59e0b; color: #78350f; }
  blockquote p { margin: 4px 0; }
  hr { border: none; border-top: 1px solid #e5e7eb; margin: 22px 0; }
`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>Pick N Go Backend - API Documentation</title>
<style>${css}</style></head>
<body>${marked.parse(readFileSync(source, "utf8"))}</body></html>`;

const workDir = mkdtempSync(join(tmpdir(), "pickngo-docs-"));
const htmlPath = join(workDir, "API_DOCUMENTATION.html");
writeFileSync(htmlPath, html);

try {
  execFileSync(
    browser,
    [
      "--headless",
      "--disable-gpu",
      "--no-pdf-header-footer",
      `--user-data-dir=${join(workDir, "profile")}`,
      `--print-to-pdf=${output}`,
      pathToFileURL(htmlPath).href,
    ],
    { stdio: "ignore" }
  );
} finally {
  rmSync(workDir, { recursive: true, force: true });
}

if (!existsSync(output)) {
  console.error("PDF was not created.");
  process.exit(1);
}
console.log(`Documentation written to ${output}`);
