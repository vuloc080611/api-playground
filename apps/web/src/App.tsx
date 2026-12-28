import { HTTP_METHODS, createDefaultRequestTemplate } from "@api-playground/core";

export function App() {
  const starter = createDefaultRequestTemplate();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="h-14 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between bg-white dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white font-mono text-xs font-bold">
            AP
          </span>
          <span className="font-semibold tracking-tight">API Playground</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
            Browser Mode
          </span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Send. Inspect. Compare.
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-xl w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-sm">
          <h1 className="text-xl font-bold tracking-tight">
            Day 1 Workspace Scaffold Ready
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Monorepo initialized with <code className="font-mono">@api-playground/core</code>,{" "}
            <code className="font-mono">@api-playground/web</code>, and{" "}
            <code className="font-mono">@api-playground/runner</code>.
          </p>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 text-xs font-mono space-y-1">
            <div>
              Default template: <strong>{starter.method}</strong> {starter.name}
            </div>
            <div>Supported methods: {HTTP_METHODS.join(", ")}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
