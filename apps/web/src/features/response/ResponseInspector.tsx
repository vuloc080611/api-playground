import { useMemo, useState } from "react";
import { Check, Copy, Download, FileCode2, Info, ListFilter } from "lucide-react";
import type { ResponseSnapshot } from "@api-playground/core";

const HIGHLIGHT_MAX_CHARS = 250_000;

interface ResponseInspectorProps {
  response: ResponseSnapshot;
}

function formatBytes(bytes: number, truncated: boolean): string {
  const prefix = truncated ? "≥ " : "";
  if (bytes < 1024) return `${prefix}${bytes} B`;
  if (bytes < 1024 * 1024) return `${prefix}${(bytes / 1024).toFixed(1)} KB`;
  return `${prefix}${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusBadgeClass(status: number): string {
  if (status >= 200 && status < 300) {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
  }
  if (status >= 300 && status < 400) {
    return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
  }
  if (status >= 400 && status < 500) {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
  }
  return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30";
}

interface JsonToken {
  type: "key" | "string" | "number" | "boolean" | "null" | "punct";
  text: string;
}

const JSON_TOKEN_RE =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

function tokenizeJson(prettyJson: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  JSON_TOKEN_RE.lastIndex = 0;

  while ((match = JSON_TOKEN_RE.exec(prettyJson)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ type: "punct", text: prettyJson.slice(lastIdx, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('"')) {
      tokens.push({ type: match[2] ? "key" : "string", text: raw });
    } else if (raw === "true" || raw === "false") {
      tokens.push({ type: "boolean", text: raw });
    } else if (raw === "null") {
      tokens.push({ type: "null", text: raw });
    } else {
      tokens.push({ type: "number", text: raw });
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < prettyJson.length) {
    tokens.push({ type: "punct", text: prettyJson.slice(lastIdx) });
  }
  return tokens;
}

const TOKEN_COLOR: Record<JsonToken["type"], string> = {
  key: "text-sky-600 dark:text-sky-400",
  string: "text-emerald-700 dark:text-emerald-400",
  number: "text-amber-600 dark:text-amber-400",
  boolean: "text-violet-600 dark:text-violet-400",
  null: "text-rose-600 dark:text-rose-400",
  punct: "text-slate-600 dark:text-slate-400",
};

export function ResponseInspector({ response }: ResponseInspectorProps) {
  const [activeTab, setActiveTab] = useState<"body" | "headers">("body");
  const [viewMode, setViewMode] = useState<"pretty" | "raw">("pretty");
  const [copied, setCopied] = useState(false);

  const parsedJson = useMemo(() => {
    if (!response.bodyText.trim() || response.truncated) return null;
    try {
      const value: unknown = JSON.parse(response.bodyText);
      const pretty = JSON.stringify(value, null, 2);
      return { pretty };
    } catch {
      return null;
    }
  }, [response.bodyText, response.truncated]);

  const jsonTokens = useMemo(() => {
    if (viewMode !== "pretty" || !parsedJson) return null;
    if (parsedJson.pretty.length > HIGHLIGHT_MAX_CHARS) return null;
    return tokenizeJson(parsedJson.pretty);
  }, [viewMode, parsedJson]);

  const displayText =
    viewMode === "pretty" && parsedJson ? parsedJson.pretty : response.bodyText;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleDownload = () => {
    const ext = parsedJson ? "json" : "txt";
    const blob = new Blob([displayText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `response-${response.status}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Response inspector"
      className="flex-1 min-h-0 flex flex-col bg-slate-50/70 dark:bg-slate-950/60"
    >
      {/* Status & Metrics Bar */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className={`px-2.5 py-0.5 rounded-lg border font-mono font-bold ${getStatusBadgeClass(
              response.status
            )}`}
          >
            {response.status} {response.statusText || ""}
          </span>

          <span className="font-mono text-slate-600 dark:text-slate-300">
            {response.durationMs} ms
          </span>

          <span
            className="font-mono text-slate-600 dark:text-slate-300"
            title="Decoded body bytes read (not raw compressed wire transfer size)"
          >
            {formatBytes(response.decodedBytes, response.truncated)}
          </span>

          {response.truncated && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
              Truncated at 5 MiB
            </span>
          )}

          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            {response.transport === "browser" ? "Browser Fetch" : "Local Runner"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {activeTab === "body" && parsedJson && (
            <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode("pretty")}
                className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
                  viewMode === "pretty"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Pretty
              </button>
              <button
                type="button"
                onClick={() => setViewMode("raw")}
                className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
                  viewMode === "raw"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Raw
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download response body"
            title="Download response body"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Response Sub-Tabs */}
      <div className="px-4 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("body")}
          className={`px-3 py-2 text-xs font-medium border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === "body"
              ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
              : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <FileCode2 className="w-3.5 h-3.5" />
          <span>Body</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("headers")}
          className={`px-3 py-2 text-xs font-medium border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === "headers"
              ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
              : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <ListFilter className="w-3.5 h-3.5" />
          <span>Headers</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {response.headers.length}
          </span>
        </button>
      </div>

      {/* Response Content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === "body" ? (
          response.bodyText.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Empty response body (HTTP {response.status}).
            </div>
          ) : jsonTokens ? (
            <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap break-words">
              {jsonTokens.map((tok, i) => (
                <span key={i} className={TOKEN_COLOR[tok.type]}>
                  {tok.text}
                </span>
              ))}
            </pre>
          ) : (
            <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 overflow-x-auto whitespace-pre-wrap break-words">
              {displayText}
            </pre>
          )
        ) : (
          <div className="space-y-3">
            {response.transport === "browser" && (
              <div className="flex items-start gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-xs text-sky-700 dark:text-sky-300">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Browser Mode only displays CORS-safelisted headers and headers explicitly exposed
                  via <code className="font-mono">Access-Control-Expose-Headers</code>.
                </span>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 px-3 font-semibold w-1/3">Header</th>
                    <th className="py-2 px-3 font-semibold">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                  {response.headers.map((h, idx) => (
                    <tr key={`${h.name}-${idx}`}>
                      <td className="py-2 px-3 text-slate-700 dark:text-slate-300 font-semibold break-all">
                        {h.name}
                      </td>
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-400 break-all">
                        {h.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
