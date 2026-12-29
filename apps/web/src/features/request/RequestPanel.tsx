import { useWorkspaceStore } from "../../stores/useWorkspaceStore";
import type { RequestEditorTab } from "../../stores/useWorkspaceStore";
import { RequestBar } from "./RequestBar";
import { KeyValueEditor } from "./KeyValueEditor";
import { BodyEditor } from "./BodyEditor";
import { AuthEditor } from "./AuthEditor";

interface RequestPanelProps {
  onSend: () => void;
  onCancel: () => void;
}

export function RequestPanel({ onSend, onCancel }: RequestPanelProps) {
  const activeTab = useWorkspaceStore((s) => s.tabs[s.activeTabId]);
  const setMethod = useWorkspaceStore((s) => s.setMethod);
  const setUrl = useWorkspaceStore((s) => s.setUrl);
  const setParams = useWorkspaceStore((s) => s.setParams);
  const setHeaders = useWorkspaceStore((s) => s.setHeaders);
  const setBody = useWorkspaceStore((s) => s.setBody);
  const setAuth = useWorkspaceStore((s) => s.setAuth);
  const setActiveEditorTab = useWorkspaceStore((s) => s.setActiveEditorTab);

  if (!activeTab) return null;

  const { request, activeEditorTab, runStatus } = activeTab;
  const activeParamsCount = request.params.filter((p) => p.enabled && p.name.trim()).length;
  const activeHeadersCount = request.headers.filter((h) => h.enabled && h.name.trim()).length;

  const editorTabs: Array<{ id: RequestEditorTab; label: string; badge?: string }> = [
    {
      id: "params",
      label: "Params",
      badge: activeParamsCount > 0 ? String(activeParamsCount) : undefined,
    },
    {
      id: "headers",
      label: "Headers",
      badge: activeHeadersCount > 0 ? String(activeHeadersCount) : undefined,
    },
    {
      id: "body",
      label: "Body",
      badge: request.body.kind !== "none" ? request.body.kind.toUpperCase() : undefined,
    },
    {
      id: "auth",
      label: "Auth",
      badge: request.auth.kind !== "none" ? request.auth.kind : undefined,
    },
  ];

  return (
    <section
      aria-label="Request composer"
      className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col"
    >
      <RequestBar
        method={request.method}
        url={request.url}
        onMethodChange={setMethod}
        onUrlChange={setUrl}
        onSend={onSend}
        onCancel={onCancel}
        isSending={runStatus === "sending"}
      />

      <div
        role="tablist"
        aria-label="Request configuration sections"
        className="px-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1"
      >
        {editorTabs.map((tab) => {
          const isActive = activeEditorTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveEditorTab(tab.id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isActive
                  ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-4 max-h-[360px] overflow-y-auto">
        {activeEditorTab === "params" && (
          <KeyValueEditor
            rows={request.params}
            onChange={setParams}
            keyPlaceholder="param"
            valuePlaceholder="value"
            bulkSeparator="="
            emptyLabel="No query parameters yet. Type ?key=value in the URL or"
          />
        )}

        {activeEditorTab === "headers" && (
          <KeyValueEditor
            rows={request.headers}
            onChange={setHeaders}
            keyPlaceholder="Header-Name"
            valuePlaceholder="value"
            bulkSeparator=":"
            emptyLabel="No custom headers yet."
          />
        )}

        {activeEditorTab === "body" && (
          <BodyEditor method={request.method} body={request.body} onChange={setBody} />
        )}

        {activeEditorTab === "auth" && (
          <AuthEditor
            tabId={activeTab.id}
            url={request.url}
            headers={request.headers}
            auth={request.auth}
            onChange={setAuth}
          />
        )}
      </div>
    </section>
  );
}
