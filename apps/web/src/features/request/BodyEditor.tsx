import { Suspense, lazy, useMemo } from "react";
import { AlertTriangle, CheckCircle2, Wand2 } from "lucide-react";
import type { HttpMethod, RequestBody } from "@api-playground/core";
import { KeyValueEditor } from "./KeyValueEditor";

const LazyJsonEditor = lazy(() => import("./LazyJsonEditor"));

interface BodyEditorProps {
  method: HttpMethod;
  body: RequestBody;
  onChange: (body: RequestBody) => void;
}

const BODY_KINDS: Array<{ kind: RequestBody["kind"]; label: string }> = [
  { kind: "none", label: "None" },
  { kind: "json", label: "JSON" },
  { kind: "text", label: "Text" },
  { kind: "urlencoded", label: "Form URL-Encoded" },
];

export function BodyEditor({ method, body, onChange }: BodyEditorProps) {
  const isBodyDisallowed = method === "GET" || method === "HEAD";

  const jsonValidation = useMemo(() => {
    if (body.kind !== "json") return null;
    if (body.content.trim().length === 0) return { valid: true as const };
    try {
      JSON.parse(body.content);
      return { valid: true as const };
    } catch (err: unknown) {
      return {
        valid: false as const,
        message: err instanceof Error ? err.message : "Invalid JSON syntax",
      };
    }
  }, [body]);

  const handleSelectKind = (kind: RequestBody["kind"]) => {
    if (kind === body.kind) return;
    if (kind === "none") onChange({ kind: "none" });
    else if (kind === "json") onChange({ kind: "json", content: "" });
    else if (kind === "text") onChange({ kind: "text", content: "" });
    else onChange({ kind: "urlencoded", fields: [] });
  };

  const handleFormatJson = () => {
    if (body.kind !== "json" || !body.content.trim()) return;
    try {
      const formatted = JSON.stringify(JSON.parse(body.content), null, 2);
      onChange({ kind: "json", content: formatted });
    } catch {
      // ignore invalid JSON; error banner is already shown
    }
  };

  return (
    <div className="space-y-3">
      {isBodyDisallowed && body.kind !== "none" && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong className="font-mono">{method}</strong> requests do not send a request body.
            Switch method to POST, PUT, PATCH, or DELETE to send this payload.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {BODY_KINDS.map((item) => {
            const active = body.kind === item.kind;
            return (
              <button
                key={item.kind}
                type="button"
                onClick={() => handleSelectKind(item.kind)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {body.kind === "json" && (
          <div className="flex items-center gap-2">
            {jsonValidation?.valid ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Valid JSON</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Syntax error</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleFormatJson}
              disabled={!jsonValidation?.valid || !body.content.trim()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Format JSON</span>
            </button>
          </div>
        )}
      </div>

      {body.kind === "none" && (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          This request does not have a body.
        </div>
      )}

      {body.kind === "json" && (
        <div className="space-y-1.5">
          <Suspense
            fallback={
              <div className="h-[180px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-xs text-slate-500">
                Loading JSON editor…
              </div>
            }
          >
            <LazyJsonEditor
              value={body.content}
              onChange={(content) => onChange({ kind: "json", content })}
            />
          </Suspense>
          {jsonValidation && !jsonValidation.valid && (
            <p className="text-[11px] font-mono text-rose-600 dark:text-rose-400">
              {jsonValidation.message}
            </p>
          )}
        </div>
      )}

      {body.kind === "text" && (
        <textarea
          value={body.content}
          onChange={(e) => onChange({ kind: "text", content: e.target.value })}
          rows={7}
          spellCheck={false}
          placeholder="Raw plain text payload…"
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      )}

      {body.kind === "urlencoded" && (
        <KeyValueEditor
          rows={body.fields}
          onChange={(fields) => onChange({ kind: "urlencoded", fields })}
          keyPlaceholder="field"
          valuePlaceholder="value"
          bulkSeparator="="
          emptyLabel="No form fields yet."
        />
      )}
    </div>
  );
}
