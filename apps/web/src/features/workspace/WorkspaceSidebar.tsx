import { useState } from "react";
import { Clock, FolderKanban } from "lucide-react";

export function WorkspaceSidebar() {
  const [section, setSection] = useState<"history" | "collections">("history");

  return (
    <aside className="w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 flex flex-col">
      <div className="p-2 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setSection("history")}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            section === "history"
              ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>History</span>
        </button>

        <button
          type="button"
          onClick={() => setSection("collections")}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            section === "collections"
              ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <FolderKanban className="w-3.5 h-3.5" />
          <span>Collections</span>
        </button>
      </div>

      <div className="flex-1 p-4 flex flex-col items-center justify-center text-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        {section === "history" ? (
          <>
            <Clock className="w-6 h-6 opacity-40" />
            <p className="font-medium text-slate-700 dark:text-slate-300">No requests yet</p>
            <p className="leading-relaxed">
              Redacted request metadata will appear here once you send a request.
            </p>
          </>
        ) : (
          <>
            <FolderKanban className="w-6 h-6 opacity-40" />
            <p className="font-medium text-slate-700 dark:text-slate-300">No collections yet</p>
            <p className="leading-relaxed">
              Sanitized request templates will be stored locally in IndexedDB (Day 5).
            </p>
          </>
        )}
      </div>
    </aside>
  );
}
