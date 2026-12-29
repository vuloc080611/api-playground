import { useCallback, useEffect, useRef } from "react";
import { buildResolvedRequest } from "@api-playground/core";
import { useWorkspaceStore } from "./stores/useWorkspaceStore";
import { browserTransport } from "./infrastructure/browser-transport/browserTransport";
import { TopToolbar } from "./features/workspace/TopToolbar";
import { WorkspaceSidebar } from "./features/workspace/WorkspaceSidebar";
import { TabBar } from "./features/workspace/TabBar";
import { RequestPanel } from "./features/request/RequestPanel";
import { ResponsePanel } from "./features/response/ResponsePanel";

export function App() {
  const theme = useWorkspaceStore((s) => s.theme);
  const sidebarOpen = useWorkspaceStore((s) => s.sidebarOpen);
  const controllersRef = useRef<Record<string, AbortController>>({});

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const executeTab = useCallback(async (tabId: string) => {
    const state = useWorkspaceStore.getState();
    const tab = state.tabs[tabId];
    if (!tab) return;

    // Abort any in-flight request for this tab before starting a new run
    controllersRef.current[tabId]?.abort();

    const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const built = buildResolvedRequest(tab.request, state.secrets, runId);

    if (!built.ok) {
      state.startRun(tabId, runId);
      state.finishRun(tabId, runId, {
        kind: "error",
        error: {
          runId,
          transport: browserTransport.id,
          kind: "validation",
          message: built.errors.join("\n"),
          durationMs: 0,
        },
      });
      return;
    }

    const controller = new AbortController();
    controllersRef.current[tabId] = controller;
    state.startRun(tabId, runId);

    const outcome = await browserTransport.execute(built.request, controller.signal);

    if (controllersRef.current[tabId] === controller) {
      delete controllersRef.current[tabId];
    }

    useWorkspaceStore.getState().finishRun(tabId, runId, outcome);
  }, []);

  const handleSend = useCallback(() => {
    const activeTabId = useWorkspaceStore.getState().activeTabId;
    void executeTab(activeTabId);
  }, [executeTab]);

  const handleCancel = useCallback(() => {
    const activeTabId = useWorkspaceStore.getState().activeTabId;
    controllersRef.current[activeTabId]?.abort();
  }, []);

  const handleLoadAndSendSample = useCallback(
    (name: string, relativePath: string) => {
      const sampleUrl = new URL(relativePath, window.location.href).toString();
      const store = useWorkspaceStore.getState();
      store.loadSampleRequest(name, sampleUrl);
      void executeTab(store.activeTabId);
    },
    [executeTab]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleSend();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSend]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopToolbar />

      <div className="flex-1 flex min-h-0">
        {sidebarOpen && <WorkspaceSidebar />}

        <main className="flex-1 min-w-0 flex flex-col">
          <TabBar />
          <RequestPanel onSend={handleSend} onCancel={handleCancel} />
          <ResponsePanel onLoadAndSendSample={handleLoadAndSendSample} />
        </main>
      </div>
    </div>
  );
}
