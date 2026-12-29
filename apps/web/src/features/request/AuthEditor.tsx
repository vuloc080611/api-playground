import { useState } from "react";
import { AlertTriangle, ClipboardPaste, Eye, EyeOff, KeyRound, ShieldAlert } from "lucide-react";
import type { AuthTemplate, KeyValue } from "@api-playground/core";
import { useWorkspaceStore } from "../../stores/useWorkspaceStore";

interface AuthEditorProps {
  tabId: string;
  url: string;
  headers: KeyValue[];
  auth: AuthTemplate;
  onChange: (auth: AuthTemplate) => void;
}

const AUTH_OPTIONS: Array<{ kind: AuthTemplate["kind"]; label: string }> = [
  { kind: "none", label: "None" },
  { kind: "bearer", label: "Bearer Token" },
  { kind: "basic", label: "Basic Auth" },
  { kind: "api-key", label: "API Key" },
];

function stripBearerPrefix(raw: string): string {
  return raw
    .trim()
    .replace(/^authorization\s*:\s*/i, "")
    .replace(/^bearer\s+/i, "")
    .trim();
}

export function AuthEditor({ tabId, url, headers, auth, onChange }: AuthEditorProps) {
  const secrets = useWorkspaceStore((s) => s.secrets);
  const setSecret = useWorkspaceStore((s) => s.setSecret);
  const [revealSecret, setRevealSecret] = useState(false);
  const [pasteError, setPasteError] = useState<string | null>(null);

  const hasManualAuthHeader = headers.some(
    (h) => h.enabled && h.name.trim().toLowerCase() === "authorization"
  );
  const isPlainHttp = url.trim().toLowerCase().startsWith("http://");

  const handleSelectKind = (kind: AuthTemplate["kind"]) => {
    setPasteError(null);
    if (kind === auth.kind) return;
    if (kind === "none") {
      onChange({ kind: "none" });
    } else if (kind === "bearer") {
      onChange({ kind: "bearer", secretRef: `auth:${tabId}:bearer` });
    } else if (kind === "basic") {
      onChange({ kind: "basic", username: "", passwordSecretRef: `auth:${tabId}:basic` });
    } else {
      onChange({
        kind: "api-key",
        name: "X-API-Key",
        placement: "header",
        secretRef: `auth:${tabId}:apikey`,
      });
    }
  };

  const handleQuickPasteBearer = async () => {
    setPasteError(null);
    if (auth.kind !== "bearer") return;
    try {
      const clip = await navigator.clipboard.readText();
      const cleaned = stripBearerPrefix(clip);
      if (!cleaned) {
        setPasteError("Clipboard is empty.");
        return;
      }
      setSecret(auth.secretRef, cleaned);
    } catch {
      setPasteError("Clipboard permission denied — paste directly into the token input.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {AUTH_OPTIONS.map((opt) => {
            const active = auth.kind === opt.kind;
            return (
              <button
                key={opt.kind}
                type="button"
                onClick={() => handleSelectKind(opt.kind)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <KeyRound className="w-3.5 h-3.5 text-emerald-500" />
          <span>Memory-only • cleared on reload, never exported</span>
        </span>
      </div>

      {hasManualAuthHeader && (auth.kind === "bearer" || auth.kind === "basic") && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Conflict detected: you also have an enabled <code className="font-mono">Authorization</code>{" "}
            header in the Headers tab. Disable one to avoid duplicate credentials.
          </span>
        </div>
      )}

      {isPlainHttp && auth.kind !== "none" && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Unencrypted <code className="font-mono">http://</code> URL detected. Only send real
            credentials over HTTPS (or trusted local dev servers).
          </span>
        </div>
      )}

      {auth.kind === "none" && (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          No authentication header will be attached to this request.
        </div>
      )}

      {auth.kind === "bearer" && (
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`bearer-${tabId}`}
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Bearer Token
            </label>
            <button
              type="button"
              onClick={() => void handleQuickPasteBearer()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-emerald-500" />
              <span>Quick Paste Bearer</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              id={`bearer-${tabId}`}
              type={revealSecret ? "text" : "password"}
              value={secrets[auth.secretRef] ?? ""}
              onChange={(e) => setSecret(auth.secretRef, stripBearerPrefix(e.target.value))}
              placeholder="Paste JWT or token (auto-strips 'Bearer ' prefix)"
              spellCheck={false}
              className="flex-1 h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={() => setRevealSecret((prev) => !prev)}
              aria-label={revealSecret ? "Hide token" : "Show token"}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {revealSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {pasteError && <p className="text-[11px] text-amber-600 dark:text-amber-400">{pasteError}</p>}
        </div>
      )}

      {auth.kind === "basic" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
          <div className="space-y-1">
            <label
              htmlFor={`basic-user-${tabId}`}
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Username
            </label>
            <input
              id={`basic-user-${tabId}`}
              type="text"
              value={auth.username}
              onChange={(e) => onChange({ ...auth, username: e.target.value })}
              placeholder="username"
              spellCheck={false}
              className="w-full h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor={`basic-pass-${tabId}`}
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Password (memory-only)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id={`basic-pass-${tabId}`}
                type={revealSecret ? "text" : "password"}
                value={secrets[auth.passwordSecretRef] ?? ""}
                onChange={(e) => setSecret(auth.passwordSecretRef, e.target.value)}
                placeholder="••••••••"
                spellCheck={false}
                className="flex-1 h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={() => setRevealSecret((prev) => !prev)}
                aria-label={revealSecret ? "Hide password" : "Show password"}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {revealSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {auth.kind === "api-key" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
          <div className="space-y-1">
            <label
              htmlFor={`apikey-name-${tabId}`}
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Key Name
            </label>
            <input
              id={`apikey-name-${tabId}`}
              type="text"
              value={auth.name}
              onChange={(e) => onChange({ ...auth, name: e.target.value })}
              placeholder="X-API-Key"
              spellCheck={false}
              className="w-full h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`apikey-val-${tabId}`}
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Key Value (memory-only)
            </label>
            <input
              id={`apikey-val-${tabId}`}
              type={revealSecret ? "text" : "password"}
              value={secrets[auth.secretRef] ?? ""}
              onChange={(e) => setSecret(auth.secretRef, e.target.value)}
              placeholder="sk_live_..."
              spellCheck={false}
              className="w-full h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`apikey-loc-${tabId}`}
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Add To
            </label>
            <select
              id={`apikey-loc-${tabId}`}
              value={auth.placement}
              onChange={(e) =>
                onChange({ ...auth, placement: e.target.value as "header" | "query" })
              }
              className="w-full h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="header">Header</option>
              <option value="query">Query Param (visible in URL logs)</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
