import { create } from "zustand";
import {
  applyParamsToUrl,
  createDefaultRequestTemplate,
  syncParamsFromUrl,
} from "@api-playground/core";
import type {
  AuthTemplate,
  ExecutionOutcome,
  HttpMethod,
  KeyValue,
  RequestBody,
  RequestTemplate,
  ResponseSnapshot,
} from "@api-playground/core";

export type RequestEditorTab = "params" | "headers" | "body" | "auth";
export type RunStatus = "idle" | "sending" | "done" | "error" | "canceled";
export type ThemeMode = "light" | "dark";

export interface RequestTabState {
  id: string;
  request: RequestTemplate;
  activeEditorTab: RequestEditorTab;
  runStatus: RunStatus;
  activeRunId: string | null;
  lastOutcome: ExecutionOutcome | null;
  baseline: ResponseSnapshot | null;
  isDirty: boolean;
}

const THEME_STORAGE_KEY = "ap_theme";

function loadInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // ignore storage access failure
  }
  return "dark";
}

function createTabId(): string {
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createTab(id = createTabId(), name = "Untitled Request"): RequestTabState {
  const req = createDefaultRequestTemplate(id);
  req.name = name;
  return {
    id,
    request: req,
    activeEditorTab: "params",
    runStatus: "idle",
    activeRunId: null,
    lastOutcome: null,
    baseline: null,
    isDirty: false,
  };
}

interface WorkspaceState {
  tabs: Record<string, RequestTabState>;
  tabOrder: string[];
  activeTabId: string;
  /**
   * Ephemeral in-memory secret store keyed by secretRef.
   * NEVER persisted to localStorage, IndexedDB, or exports.
   */
  secrets: Record<string, string>;
  theme: ThemeMode;
  sidebarOpen: boolean;

  // Tab actions
  createTab: () => void;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  renameTab: (tabId: string, name: string) => void;

  // Active tab request editing actions
  setMethod: (method: HttpMethod) => void;
  setUrl: (url: string) => void;
  setParams: (params: KeyValue[]) => void;
  setHeaders: (headers: KeyValue[]) => void;
  setBody: (body: RequestBody) => void;
  setAuth: (auth: AuthTemplate) => void;
  setActiveEditorTab: (tab: RequestEditorTab) => void;

  // Memory-only secret actions
  setSecret: (secretRef: string, value: string) => void;
  clearSecret: (secretRef: string) => void;

  // Execution lifecycle actions (per-tab runId race protection)
  startRun: (tabId: string, runId: string) => void;
  finishRun: (tabId: string, runId: string, outcome: ExecutionOutcome) => void;
  loadSampleRequest: (name: string, url: string) => void;

  // UI preferences
  toggleTheme: () => void;
  toggleSidebar: () => void;
}

const initialTab = createTab("tab-initial", "New Request");

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  tabs: { [initialTab.id]: initialTab },
  tabOrder: [initialTab.id],
  activeTabId: initialTab.id,
  secrets: {},
  theme: loadInitialTheme(),
  sidebarOpen: true,

  createTab: () =>
    set((state) => {
      const next = createTab(createTabId(), `Request ${state.tabOrder.length + 1}`);
      return {
        tabs: { ...state.tabs, [next.id]: next },
        tabOrder: [...state.tabOrder, next.id],
        activeTabId: next.id,
      };
    }),

  closeTab: (tabId) =>
    set((state) => {
      if (state.tabOrder.length <= 1) {
        const replacement = createTab(createTabId(), "New Request");
        return {
          tabs: { [replacement.id]: replacement },
          tabOrder: [replacement.id],
          activeTabId: replacement.id,
        };
      }
      const nextOrder = state.tabOrder.filter((id) => id !== tabId);
      const nextTabs = { ...state.tabs };
      delete nextTabs[tabId];
      const closedIdx = state.tabOrder.indexOf(tabId);
      const nextActive =
        state.activeTabId === tabId
          ? (nextOrder[Math.max(0, closedIdx - 1)] ?? nextOrder[0] ?? state.activeTabId)
          : state.activeTabId;
      return {
        tabs: nextTabs,
        tabOrder: nextOrder,
        activeTabId: nextActive,
      };
    }),

  setActiveTab: (tabId) =>
    set((state) => (state.tabs[tabId] ? { activeTabId: tabId } : state)),

  renameTab: (tabId, name) =>
    set((state) => {
      const tab = state.tabs[tabId];
      if (!tab) return state;
      const trimmed = name.trim() || "Untitled Request";
      return {
        tabs: {
          ...state.tabs,
          [tabId]: {
            ...tab,
            request: { ...tab.request, name: trimmed },
          },
        },
      };
    }),

  setMethod: (method) =>
    set((state) => {
      const tab = state.tabs[state.activeTabId];
      if (!tab) return state;
      return {
        tabs: {
          ...state.tabs,
          [tab.id]: {
            ...tab,
            isDirty: true,
            request: { ...tab.request, method },
          },
        },
      };
    }),

  setUrl: (url) =>
    set((state) => {
      const tab = state.tabs[state.activeTabId];
      if (!tab) return state;
      const nextParams = syncParamsFromUrl(url, tab.request.params);
      return {
        tabs: {
          ...state.tabs,
          [tab.id]: {
            ...tab,
            isDirty: true,
            request: { ...tab.request, url, params: nextParams },
          },
        },
      };
    }),

  setParams: (params) =>
    set((state) => {
      const tab = state.tabs[state.activeTabId];
      if (!tab) return state;
      const nextUrl = applyParamsToUrl(tab.request.url, params);
      return {
        tabs: {
          ...state.tabs,
          [tab.id]: {
            ...tab,
            isDirty: true,
            request: { ...tab.request, params, url: nextUrl },
          },
        },
      };
    }),

  setHeaders: (headers) =>
    set((state) => {
      const tab = state.tabs[state.activeTabId];
      if (!tab) return state;
      return {
        tabs: {
          ...state.tabs,
          [tab.id]: {
            ...tab,
            isDirty: true,
            request: { ...tab.request, headers },
          },
        },
      };
    }),

  setBody: (body) =>
    set((state) => {
      const tab = state.tabs[state.activeTabId];
      if (!tab) return state;
      return {
        tabs: {
          ...state.tabs,
          [tab.id]: {
            ...tab,
            isDirty: true,
            request: { ...tab.request, body },
          },
        },
      };
    }),

  setAuth: (auth) =>
    set((state) => {
      const tab = state.tabs[state.activeTabId];
      if (!tab) return state;
      return {
        tabs: {
          ...state.tabs,
          [tab.id]: {
            ...tab,
            isDirty: true,
            request: { ...tab.request, auth },
          },
        },
      };
    }),

  setActiveEditorTab: (activeEditorTab) =>
    set((state) => {
      const tab = state.tabs[state.activeTabId];
      if (!tab) return state;
      return {
        tabs: {
          ...state.tabs,
          [tab.id]: { ...tab, activeEditorTab },
        },
      };
    }),

  setSecret: (secretRef, value) =>
    set((state) => ({
      secrets: { ...state.secrets, [secretRef]: value },
    })),

  clearSecret: (secretRef) =>
    set((state) => {
      const next = { ...state.secrets };
      delete next[secretRef];
      return { secrets: next };
    }),

  startRun: (tabId, runId) =>
    set((state) => {
      const tab = state.tabs[tabId];
      if (!tab) return state;
      return {
        tabs: {
          ...state.tabs,
          [tabId]: {
            ...tab,
            runStatus: "sending",
            activeRunId: runId,
          },
        },
      };
    }),

  finishRun: (tabId, runId, outcome) =>
    set((state) => {
      const tab = state.tabs[tabId];
      // Guard against stale/late responses from superseded runs
      if (!tab || tab.activeRunId !== runId) return state;
      const runStatus: RunStatus =
        outcome.kind === "response"
          ? "done"
          : outcome.kind === "canceled"
            ? "canceled"
            : "error";
      return {
        tabs: {
          ...state.tabs,
          [tabId]: {
            ...tab,
            runStatus,
            lastOutcome: outcome,
          },
        },
      };
    }),

  loadSampleRequest: (name, url) =>
    set((state) => {
      const tab = state.tabs[state.activeTabId];
      if (!tab) return state;
      return {
        tabs: {
          ...state.tabs,
          [tab.id]: {
            ...tab,
            isDirty: false,
            request: {
              ...tab.request,
              name,
              method: "GET",
              url,
              params: syncParamsFromUrl(url, []),
              body: { kind: "none" },
            },
          },
        },
      };
    }),

  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return { theme: next };
    }),

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));
