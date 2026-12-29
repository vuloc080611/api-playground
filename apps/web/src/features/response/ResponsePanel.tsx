import { Ban, Loader2, Send, Sparkles } from "lucide-react";
import { useWorkspaceStore } from "../../stores/useWorkspaceStore";
import { ResponseInspector } from "./ResponseInspector";
import { DiagnosticCard } from "../diagnostics/DiagnosticCard";

interface ResponsePanelProps {
  onLoadAndSendSample: (name: string, relativePath: string) => void;
}

export function ResponsePanel({ onLoadAndSendSample }: ResponsePanelProps) {
  const activeTab = useWorkspaceStore((s) => s.tabs[s.activeTabId]);
  if (!activeTab) return null;

  const { runStatus, lastOutcome } = activeTab;

  if (runStatus === "sending") {
    return (
      <section
        aria-label="Response loading"
        className="flex-1 min-h-[240px] flex flex-col items-center justify-center p-6 gap-3 bg-slate-50/70 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400"
      >
        <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Sending request…
        </p>
        <p className="text-xs">Press Cancel to abort at any time.</p>
      </section>
    );
  }

  if (lastOutcome?.kind === "response") {
    return <ResponseInspector response={lastOutcome.response} />;
  }

  if (lastOutcome?.kind === "error") {
    return (
      <section
        aria-label="Response diagnostics"
        className="flex-1 min-h-[240px] overflow-auto bg-slate-50/70 dark:bg-slate-950/60"
      >
        <DiagnosticCard error={lastOutcome.error} />
      </section>
    );
  }

  if (lastOutcome?.kind === "canceled") {
    return (
      <section
        aria-label="Response canceled"
        className="flex-1 min-h-[240px] flex flex-col items-center justify-center p-6 gap-2 bg-slate-50/70 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400"
      >
        <Ban className="w-6 h-6 text-slate-400" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Request canceled ({lastOutcome.durationMs} ms)
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Response empty state"
      className="flex-1 min-h-[240px] flex flex-col bg-slate-50/70 dark:bg-slate-950/60"
    >
      <div className="h-10 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold uppercase tracking-wider text-[11px]">Response</span>
        <span className="font-mono text-[11px]">
          Shortcut: <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">Ctrl</kbd>{" "}
          + <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">Enter</kbd>
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3 text-slate-500 dark:text-slate-400">
        <div className="w-10 h-10 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 flex items-center justify-center">
          <Send className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Enter a URL and press Send — or try a built-in fixture
          </p>
          <p className="text-xs max-w-md leading-relaxed">
            Same-origin JSON fixtures run immediately in Browser Mode with zero CORS setup.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onLoadAndSendSample("Order DTO v1", "demo/order-v1.json")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            <span>Try Sample A (Order v1)</span>
          </button>

          <button
            type="button"
            onClick={() => onLoadAndSendSample("Order DTO v2", "demo/order-v2.json")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Try Sample B (Order v2)</span>
          </button>
        </div>
      </div>
    </section>
  );
}
