import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { HttpMethod } from "@api-playground/core";
import { useWorkspaceStore } from "../../stores/useWorkspaceStore";

const METHOD_TEXT_COLOR: Record<HttpMethod, string> = {
  GET: "text-emerald-600 dark:text-emerald-400",
  POST: "text-amber-600 dark:text-amber-400",
  PUT: "text-blue-600 dark:text-blue-400",
  PATCH: "text-violet-600 dark:text-violet-400",
  DELETE: "text-rose-600 dark:text-rose-400",
  HEAD: "text-cyan-600 dark:text-cyan-400",
  OPTIONS: "text-slate-500 dark:text-slate-400",
};

export function TabBar() {
  const tabs = useWorkspaceStore((s) => s.tabs);
  const tabOrder = useWorkspaceStore((s) => s.tabOrder);
  const activeTabId = useWorkspaceStore((s) => s.activeTabId);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);
  const createTab = useWorkspaceStore((s) => s.createTab);
  const closeTab = useWorkspaceStore((s) => s.closeTab);
  const renameTab = useWorkspaceStore((s) => s.renameTab);

  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  const startRename = (tabId: string, currentName: string) => {
    setEditingTabId(tabId);
    setDraftName(currentName);
  };

  const commitRename = () => {
    if (editingTabId) {
      renameTab(editingTabId, draftName);
      setEditingTabId(null);
    }
  };

  return (
    <div
      role="tablist"
      aria-label="Request tabs"
      className="h-10 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950 px-2 flex items-center gap-1 overflow-x-auto"
    >
      {tabOrder.map((tabId) => {
        const tab = tabs[tabId];
        if (!tab) return null;
        const isActive = tabId === activeTabId;

        return (
          <div
            key={tabId}
            role="tab"
            aria-selected={isActive}
            onClick={() => setActiveTab(tabId)}
            onDoubleClick={() => startRename(tabId, tab.request.name)}
            className={`group flex items-center gap-2 px-3 h-8 rounded-t-lg text-xs border-b-2 transition-colors cursor-pointer max-w-[200px] shrink-0 ${
              isActive
                ? "bg-white dark:bg-slate-900 border-emerald-500 text-slate-900 dark:text-white font-medium"
                : "border-transparent text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-900/60"
            }`}
          >
            <span className={`font-mono font-bold text-[10px] ${METHOD_TEXT_COLOR[tab.request.method]}`}>
              {tab.request.method}
            </span>

            {editingTabId === tabId ? (
              <input
                type="text"
                value={draftName}
                autoFocus
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitRename();
                  if (e.key === "Escape") setEditingTabId(null);
                }}
                onClick={(e) => e.stopPropagation()}
                className="w-24 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-xs outline-none ring-1 ring-emerald-500"
              />
            ) : (
              <span className="truncate">{tab.request.name}</span>
            )}

            <button
              type="button"
              aria-label={`Close ${tab.request.name}`}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tabId);
              }}
              className="p-0.5 rounded opacity-60 group-hover:opacity-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-opacity cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={createTab}
        aria-label="New request tab"
        title="New request tab"
        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
