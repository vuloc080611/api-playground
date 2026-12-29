import { Send } from "lucide-react";

interface ResponsePlaceholderPanelProps {
  lastTriggerCount: number;
}

export function ResponsePlaceholderPanel({ lastTriggerCount }: ResponsePlaceholderPanelProps) {
  return (
    <section
      aria-label="Response inspector"
      className="flex-1 min-h-[240px] flex flex-col bg-slate-50/70 dark:bg-slate-950/60"
    >
      <div className="h-10 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold uppercase tracking-wider text-[11px]">Response</span>
        <span className="font-mono text-[11px]">
          Shortcut: <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">Ctrl</kbd>{" "}
          + <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">Enter</kbd>
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-2.5 text-slate-500 dark:text-slate-400">
        <div className="w-10 h-10 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 flex items-center justify-center">
          <Send className="w-4 h-4 text-emerald-500" />
        </div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Enter a URL and press Send
        </p>
        <p className="text-xs max-w-sm leading-relaxed">
          Request execution (<code className="font-mono">BrowserTransport</code>), Pretty/Raw JSON
          viewer, and Diagnostic cards arrive in Day 3.
        </p>
        {lastTriggerCount > 0 && (
          <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
            Send action wired ({lastTriggerCount}x) — ready for Day 3 transport.
          </p>
        )}
      </div>
    </section>
  );
}
