import { useCallback, useEffect, useState } from "react";
import { useWorkspaceStore } from "./stores/useWorkspaceStore";
import { TopToolbar } from "./features/workspace/TopToolbar";
import { WorkspaceSidebar } from "./features/workspace/WorkspaceSidebar";
import { TabBar } from "./features/workspace/TabBar";
import { RequestPanel } from "./features/request/RequestPanel";
import { ResponsePlaceholderPanel } from "./features/response/ResponsePlaceholderPanel";

export function App() {
  const theme = useWorkspaceStore((s) => s.theme);
  const sidebarOpen = useWorkspaceStore((s) => s.sidebarOpen);
  const activeTabUrl = useWorkspaceStore((s) => s.tabs[s.activeTabId]?.request.url ?? "");
  const [sendCount, setSendCount] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const handleSend = useCallback(() => {
    if (!activeTabUrl.trim()) return;
    setSendCount((prev) => prev + 1);
  }, [activeTabUrl]);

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
          <RequestPanel onSend={handleSend} />
          <ResponsePlaceholderPanel lastTriggerCount={sendCount} />
        </main>
      </div>
    </div>
  );
}
