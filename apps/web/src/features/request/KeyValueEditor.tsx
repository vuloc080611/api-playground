import { useState } from "react";
import { Code2, Plus, Table2, Trash2 } from "lucide-react";
import { formatBulkKeyValueText, parseBulkKeyValueText } from "@api-playground/core";
import type { KeyValue } from "@api-playground/core";

interface KeyValueEditorProps {
  rows: KeyValue[];
  onChange: (rows: KeyValue[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  bulkSeparator?: ":" | "=";
  emptyLabel?: string;
}

function createEmptyRow(): KeyValue {
  return {
    id: `kv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    value: "",
    enabled: true,
  };
}

export function KeyValueEditor({
  rows,
  onChange,
  keyPlaceholder = "Key",
  valuePlaceholder = "Value",
  bulkSeparator = ":",
  emptyLabel = "No entries yet.",
}: KeyValueEditorProps) {
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const enterBulkMode = () => {
    setBulkText(formatBulkKeyValueText(rows, bulkSeparator));
    setBulkMode(true);
  };

  const applyBulkMode = () => {
    onChange(parseBulkKeyValueText(bulkText, bulkSeparator));
    setBulkMode(false);
  };

  const handleUpdate = (id: string, patch: Partial<KeyValue>) => {
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleDelete = (id: string) => {
    onChange(rows.filter((r) => r.id !== id));
  };

  const handleAdd = () => {
    onChange([...rows, createEmptyRow()]);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {rows.filter((r) => r.enabled && r.name.trim().length > 0).length} active
        </span>
        <div className="flex items-center gap-1.5">
          {bulkMode ? (
            <>
              <button
                type="button"
                onClick={() => setBulkMode(false)}
                className="px-2.5 py-1 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyBulkMode}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Apply Bulk</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={enterBulkMode}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Bulk Edit</span>
              </button>
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </>
          )}
        </div>
      </div>

      {bulkMode ? (
        <div className="space-y-1.5">
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={6}
            spellCheck={false}
            placeholder={
              bulkSeparator === ":"
                ? "Accept: application/json\n# X-Disabled: value"
                : "page=1\n# debug=true"
            }
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            One entry per line ({bulkSeparator === ":" ? "Key: Value" : "key=value"}). Prefix a line
            with <code className="font-mono">#</code> to keep it disabled.
          </p>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          {emptyLabel}{" "}
          <button
            type="button"
            onClick={handleAdd}
            className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline cursor-pointer"
          >
            Add row
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
          {rows.map((row) => (
            <div
              key={row.id}
              className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-2 px-2.5 py-1.5 bg-white dark:bg-slate-900/60"
            >
              <input
                type="checkbox"
                checked={row.enabled}
                onChange={(e) => handleUpdate(row.id, { enabled: e.target.checked })}
                aria-label={`Enable ${row.name || "row"}`}
                className="accent-emerald-500 cursor-pointer"
              />
              <input
                type="text"
                value={row.name}
                onChange={(e) => handleUpdate(row.id, { name: e.target.value })}
                placeholder={keyPlaceholder}
                spellCheck={false}
                className={`w-full px-2 py-1 rounded-md text-xs font-mono bg-transparent border border-transparent focus:border-slate-300 dark:focus:border-slate-700 focus:bg-slate-50 dark:focus:bg-slate-950 outline-none ${
                  row.enabled ? "text-slate-900 dark:text-slate-100" : "text-slate-400 line-through"
                }`}
              />
              <input
                type={row.secret ? "password" : "text"}
                value={row.value}
                onChange={(e) => handleUpdate(row.id, { value: e.target.value })}
                placeholder={valuePlaceholder}
                spellCheck={false}
                className={`w-full px-2 py-1 rounded-md text-xs font-mono bg-transparent border border-transparent focus:border-slate-300 dark:focus:border-slate-700 focus:bg-slate-50 dark:focus:bg-slate-950 outline-none ${
                  row.enabled ? "text-slate-900 dark:text-slate-100" : "text-slate-400 line-through"
                }`}
              />
              <button
                type="button"
                onClick={() => handleDelete(row.id)}
                aria-label={`Delete ${row.name || "row"}`}
                className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
