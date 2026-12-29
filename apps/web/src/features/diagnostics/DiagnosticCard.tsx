import { AlertCircle, Ban, Clock, Globe, ShieldAlert } from "lucide-react";
import type { ExecutionError } from "@api-playground/core";

interface DiagnosticCardProps {
  error: ExecutionError;
}

export function DiagnosticCard({ error }: DiagnosticCardProps) {
  if (error.kind === "validation") {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div
          role="alert"
          className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-2.5"
        >
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-semibold text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Request validation failed (nothing was sent)</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line font-mono">
            {error.message}
          </p>
        </div>
      </div>
    );
  }

  if (error.kind === "timeout") {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div
          role="alert"
          className="rounded-2xl border border-amber-500/30 bg-white dark:bg-slate-900 p-5 space-y-2.5 shadow-xs"
        >
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-sm">
            <Clock className="w-4 h-4 shrink-0" />
            <span>Request timed out ({error.durationMs} ms)</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {error.message} The target server did not finish responding before the timeout cap.
          </p>
        </div>
      </div>
    );
  }

  if (error.kind === "browser-network-or-policy") {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-semibold text-sm">
              <Globe className="w-4 h-4 shrink-0" />
              <span>Browser could not receive an HTTP response</span>
            </div>
            <span className="text-[11px] font-mono text-slate-500">{error.durationMs} ms</span>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1">
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              Observed:
            </div>
            <p className="font-mono text-slate-600 dark:text-slate-400">{error.message}</p>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2">
            <div className="font-semibold text-slate-900 dark:text-white">
              Possible causes (Browser Fetch cannot distinguish these automatically):
            </div>
            <ul className="list-disc pl-5 space-y-1 leading-relaxed">
              <li>
                <strong>CORS policy:</strong> The target server did not allow this origin via{" "}
                <code className="font-mono">Access-Control-Allow-Origin</code>.
              </li>
              <li>
                <strong>Network / Server unreachable:</strong> Local server is stopped, wrong port,
                DNS failure, or TLS certificate rejected by the browser.
              </li>
              <li>
                <strong>Browser security rules:</strong> Mixed content (HTTPS page calling HTTP) or
                Local Network Access permission denied.
              </li>
            </ul>
          </div>

          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
            <div className="font-semibold">Next steps:</div>
            <p className="leading-relaxed">
              Check your browser DevTools Network tab for the exact reason. To test local APIs
              without changing CORS headers, use <strong>Local Runner Mode</strong> (Day 6) or try
              the built-in same-origin <strong>Sample A/B</strong> endpoints.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div
        role="alert"
        className="rounded-2xl border border-rose-500/30 bg-white dark:bg-slate-900 p-5 space-y-2.5 shadow-xs"
      >
        <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-semibold text-sm">
          {error.kind === "policy-blocked" ? (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          ) : (
            <Ban className="w-4 h-4 shrink-0" />
          )}
          <span>Request error ({error.kind})</span>
        </div>
        <p className="text-xs font-mono text-slate-600 dark:text-slate-400">{error.message}</p>
      </div>
    </div>
  );
}
