import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";

interface CodeBlockProps {
  language: string;
  code: string;
}

export function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const cleanCode = code.trim();
  const lang = language || "text";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleDownload = () => {
    const extMap: Record<string, string> = {
      javascript: "js",
      typescript: "ts",
      tsx: "tsx",
      jsx: "jsx",
      python: "py",
      html: "html",
      css: "css",
      json: "json",
      sql: "sql",
      bash: "sh",
      sh: "sh",
      markdown: "md",
      rust: "rs",
      go: "go",
      cpp: "cpp",
      c: "c",
    };
    const ext = extMap[lang.toLowerCase()] || "txt";
    const blob = new Blob([cleanCode], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `code_snippet.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = cleanCode.split("\n");

  return (
    <div
      id={`code-block-${lang}`}
      className="my-4 rounded-xl border border-neutral-700/60 bg-neutral-900/95 overflow-hidden text-neutral-200 text-sm shadow-md font-mono"
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-neutral-950/80 border-b border-neutral-800 text-xs text-neutral-400">
        <span className="font-semibold uppercase tracking-wider text-neutral-300">
          {lang}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            id="download-code-button"
            onClick={handleDownload}
            title="Download snippet"
            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
          <button
            id="copy-code-button"
            onClick={handleCopy}
            title="Copy to clipboard"
            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code body */}
      <div className="overflow-x-auto p-4 leading-relaxed font-mono">
        <pre className="text-neutral-100 table w-full">
          <code>
            {lines.map((line, idx) => (
              <div key={idx} className="table-row">
                <span className="table-cell select-none pr-4 text-right text-neutral-600 text-xs w-8">
                  {idx + 1}
                </span>
                <span className="table-cell whitespace-pre">{line || " "}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
