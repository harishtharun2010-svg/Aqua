import { useState, useId } from "react";
import { Check, Copy, Download } from "lucide-react";

interface CodeBlockProps {
  language: string;
  code: string;
}

export function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const blockId = useId().replace(/:/g, "-");

  const cleanCode = code.trim();
  const lang = language || "text";

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(cleanCode);
      } else {
        // Fallback for sandboxed or insecure environments
        const textArea = document.createElement("textarea");
        textArea.value = cleanCode;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn("Failed to copy code to clipboard:", err);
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
      id={`code-block-${lang}-${blockId}`}
      className="my-4 rounded-xl border border-neutral-700/60 bg-[#090f1d] overflow-hidden text-neutral-200 text-sm shadow-md font-mono"
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#060b14] border-b border-neutral-800/80 text-xs text-neutral-400 select-none">
        <span className="font-semibold uppercase tracking-wider text-sky-400/90 font-mono text-[11px]">
          {lang}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            id={`download-code-button-${blockId}`}
            onClick={handleDownload}
            title="Download code snippet"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/60 transition-colors text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>
          <button
            id={`copy-code-button-${blockId}`}
            onClick={handleCopy}
            title="Copy code to clipboard"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all text-xs font-medium ${
              copied
                ? "bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 shadow-sm"
                : "text-neutral-300 bg-neutral-800/60 hover:text-white hover:bg-neutral-700/70 border border-neutral-700/40"
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-sky-400" />
                <span>Copy to Clipboard</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code body */}
      <div className="overflow-x-auto p-4 leading-relaxed font-mono text-[13px]">
        <pre className="text-neutral-100 table w-full font-mono">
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
